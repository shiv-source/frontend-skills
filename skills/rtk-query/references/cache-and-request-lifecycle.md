# Cache and Request Lifecycle

**Version:** RTK Query (Redux Toolkit 2.17.0), React Redux 9.3.3, TypeScript 7.1.2 (strict).

## Read this when

- Tuning cache retention, refetch/polling behavior, subscriptions, or imperative requests.
- Using cache entry selectors, `removeQueryData`, `resetApiState`, or prefetching.

## Subscription and retention model

A query cache entry lives while a subscription exists and for `keepUnusedDataFor` afterward. RTK Query reference-counts
subscriptions and deduplicates requests; do not add bespoke deduplication or `useEffect` fetch loops.

- `keepUnusedDataFor` (`createApi`/per-endpoint option, default 60s — not a hook option) controls retention after the
  last subscriber unsubscribes; tune per data volatility.
- `refetchOnMountOrArgChange` refetches on mount/arg change; use `true` or a max-age in seconds.
- `refetchOnFocus`/`refetchOnReconnect` accept `true`/`false` or a max data age in seconds (2.16); enable via
  `setupListeners(store.dispatch)`.
- `pollingInterval` polls while subscribed; stop/skip when hidden or unneeded and prefer tags when they suffice.
- `selectFromResult` returns a focused, stable, typed slice of the query result to reduce re-renders.

```ts
// app/features/products/hooks/useProductList.ts
import { useListProductsQuery, type Product } from '../../../services/productsApi'

const EMPTY_PRODUCTS: readonly Product[] = []

interface UseProductListResult {
  products: readonly Product[]
  isLoading: boolean
  isError: boolean
}

export function useProductList(category?: string): UseProductListResult {
  return useListProductsQuery(
    { category },
    {
      refetchOnFocus: 60,
      refetchOnReconnect: 60,
      refetchOnMountOrArgChange: 30,
      selectFromResult: ({ data, isLoading, isError }) => ({
        products: data ?? EMPTY_PRODUCTS,
        isLoading,
        isError,
      }),
    },
  )
}
```

Hoist `EMPTY_PRODUCTS` to keep a stable array identity.

## Per-store runtime (RTK 2.15+)

Each store has its own RTK Query runtime (subscribers, timers, requests, polling, cache lifecycle); `resetApiState()`
resets only that store and `initiate()` promises resolve with their own request's result.

## Imperative `initiate()` and `prefetch`

- Use `dispatch(api.endpoints.getProduct.initiate(arg, options))` for imperative control; hooks remain the default. The
  result exposes `arg`, `requestId`, `subscriptionOptions`, `queryCacheKey`, `abort()`, `unsubscribe()`,
  `updateSubscriptionOptions()`, `isSubscribed()`, `refetch()`, and `unwrap()` — not `meta` (dispatched actions carry
  `meta`). `subscribe: true` is the default; pass `subscribe: false` for one-off reads and `unsubscribe()`/`abort()`
  when done.
- `dispatch(api.util.prefetch(endpoint, arg, { force }))` returns a Promise (2.16) without a subscribed component; use
  it for hover/preload flows, not blanket prefetching.

```tsx
// app/features/products/components/product-open-button/ProductOpenButton.tsx
import { useDispatch } from 'react-redux'
import type { AppDispatch } from '../../../../store/store'
import { productsApi } from '../../../../services/productsApi'

const useAppDispatch = useDispatch.withTypes<AppDispatch>()

export function ProductOpenButton({ id }: { id: string }) {
  const dispatch = useAppDispatch()
  return (
    <button
      type="button"
      onMouseEnter={() => {
        void dispatch(productsApi.util.prefetch('getProduct', id, { force: false }))
      }}
    >
      Open {id}
    </button>
  )
}
```

## Cache utilities and selectors

- Prefer supported selectors/utilities over poking into internal state shapes.
- `api.util.selectCachedArgsForQuery(state, queryName)` lists cached args; `selectInvalidatedBy(state, tags)` returns
  matching cache entries for targeted updates/diagnostics.
- `api.util.removeQueryData(endpoint, arg, { onlyIfUnused })` (2.16) removes an entry (also aborting a running request
  and clearing timers) and returns whether it existed; `resetApiState()` resets the whole store cache.
- Endpoint selectors (`api.endpoints.getProduct.select(arg)`) return typed selectors for reading cache state.

