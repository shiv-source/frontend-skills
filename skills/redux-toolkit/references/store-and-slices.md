# Store and Slices

**Version:** Redux Toolkit 2.17.0, TypeScript 7.1.2 (strict).

## Read this when

- Creating or restructuring `configureStore`, `createSlice`, root reducers, state shape, or `RootState`/`AppDispatch`
  types.
- Deciding whether state belongs in Redux, using `combineSlices`, or fixing serializability issues.

## When to use Redux

Use Redux for truly global, shared, mutable **client** state (cart, theme, multi-step editor, cross-feature UI state).
Prefer local component state, URL/search params, form state, React Context, or framework/server data APIs for local or
server-owned data. Do not store server responses in slices — RTK Query (or the framework data layer) owns server state;
slices may reference IDs.

## Store factory and root state

Use `configureStore` to combine reducers, enable thunk by default, add development checks, and wire Redux DevTools.
Define a `makeStore` factory so server requests and tests can create isolated stores; never create a store at module
scope in server-rendered code.

Infer `RootState` from the root reducer and `AppStore`/`AppDispatch` from the store factory rather than declaring them
separately. Defining `RootState` from `combineReducers` avoids a circular type when `makeStore` accepts
`preloadedState`.

```ts
// app/features/ui/uiSlice.ts
import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export interface UiState {
  theme: 'light' | 'dark'
}

const initialState: UiState = { theme: 'light' }

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    themeChanged(state, action: PayloadAction<UiState['theme']>) {
      state.theme = action.payload
    },
  },
})

export const { themeChanged } = uiSlice.actions
export const uiReducer = uiSlice.reducer
```

```ts
// app/store/store.ts
import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { cartReducer } from '../features/cart/cartSlice'
import { createCartListenerMiddleware } from '../features/cart/listenerMiddleware'
import { uiReducer } from '../features/ui/uiSlice'

const rootReducer = combineReducers({
  cart: cartReducer,
  ui: uiReducer,
})

export type RootState = ReturnType<typeof rootReducer>

export function makeStore(preloadedState?: Partial<RootState>) {
  const listenerMiddleware = createCartListenerMiddleware()
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().prepend(listenerMiddleware.middleware),
  })
}

export type AppStore = ReturnType<typeof makeStore>
export type AppDispatch = AppStore['dispatch']
```

`preloadedState` is typed against `Partial<RootState>`; `Partial` is **top-level only**, so `{ cart: { items: [] } }`
fails when `CartState` requires `status`/`error`. Pass a complete slice value (for example
`{ cart: { ...initialState, items } }`) or use an explicit seed helper; keep state serializable and free of secrets/PII.

## Slices and reducers

Use `createSlice` for reducers, action creators, and action types. Write reducers with Immer's draft syntax and keep
them pure — no side effects, network calls, or non-deterministic values. Use RTK's public types rather than importing
Immer's types directly: `Draft` is exported from `@reduxjs/toolkit`, while cache-update `Patch` is exported from
`@reduxjs/toolkit/query`.

- Type slice state explicitly when inference is insufficient. Use `PayloadAction<T>` for action payloads.
- Return new state immutably or mutate the draft, not both.
- Keep state minimal and serializable: no `Date`, `Map`, `Set`, class instances, functions, or Promises. Convert at the
  boundary (ISO strings, arrays, plain objects) instead of disabling `serializableCheck`.
- Use `prepare` callbacks for generated IDs/timestamps when needed.

