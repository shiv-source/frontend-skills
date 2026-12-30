# Middleware and DevTools

**Version:** Redux Toolkit 2.17.0, React Redux 9.3.3, Redux DevTools, TypeScript 7.1.2 (strict).

## Read this when

- Ordering middleware, injecting dependencies (`extraArgument`), handling listener errors, or configuring Redux
  DevTools.
- Tuning development checks without weakening serializability/immutability safety.

## Middleware order and dependency injection

`configureStore` builds default middleware (thunk, immutability/serializable checks) and accepts a callback returning a
`Tuple`; order matters because actions flow through middleware in sequence. Use `prepend` for listener/custom middleware
that should see actions first and `concat` for later enhancers; avoid duplicate registration (including RTK Query's
`api.middleware`).

```ts
// app/store/makeStore.ts
import { configureStore, createListenerMiddleware, createSlice } from '@reduxjs/toolkit'

export interface Dependencies {
  analytics: { track(event: string): void }
}

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [] as string[] },
  reducers: {
    itemAdded(state, action: { type: string; payload: string }) {
      state.items.push(action.payload)
    },
  },
})

export function makeStore(deps: Dependencies) {
  const listener = createListenerMiddleware()
  listener.startListening({
    actionCreator: cartSlice.actions.itemAdded,
    effect: (_action, listenerApi) => {
      deps.analytics.track('cart/itemAdded')
      void listenerApi
    },
  })
  return configureStore({
    reducer: { cart: cartSlice.reducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: { extraArgument: deps } }).prepend(listener.middleware),
  })
}
```

Use typed thunks (`createAsyncThunk<Result, Arg, { extra: Dependencies; state: RootState }>`) or typed listener APIs to
consume `extraArgument`; avoid module-scope singletons for request-scoped dependencies. `Tuple` is useful when precise
middleware ordering/types matter.

- Listener middleware: `startListening({ onError(error, errorInfo, listenerApi) { ... } })` records failures,
  `unsubscribe()` removes a subscription, and `clearListeners()` clears registrations for that middleware instance.
  Never share listener middleware across SSR stores (create per store).
- DevTools: gate with `devTools: process.env.NODE_ENV !== 'production'`; configure `actionSanitizer`/`stateSanitizer`
  for sensitive payloads and `trace: true` only while investigating. `createApiActionSanitizer` only labels action types
  (it is not redaction).
- `serializableCheck`/`immutabilityCheck`: keep enabled in development; tune `ignoredActions`/`ignoredPaths` only for
  legitimate library boundaries, never to hide Dates/Maps/functions in app state. `createDynamicMiddleware` (advanced)
  adds middleware at runtime; register it explicitly and avoid unbounded dynamic registration.

## Anti-patterns

- Registering `api.middleware` or listeners twice; module-scope listener middleware in SSR.
- Storing non-serializable values and silencing checks; enabling DevTools in production or sharing unsanitized traces.
- Swallowing listener errors or leaking subscriptions/timers; unbounded `createDynamicMiddleware` growth.

## Validation

- Test middleware order with an action logger/effect assertion; verify `extraArgument` is typed and per-store.
- Verify listener `onError` receives failures, unsubscribe stops effects, and SSR stores stay isolated.
- Confirm production disables DevTools or sanitizes payloads/state; confirm checks stay enabled.

## Sources

- [Redux Toolkit `configureStore`](https://redux.js.org/toolkit/api/configureStore) and
  [`createListenerMiddleware`](https://redux.js.org/toolkit/api/createListenerMiddleware) (accessed 2026-12-30).
- [Redux Toolkit TypeScript usage](https://redux.js.org/usage/usage-with-typescript) and
  [style guide](https://redux.js.org/style-guide/) (accessed 2026-12-30).
- [Redux DevTools releases](https://github.com/reduxjs/redux-devtools/releases) (accessed 2026-12-30).
- [`@reduxjs/toolkit` on npm](https://www.npmjs.com/package/@reduxjs/toolkit) (accessed 2026-12-30).
