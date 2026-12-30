# Async and Side Effects

**Version:** Redux Toolkit 2.17.0, TypeScript 7.1.2 (strict).

## Read this when

- Handling async requests with `createAsyncThunk` or reactive workflows with listener middleware.
- Typing thunk payloads/errors, cancelling work, or deciding where a side effect belongs.

## Side-effect ownership

Reducers must stay pure: no network calls, timers, storage writes, or random/time values. Place side effects in one of:

- **Components/event handlers** for direct user-triggered work (often the simplest).
- **`createAsyncThunk`** for request lifecycle state in a slice (`pending`/`fulfilled`/`rejected`).
- **Listener middleware** for reactive side effects that respond to actions (logging, analytics, chained workflows,
  localStorage sync).
- **RTK Query** for server-state caching and request lifecycle; do not duplicate API responses or cache wiring in
  slices. RTK Query is an optional companion skill.

## `createAsyncThunk` with typed state and errors

Type the return payload, the thunk argument, the `thunkAPI` state/dispatch/extra, and the rejection value. Throw or
`rejectWithValue` for expected failures; do not put error objects in state as opaque `any`.

```ts
// app/features/cart/cartThunks.ts
import { createAsyncThunk } from '@reduxjs/toolkit'
import type { AppDispatch, RootState } from '../../store/store'
import type { CartItem } from './cartSlice'

interface ThunkConfig {
  state: RootState
  dispatch: AppDispatch
  rejectValue: string
}

export interface SaveCartArg {
  items: readonly CartItem[]
}

export const saveCart = createAsyncThunk<{ savedAt: string }, SaveCartArg, ThunkConfig>(
  'cart/save',
  async (arg, thunkAPI) => {
    try {
      const response = await fetch('/api/cart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: arg.items }),
        signal: thunkAPI.signal,
      })
      if (!response.ok) return thunkAPI.rejectWithValue(`Save failed (${response.status})`)
      const data: unknown = await response.json()
      if (!isSaveResult(data)) return thunkAPI.rejectWithValue('Unexpected response')
      return data
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error
      return thunkAPI.rejectWithValue('Network error')
    }
  },
)

function isSaveResult(value: unknown): value is { savedAt: string } {
  return typeof value === 'object' && value !== null && typeof (value as Record<string, unknown>).savedAt === 'string'
}
```

Handle lifecycle with `extraReducers` and typed action creators:

```ts
// app/features/cart/cartExtraReducers.ts
import type { ActionReducerMapBuilder } from '@reduxjs/toolkit'
import { saveCart } from './cartThunks'
import type { CartState } from './cartSlice'

export function registerCartExtraReducers(builder: ActionReducerMapBuilder<CartState>): void {
  builder
    .addCase(saveCart.pending, (state) => {
      state.status = 'saving'
      state.error = null
    })
    .addCase(saveCart.fulfilled, (state) => {
      state.status = 'idle'
    })
    .addCase(saveCart.rejected, (state, action) => {
      if (action.meta.aborted || action.meta.condition) {
        state.status = 'idle'
        state.error = null
        return
      }
      state.status = 'error'
      state.error = action.payload ?? action.error.message ?? 'Save failed'
    })
}
```

- Keep one coherent `cartSlice` (defined in the store/slices reference) with `items`, `status`, and `error`; register
  `registerCartExtraReducers` in its `extraReducers: registerCartExtraReducers`. On rejected, return early for
  `action.meta.aborted` or `action.meta.condition` and restore `idle`/no error so cancellation is not shown as failure.
- Use `unwrapResult`/`unwrap()` in components or listener effects when you need promise semantics; handle rejected
  values explicitly.
- Pass `thunkAPI.signal` to `fetch` and clean up on abort; rethrow `AbortError` so the rejected action carries
  `meta.aborted: true`.
- Dispatched thunk promise resolves for fulfilled and rejected (unless unwrapped); check `meta.requestStatus`.

## Listener middleware