```ts
// app/features/cart/cartSlice.ts
import { createSlice, type Draft, type PayloadAction } from '@reduxjs/toolkit'
import { registerCartExtraReducers } from './cartExtraReducers'

export interface CartItem {
  id: string
  name: string
  quantity: number
}

export interface CartState {
  items: CartItem[]
  status: 'idle' | 'saving' | 'error'
  error: string | null
}

const initialState: CartState = { items: [], status: 'idle', error: null }

export const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    itemAdded(state: Draft<CartState>, action: PayloadAction<CartItem>) {
      const existing = state.items.find((item) => item.id === action.payload.id)
      if (existing) existing.quantity += action.payload.quantity
      else state.items.push(action.payload)
    },
    itemRemoved(state: Draft<CartState>, action: PayloadAction<string>) {
      state.items = state.items.filter((item) => item.id !== action.payload)
    },
    statusChanged(state: Draft<CartState>, action: PayloadAction<CartState['status']>) {
      state.status = action.payload
    },
  },
  extraReducers: registerCartExtraReducers,
})

export const { itemAdded, itemRemoved, statusChanged } = cartSlice.actions
export const cartReducer = cartSlice.reducer
```

Keep `selectCartItems` in the selectors module; move selectors out if slice/store imports would form a runtime cycle.

## `combineSlices`

`combineSlices` composes independently defined slices and supports lazy-loaded slices via `withLazyLoadedSlices`. Use it
when an app genuinely benefits from feature-owned/code-split slices; a clear root reducer object is the default for most
apps.

```ts
// app/features/reports/reportsSlice.ts
import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export const reportsSlice = createSlice({
  name: 'reports',
  initialState: { ids: [] as string[] },
  reducers: {
    reportAdded(state, action: PayloadAction<string>) {
      state.ids.push(action.payload)
    },
  },
})
```

```ts
// app/store/rootReducer.ts
import { combineSlices, type WithSlice } from '@reduxjs/toolkit'
import { cartSlice } from '../features/cart/cartSlice'
import { uiSlice } from '../features/ui/uiSlice'
import { reportsSlice } from '../features/reports/reportsSlice'

declare module '@reduxjs/toolkit' {
  interface LazyLoadedSlices extends WithSlice<typeof reportsSlice> {}
}

export const rootReducer = combineSlices(cartSlice, uiSlice).withLazyLoadedSlices()

// Call lazily after loading the feature code; inject does not dispatch actions.
export function registerReportsSlice(): void {
  reportsSlice.injectInto(rootReducer)
}
```

If using `combineSlices` with `makeStore`, pass `reducer: rootReducer`. Lazy slices are optional root keys behind a
selector proxy; call `injectInto(rootReducer)` or `rootReducer.inject(reportsSlice)` at runtime, and keep
`overrideExisting` off/false unless an intentional override is documented. The eager root reducer remains the default.

## State design rules

- Do not store derived values; compute them with selectors during render.
- Normalize collections with `createEntityAdapter` (see selectors reference) instead of nesting deeply.
- Keep action names domain-oriented (`cart/itemAdded`); avoid generic catch-all actions.
- Never dispatch from reducers or read external mutable state in reducers.

## Anti-patterns

- Module-scope store in SSR/Next.js; storing server responses; `Date`/`Map`/`Set`/classes with checks disabled.
- Mutating state outside reducers or returning mutation + new state; duplicating `RootState`/`AppDispatch` by hand.
- Using `combineSlices` by default; importing Immer types directly (`Draft`/`Patch` come from RTK).

## Validation

- `npx tsc --noEmit` passes; `RootState`, `AppDispatch`, and action payloads infer without casts/`any`.
- Test reducers directly with representative actions; assert immutability and expected state transitions.
- Confirm development `serializableCheck`/immutability checks pass with real state transitions.
- Verify no module-scope store or listener middleware exists in server/Next.js code (`makeStore` only).
- Review slice state to confirm no duplicated server data or derived values are stored.

## Sources

- [Redux Toolkit quick start](https://redux.js.org/tutorials/quick-start) and
  [Redux Toolkit usage guide](https://redux.js.org/toolkit/introduction/getting-started) (accessed 2026-12-30).
- [Redux style guide](https://redux.js.org/style-guide/) (accessed 2026-12-30).
- [Redux Toolkit `combineSlices`](https://redux.js.org/toolkit/api/combineSlices) and
  [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) (accessed 2026-12-30).
- [`@reduxjs/toolkit` on npm](https://www.npmjs.com/package/@reduxjs/toolkit) (accessed 2026-12-30).
