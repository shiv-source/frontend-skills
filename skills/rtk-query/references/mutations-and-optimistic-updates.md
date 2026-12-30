# Mutations and Optimistic Updates

**Version:** RTK Query (Redux Toolkit 2.17.0), React Redux 9.3.3, TypeScript 7.1.2 (strict).

## Read this when

- Writing mutations, invalidating tags, applying optimistic updates with rollback, seeding cache entries, or handling
  streaming cache updates.

## Mutations and invalidation

Use generated mutation hooks (`const [updateProduct, { isLoading }] = useUpdateProductMutation()`). Prefer tag
invalidation for shared data; use targeted cache updates only for local, well-understood changes.

- `invalidatesTags` can be static, or a callback receiving `(result, error, arg)` for precise IDs.
- Keep list and detail queries consistent: tag both the entity ID and the list type when lists show the same data.
- Handle expected errors as values (typed `error`/`.unwrap()` catch), show safe messages, and never expose raw server
  errors.
- Server-side authorization/validation still applies; client cache is not a security boundary.

```ts
// in productsApi endpoints
updateProduct: builder.mutation<Product, { id: string } & Partial<ProductInput>>({
  query: ({ id, ...patch }) => ({ url: `products/${encodeURIComponent(id)}`, method: 'PATCH', body: patch }),
  invalidatesTags: (_result, _error, { id }) => [
    { type: 'Product', id },
    'Product',
  ],
}),
```

## Optimistic updates with rollback

Use `onQueryStarted` with `api.util.updateQueryData` for optimistic UI when the rollback path and conflict behavior are
explicit. In RTK 2.16+, `undo({ ifUnchanged: true })` guards against reverting newer data that replaced your optimistic
patch; treat the guarded `undo` as the supported modern pattern.

```ts
// inside productsApi's endpoints builder
updateProduct: builder.mutation<Product, { id: string } & Partial<ProductInput>>({
  query: ({ id, ...patch }) => ({ url: `products/${encodeURIComponent(id)}`, method: 'PATCH', body: patch }),
  async onQueryStarted({ id, ...patch }, { dispatch, queryFulfilled }) {
    const patchResult = dispatch(
      productsApi.util.updateQueryData('getProduct', id, (draft) => {
        Object.assign(draft, patch)
      }),
    )
    try {
      await queryFulfilled
    } catch {
      patchResult.undo({ ifUnchanged: true })
    }
  },
}),
```

- Optimistic updates must update every affected cache entry consistently (detail and list queries), or invalidate the
  list afterward; do not leave list/detail out of sync.
- Make patches typed against the endpoint's result type; avoid `any` in recipe callbacks.
- If concurrent writes are possible, define conflict/version behavior on the server and rely on invalidation or guarded
  undo rather than blind overwrites.
- `Patch` for cache updates is RTK Query's exported `Patch` type (not Immer's); use RTK's public types.

## Cache seeding and upserts

- `api.util.upsertQueryData(endpoint, arg, value)` writes a cache entry; in RTK 2.17 the value may be a **Promise**
  (`upsertQueryData('getProduct', id, fetchPromise)`). Use it to seed warm cache entries or resolve into cache without a
  hook subscription.
- `api.util.upsertQueryEntries([...], options)` writes many entries; RTK 2.16 adds options to control in-flight fetch
  interactions:
  - `ignoreEarlierFetches`: ignore in-flight fetches started before this write when they resolve.
  - `keepRequestState`: preserve existing status/error/request ID and only write data.
  - `keepUnusedDataTimer`: do not restart `keepUnusedDataFor` timers for existing entries.
- Seed only serializable, safe data. Do not seed secrets or raw internal cache shapes.

```ts
import { productsApi } from './productsApi'
import type { AppDispatch } from '../store/store'

export async function seedProduct(dispatch: AppDispatch, id: string, productPromise: Promise<Product>): Promise<void> {
  await dispatch(productsApi.util.upsertQueryData('getProduct', id, productPromise))
}

export function seedProducts(dispatch: AppDispatch, products: readonly Product[]): void {
  dispatch(
    productsApi.util.upsertQueryEntries(
      products.map((product) => ({ endpointName: 'getProduct', arg: product.id, value: product })),
      { keepUnusedDataTimer: true },
    ),
  )
}
```

## Streaming updates

`onCacheEntryAdded` supports streaming/websocket updates. Wait for `cacheDataLoaded`, then update via
`updateCachedData`; clean up on `cacheEntryRemoved` using the provided `AbortSignal`/event listeners. Do not leave
sockets or timers running after the cache entry is removed.

```ts
getLivePrice: builder.query<number, string>({
  query: (symbol) => `prices/${encodeURIComponent(symbol)}`,
  async onCacheEntryAdded(symbol, { updateCachedData, cacheDataLoaded, cacheEntryRemoved }) {
    await cacheDataLoaded
    const controller = new AbortController()
    const source = new EventSource(`/api/prices/${encodeURIComponent(symbol)}/stream`)
    source.onmessage = (event) => {
      const next = Number(event.data)
      if (Number.isFinite(next)) {
        updateCachedData(() => next)
      }
    }
    controller.signal.addEventListener('abort', () => source.close())
    await cacheEntryRemoved
    controller.abort()
  },
}),
```

Type the streaming payload with validation; never trust raw socket/SSE data.

## Pagination and infinite queries

Use the supported infinite-query helpers for cursor/page pagination instead of hand-rolling loading flags. Configure
`maxPages` and `refetchCachedPages` (boolean, default `true`) options per endpoint, and keep cached pages consistent
after mutations (invalidate or update relevant pages). Type page params/responses explicitly.

## Anti-patterns

- Optimistic updates with no rollback or conflict policy; calling unguarded `undo()` after newer data arrived.
- Duplicating mutations in slices or manually calling `refetch()` on every query after a write.
- Reading/mutating internal cache structures instead of using `updateQueryData`, `upsertQueryData`, or
  `removeQueryData`.
- Streaming handlers that never close EventSource/WebSocket listeners when cache entries are removed.
- Treating the client cache as a security boundary or storing secrets/PII in cache entries.
- Using `any` in mutation arg/result/error generics or cache-update recipes.

## Validation

- Test mutation success/error paths and tag invalidation of both detail and list queries.
- Test optimistic update, rollback on failure, and guarded undo when newer cache data exists.
- Verify `upsertQueryData` with a Promise resolves into cache and `upsertQueryEntries` options behave as expected with
  in-flight fetches.
- Test streaming cleanup: remove cache entry/unsubscribe and assert socket/timer/listener cleanup.
- `npx tsc --noEmit` passes with typed hooks, patch collections, and no `any`.

## Sources

- [RTK Query optimistic updates](https://redux.js.org/toolkit/rtk-query/usage/optimistic-updates) and
  [manual cache updates](https://redux.js.org/toolkit/rtk-query/usage/manual-cache-updates) (accessed 2026-12-30).
- [RTK Query streaming updates](https://redux.js.org/toolkit/rtk-query/usage/streaming-updates) and
  [pagination](https://redux.js.org/toolkit/rtk-query/usage/pagination) (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) for guarded undo (2.16), upsert options
  (2.16), and Promise upsertQueryData (2.17) (accessed 2026-12-30).
- [`@reduxjs/toolkit` on npm](https://www.npmjs.com/package/@reduxjs/toolkit) (accessed 2026-12-30).