Use `createListenerMiddleware` for action-driven side effects. Create the middleware **inside `makeStore`** (one
instance per store) so SSR requests and tests never share listener task controllers; a module-scope middleware can let
`cancelActiveListeners()` in one request abort another request's in-flight effect. Keep listener effects short on the
server and guard browser-only APIs such as `localStorage`. Name an `isAnyOf` matcher in a variable so the effect's
`action` is typed to the matched actions; do not use `void action`.

```ts
// app/features/cart/listenerMiddleware.ts
import { createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit'
import type { RootState, AppDispatch } from '../../store/store'
import { itemAdded, itemRemoved } from './cartSlice'

const cartItemsChanged = isAnyOf(itemAdded, itemRemoved)

export function createCartListenerMiddleware() {
  const listenerMiddleware = createListenerMiddleware()
  const startAppListening = listenerMiddleware.startListening.withTypes<RootState, AppDispatch>()

  startAppListening({
    matcher: cartItemsChanged,
    effect: async (_action, listenerApi) => {
      listenerApi.cancelActiveListeners()
      await listenerApi.delay(300)
      const items = listenerApi.getState().cart.items
      if (typeof localStorage === 'undefined') return
      localStorage.setItem('cart', JSON.stringify(items))
    },
  })

  return listenerMiddleware
}
```

Wire the factory into `makeStore` with `getDefaultMiddleware().prepend(listenerMiddleware.middleware)` (see the store
setup example). Do not create a second module-scope store; export `makeStore` and its inferred `AppStore`/`AppDispatch`.

- `cancelActiveListeners()` + `delay(300)` already debounces; then persist `getState()`. Do not use a bare `condition()`
  after `delay` (it waits for a future action unless `{ timeout: 0, checkCurrent: true }`); recheck synchronously by
  reference or use the checkCurrent option.
- Use `listenerApi.dispatch`, `getState`, `delay`, `cancelActiveListeners`, `condition`, `take`, and `fork` for
  coordination; avoid long-running loops that never cancel.
- Listener effects should be idempotent and clean up subscriptions/timers when cancelled. Guard browser-only APIs such
  as `localStorage` so server-rendered dispatches do not throw.

## Wiring into the store

Add thunk middleware (default in `configureStore`) and any listener middleware. Keep `extraArgument` typed if using
dependency injection; avoid hiding API clients in module-scope globals.

## Anti-patterns

- Network calls or timers inside reducers.
- Untyped `any` payloads/errors in thunks; storing raw `Error` objects in state (they are non-serializable).
- Firing API calls from components when a thunk/listener/RTK Query endpoint is the right owner.
- Dispatching non-serializable actions (functions, promises, DOM events) into the store.
- Listener effects without cancellation/cleanup or causing infinite action loops.
- Duplicating server responses in slices when RTK Query already caches them.
- Ignoring `AbortSignal`/aborted requests and updating state from stale responses.

## Validation

- Test thunk pending/fulfilled/rejected paths and `rejectWithValue` errors with a mock fetch or injected `extra`/API
  client; assert `signal` abort behavior.
- Test listener effects: debounce persists after delay (use fake timers), cancellation, per-store isolation across
  concurrent stores, and persisted result.
- Test aborted/condition-rejected thunks restore idle/error-free state rather than showing failure.
- Confirm state stays serializable and reducers remain pure with development checks enabled.
- `npx tsc --noEmit` passes; no `any` in thunk/listener generics or error handling.
- Verify stale/aborted responses do not update state.

## Sources

- [Redux Toolkit async thunks](https://redux.js.org/toolkit/api/createAsyncThunk) and
  [listener middleware](https://redux.js.org/toolkit/api/createListenerMiddleware) (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) for listener `checkCurrent` (2.16) and
  request lifecycle changes (accessed 2026-12-30).
- [Redux FAQ: code structure and side effects](https://redux.js.org/faq/code-structure) (accessed 2026-12-30).
- [`@reduxjs/toolkit` on npm](https://www.npmjs.com/package/@reduxjs/toolkit) (accessed 2026-12-30).
