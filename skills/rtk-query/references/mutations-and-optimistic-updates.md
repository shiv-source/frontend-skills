# Mutations and Optimistic Updates

**Version:** RTK Query (Redux Toolkit 2.17.0), React Redux 9.3.3, TypeScript 7.1.2 (strict).

## Read this when

- Writing mutations, invalidating tags, applying optimistic updates with rollback, seeding cache entries, or handling
  streaming cache updates.

## Mutations and invalidation

Use generated mutation hooks (`const [updateProduct, { isLoading }] = useUpdateProductMutation()`). Prefer tag
invalidation for shared data; use targeted cache updates only for local, well-understood changes.

- `invalidatesTags` can be static or a callback receiving `(result, error, arg)` for precise IDs. Keep list and detail
  queries consistent: tag both the entity ID and the list type when lists show the same data.
- Handle expected errors as values (narrowed `error` or `.unwrap()` catch), show safe messages, and never expose raw
  server errors. Server-side authorization/validation still applies; the client cache is not a security boundary.

```ts
// app/services/optimisticProductsApi.ts
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

export interface Product {
  id: string
  name: string
  priceCents: number
  category: string
}
export interface ProductInput {
  name: string
  priceCents: number
  category: string
}

export const apiBaseUrl =
  typeof window === 'undefined' ? (process.env.API_BASE_URL ?? 'http://localhost:3000/api/') : '/api/'

export const productsApi = createApi({
  reducerPath: 'productsApi',
  baseQuery: fetchBaseQuery({ baseUrl: apiBaseUrl }),
  tagTypes: ['Product'],
  endpoints: (builder) => ({
    getProduct: builder.query<Product, string>({
      query: (id) => `products/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Product', id }],
    }),
    listProducts: builder.query<readonly Product[], { category?: string }>({
      query: (arg) => ({ url: 'products', params: { category: arg.category } }),
      providesTags: ['Product'],
    }),
    updateProduct: builder.mutation<Product, { id: string } & Partial<ProductInput>>({
      query: ({ id, ...patch }) => ({
        url: `products/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body: patch,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Product', id }, 'Product'],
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
          dispatch(productsApi.util.invalidateTags([{ type: 'Product', id }, 'Product']))
        }
      },
    }),
  }),
})
```

## Optimistic rollback rules

- Pair guarded `undo({ ifUnchanged: true })` with tag invalidation on error; if the undo is skipped because newer data
  arrived, invalidation still reconciles the failed change with the server.
- `updateQueryData` silently no-ops when the entry does not exist; seed it or patch only when present. Patch every
  affected entry consistently or invalidate the list after a detail update.
- Type patches against the endpoint result; avoid `any`. With concurrent writes, define server conflict/version
  behavior. `Patch` is RTK Query's exported `Patch` type (not Immer's).

## Cache seeding and upserts

- `api.util.upsertQueryData(endpoint, arg, value)` writes a cache entry; in RTK 2.17 the value may be a **Promise**. Use
  it to seed warm cache entries or resolve into cache without a hook subscription.
- `api.util.upsertQueryEntries([...], options)` writes many entries; RTK 2.16 options control in-flight fetch
  interactions: `ignoreEarlierFetches` (earlier in-flight fetches still settle status/error but do not overwrite the
  value), `keepRequestState`, and `keepUnusedDataTimer`.
- Seed only serializable, safe data; never secrets or raw internal cache shapes.

```ts
// app/services/seedProducts.ts
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit'
import { productsApi, type Product } from './optimisticProductsApi'

type CatalogDispatch = ThunkDispatch<{ productsApi: ReturnType<typeof productsApi.reducer> }, unknown, UnknownAction>

export async function seedProduct(
  dispatch: CatalogDispatch,
  id: string,
  productPromise: Promise<Product>,
): Promise<void> {
  // Promise values resolve into the cache once the fetch settles.
  await dispatch(productsApi.util.upsertQueryData('getProduct', id, productPromise))
}

export function seedProducts(dispatch: CatalogDispatch, products: readonly Product[]): void {
  dispatch(
    productsApi.util.upsertQueryEntries(
      products.map((product) => ({ endpointName: 'getProduct', arg: product.id, value: product })),
      { keepUnusedDataTimer: true },
    ),
  )
}
```

## Streaming updates

`onCacheEntryAdded` supports streaming/websocket updates. The lifecycle API provides `cacheDataLoaded`,
`cacheEntryRemoved`, `getCacheEntryRemovedReason`, and `updateCachedData`; it does **not** provide an `AbortSignal`.
Create your own controller if needed, wrap `await cacheDataLoaded` in `try/catch`, and close sockets/listeners after
`await cacheEntryRemoved`. `updateCachedData` receives the transformed result shape; validate raw payloads before
writing.

```ts
// app/services/livePricesApi.ts
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

export const livePricesApi = createApi({
  reducerPath: 'livePricesApi',
  baseQuery: fetchBaseQuery({
    baseUrl: typeof window === 'undefined' ? 'http://localhost:3000/api/' : '/api/',
  }),
  endpoints: (builder) => ({
    getLivePrice: builder.query<number, string>({
      query: (symbol) => `prices/${encodeURIComponent(symbol)}`,
      async onCacheEntryAdded(symbol, { updateCachedData, cacheDataLoaded, cacheEntryRemoved }) {
        let source: EventSource | undefined
        try {
          await cacheDataLoaded
          source = new EventSource(`/api/prices/${encodeURIComponent(symbol)}/stream`)
          source.onmessage = (event) => {
            const next = Number(event.data)
            if (Number.isFinite(next)) updateCachedData(() => next)
          }
          source.onerror = () => source?.close()
        } catch {
          // Initial load failed or the entry was removed before it settled.
        }
        try {
          await cacheEntryRemoved
        } finally {
          source?.close()
        }
      },
    }),
  }),
})
```

## Pagination and infinite queries

Use the supported infinite-query helpers for cursor/page pagination instead of hand-rolling loading flags. Configure
`maxPages` and `refetchCachedPages` inside `infiniteQueryOptions` (with required `initialPageParam`/`getNextPageParam`)
per endpoint, and keep cached pages consistent after mutations (invalidate or update relevant pages with `PARTIAL-LIST`
or specific tags). Type page params/responses explicitly.

## Anti-patterns

- Optimistic updates with no rollback/conflict policy, or unguarded `undo()` after newer data arrived.
- Duplicating mutations in slices or manually calling `refetch()` after writes; reading internal cache structures.
- Streaming handlers that leak listeners when entries are removed, or claiming the lifecycle supplies an `AbortSignal`.
- Treating the cache as a security boundary, storing secrets/PII, or using `any` in mutation generics/recipes.

## Validation

- Test mutation success/error paths and tag invalidation of both detail and list queries.
- Test optimistic update, rollback on failure, invalidation after guarded undo, and concurrent-write behavior.
- Verify `upsertQueryData` with a Promise resolves into cache and `upsertQueryEntries` options behave with in-flight
  fetches.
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
