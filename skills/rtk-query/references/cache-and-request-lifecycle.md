# Cache and Request Lifecycle

**Version:** RTK Query (Redux Toolkit 2.17.0), React Redux 9.3.3, TypeScript 7.1.2 (strict).

## Read this when

- Tuning cache retention, refetch/polling behavior, subscriptions, or imperative requests.
- Using cache entry selectors, `removeQueryData`, `resetApiState`, or prefetching.

## Subscription and retention model

A query cache entry lives while a subscription exists and for `keepUnusedDataFor` afterward. RTK Query reference-counts
subscriptions and deduplicates requests; do not add bespoke deduplication or `useEffect` fetch loops.

- `keepUnusedDataFor` (a `createApi` or per-endpoint option, default 60s — not a hook option) controls retention after
  the last subscriber unsubscribes; tune per data volatility instead of retaining every endpoint forever.
- `refetchOnMountOrArgChange` refetches on mount/arg change; use `true` or a max-age in seconds.
- `refetchOnFocus`/`refetchOnReconnect` accept `true`/`false` or a max data age in seconds (2.16); enable with
  `setupListeners(store.dispatch)`.
- `pollingInterval` polls while subscribed; stop/skip when hidden or unneeded, and prefer tags/invalidation when they
  suffice.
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

Hoist the empty fallback (`EMPTY_PRODUCTS`) to keep a stable array identity.

## Per-store runtime (RTK 2.15+)

Each store has its own RTK Query runtime (subscribers, timers, requests, polling, cache lifecycle). `resetApiState()`
resets only that store; `initiate()` promises resolve with their own request's result. Per-store isolation matters for
SSR and tests.

## Imperative `initiate()` and `prefetch`

- Use `dispatch(api.endpoints.getProduct.initiate(arg))` for imperative request control (`.unwrap()`, `requestId`,
  `meta`); generated hooks remain the default in components.
- `dispatch(api.util.prefetch(endpoint, arg, { force }))` returns a Promise (2.16) and prefetches without a subscribed
  component; use it for hover/preload flows, not blanket prefetching.

```ts
import { productsApi } from '../../services/productsApi'
import { useAppDispatch } from '../../store/hooks'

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
- `api.util.selectCachedArgsForQuery(state, queryName)` lists cached args for a query; use it to inspect or iterate
  active/retained entries.
- `api.util.selectInvalidatedBy(state, tags)` returns cache entries matching tags; useful for targeted updates and
  diagnostics.
- `api.util.removeQueryData(endpoint, arg, { onlyIfUnused })` (2.16) removes an entry; `api.util.resetApiState()` resets
  the whole API cache for the store. Do not mutate internal cache structures directly.
- Endpoint selectors (`api.endpoints.getProduct.select(arg)`) return typed selector functions for reading cache state
  from the store.

```ts
import { productsApi } from '../../services/productsApi'
import { useAppDispatch } from '../../store/hooks'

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
import { productsApi } from '../../services/productsApi'
import type { RootState } from '../../store/store'

export function readCachedProduct(state: RootState, id: string) {
  return productsApi.endpoints.getProduct.select(id)(state)
}
```

Typed selectors keep cache shape changes internal and work with `store.getState()` or `useAppSelector`.

## Debugging and DevTools

`configureStore` enables Redux DevTools by default; gate it with `devTools: process.env.NODE_ENV !== 'production'`. RTK
2.14's `createApiActionSanitizer(api)` is display-only: it appends the `(endpointName)` suffix to displayed action types
and leaves dispatched actions, payload, and meta unchanged, so it does not redact data (re-imported traces with renamed
types can be ignored). Configure custom sanitizers for sensitive payloads:

```ts
// app/store/store.ts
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
- Verify refetch-on-focus/mount max-age behavior and polling cleanup when components unmount.
- Assert `initiate().unwrap()` success and rejection paths and per-store isolation (`resetApiState` only affects that
  store).
- Confirm `removeQueryData` honors `onlyIfUnused` and cache selectors return typed entries.
- Confirm DevTools is disabled in production and custom sanitizers strip sensitive payload/meta fields; never rely on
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
