# Cache and Request Lifecycle

**Version:** RTK Query (Redux Toolkit 2.17.0), React Redux 9.3.3, TypeScript 7.1.2 (strict).

## Read this when

- Tuning cache retention, refetch/polling behavior, subscriptions, or imperative requests.
- Using cache entry selectors, `removeQueryData`, `resetApiState`, or prefetching.

## Subscription and retention model

A query cache entry lives while at least one active hook subscription exists and for the configured unused-data
retention period afterward. RTK Query reference-counts subscriptions and manages request deduplication; do not add
bespoke request deduplication or `useEffect` fetch loops around hooks.

- `keepUnusedDataFor` (a `createApi` option or per-endpoint option, default 60 seconds — not a hook option) controls
  retention after the last subscriber unsubscribes. Avoid retaining every endpoint forever; tune per data volatility.
- `refetchOnMountOrArgChange` triggers refetches on mount/arg change; use `true` or a max-age number seconds.
- `refetchOnFocus` and `refetchOnReconnect` accept `true`/`false` or a **max data age in seconds** (2.16) so frequently
  focused/reconnected pages do not refetch overly fresh data. Enable via `setupListeners(store.dispatch)`.
- `pollingInterval` polls while a subscription is active; stop or skip polling when the tab is hidden or data is not
  needed. Avoid ubiquitous polling when invalidation/tags would do.
- `selectFromResult` returns a focused slice of the query result to reduce re-renders; keep returned shapes stable and
  typed.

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

Hoist the empty fallback (`EMPTY_PRODUCTS`) so loading/error renders keep a stable array identity instead of allocating
a new `[]` and defeating shallow result comparisons.

## Per-store runtime (RTK 2.15+)

Each store gets its own RTK Query runtime for subscriber counts, timers, running requests, polling, and cache lifecycle.
`resetApiState()` resets only that store; `initiate()` promises resolve with their own request's result. Do not rely on
older guidance that assumed shared API closure state; per-store isolation matters for SSR and tests.

## Imperative `initiate()` and `prefetch`

- Use `dispatch(api.endpoints.getProduct.initiate(arg))` when an event handler or listener needs imperative request
  control (await result, `.unwrap()`, `meta.requestStatus`). Generated hooks remain the default in components.
- `initiate` results are promise-like with `.unwrap()` (throws on error) and expose `requestId`/`meta`.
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

- RTK 2.14 added typed cache entry selectors and a DevTools action sanitizer. Prefer supported selectors/utilities over
  poking into internal state shapes.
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

`configureStore` enables Redux DevTools by default. RTK 2.14 provides `createApiActionSanitizer(api)` for DevTools
`actionSanitizer` to redact/shrink large cache payloads; use it if actions contain sensitive or huge data. Never log
tokens/PII. See the `debugging` skill for Redux/RTK Query devtools workflows.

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
- Inspect DevTools action sanitizer output for redaction when configured.

## Sources

- [RTK Query request behavior](https://redux.js.org/toolkit/rtk-query/usage/request-behavior) and
  [cache behavior](https://redux.js.org/toolkit/rtk-query/usage/cache-behavior) (accessed 2026-12-30).
- [RTK Query `setupListeners`](https://redux.js.org/toolkit/rtk-query/api/setupListeners) and
  [RTK Query utilities](https://redux.js.org/toolkit/rtk-query/api/created-api/overview) (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) for 2.14–2.17 behavior (accessed
  2026-12-30).
- [`@reduxjs/toolkit` on npm](https://www.npmjs.com/package/@reduxjs/toolkit) (accessed 2026-12-30).