```ts
// app/features/products/hooks/useClearProductFromCache.ts
import { useDispatch } from 'react-redux'
import type { AppDispatch } from '../../../store/store'
import { productsApi } from '../../../services/productsApi'

const useAppDispatch = useDispatch.withTypes<AppDispatch>()

export function useClearProductFromCache(): (id: string) => void {
  const dispatch = useAppDispatch()
  return (id: string) => {
    dispatch(productsApi.util.removeQueryData('getProduct', id, { onlyIfUnused: true }))
  }
}
```

## Cache entry selectors (2.14+)

Use generated endpoint/entry selectors instead of manual state paths:

```ts
// app/services/readCachedProduct.ts
import { productsApi } from './productsApi'
import type { RootState } from '../store/store'

export function readCachedProduct(state: RootState, id: string) {
  return productsApi.endpoints.getProduct.select(id)(state)
}
```

Typed selectors keep cache shape changes internal and work with `store.getState()` or `useAppSelector`.

## Debugging and DevTools

`configureStore` enables Redux DevTools by default; gate with `devTools: process.env.NODE_ENV !== 'production'`. RTK
2.14's `createApiActionSanitizer(api)` only appends `(endpointName)` to displayed action types; payload/meta stay
intact, so it is not redaction. Configure custom sanitizers for sensitive data:

```ts
// app/store/devtoolsStore.ts
import { configureStore } from '@reduxjs/toolkit'
import { productsApi } from '../services/productsApi'

export const store = configureStore({
  reducer: { [productsApi.reducerPath]: productsApi.reducer },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(productsApi.middleware),
  devTools: process.env.NODE_ENV !== 'production' && {
    actionSanitizer: (action) => {
      if (!action.type.startsWith(`${productsApi.reducerPath}/`)) return action
      const meta =
        'meta' in action && typeof action.meta === 'object' && action.meta !== null
          ? { ...(action.meta as Record<string, unknown>) }
          : undefined
      if (meta?.arg && typeof meta.arg === 'object') {
        meta.arg = { ...(meta.arg as Record<string, unknown>), originalArgs: undefined }
      }
      if (meta) delete meta.baseQueryMeta
      return { ...action, payload: undefined, meta }
    },
    stateSanitizer: (state) => {
      if (typeof state !== 'object' || state === null || !('productsApi' in state)) return state
      const { queries: _q, mutations: _m, ...apiState } = state.productsApi as Record<string, unknown>
      return { ...state, productsApi: apiState }
    },
  },
})
```

Never log tokens/PII; redact before sharing traces. See the `debugging` skill for Redux/RTK Query DevTools workflows.

## Anti-patterns

- Setting `keepUnusedDataFor: Infinity`/very long retention for all endpoints without a reason.
- Ubiquitous polling or `refetchOnFocus: true` (no max age) causing constant refetches/duplicate requests.
- Manual `useEffect` fetch loops, custom deduplication, or copying responses into Redux slices.
- Reaching into `state.api.queries[...]` internal shapes instead of selectors/utilities.
- Mutating cache internals directly or assuming API closure state is shared across stores.
- Prefetching everything on page load; use prefetch for likely next interactions or server-driven priority.

## Validation

- Test retention with fake timers: unsubscribe, advance past `keepUnusedDataFor`, confirm entry removal.
- Verify refetch-on-focus/mount max-age, polling cleanup on unmount, and `initiate()` success/rejection plus per-store
  isolation.
- Confirm `removeQueryData` honors `onlyIfUnused` and returns its boolean; cache selectors return typed entries.
- Confirm DevTools is disabled in production and custom sanitizers strip sensitive fields; never rely on
  `createApiActionSanitizer` for redaction.

## Sources

- [RTK Query request behavior](https://redux.js.org/toolkit/rtk-query/usage/request-behavior) and
  [cache behavior](https://redux.js.org/toolkit/rtk-query/usage/cache-behavior) (accessed 2026-12-30).
- [RTK Query `setupListeners`](https://redux.js.org/toolkit/rtk-query/api/setupListeners) and
  [RTK Query utilities](https://redux.js.org/toolkit/rtk-query/api/created-api/overview) (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) for 2.14–2.17 behavior (accessed
  2026-12-30).
- [`createApiActionSanitizer`](https://redux.js.org/toolkit/rtk-query/api/createApiActionSanitizer) and
  [`configureStore`](https://redux.js.org/toolkit/api/configureStore) (accessed 2026-12-30).
- [`@reduxjs/toolkit` on npm](https://www.npmjs.com/package/@reduxjs/toolkit) (accessed 2026-12-30).
