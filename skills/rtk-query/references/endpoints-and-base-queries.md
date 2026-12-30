# Endpoints and Base Queries

**Version:** RTK Query (Redux Toolkit 2.17.0), TypeScript 7.1.2 (strict).

## Read this when

- Creating `createApi`, choosing `fetchBaseQuery` or a custom base query, defining endpoints, tags, or typed hooks.
- Normalizing errors, adding retry/auth refresh, or typing endpoint arguments/results/errors.

## API definition and base URL

Import React hooks from `@reduxjs/toolkit/query/react`; import core APIs (`fetchBaseQuery`, `retry`, `fakeBaseQuery`)
from `@reduxjs/toolkit/query`. Keep tag types domain-oriented and small; tag both entity IDs and list types so detail
and list queries invalidate together. Type every endpoint's argument, result, and error; never pass `any` through
generics or hooks.

`fetchBaseQuery` builds `new Request(...)`, which requires an **absolute URL** in Node/tests/SSR. Derive an absolute
base URL outside the browser (or inject a test `baseQuery`/`fakeBaseQuery`); relative `'/api/'` throws `ERR_INVALID_URL`
before `fetch` runs.

```ts
// app/services/baseQuery.ts
import { fetchBaseQuery, retry } from '@reduxjs/toolkit/query'

export const apiBaseUrl =
  typeof window === 'undefined' ? (process.env.API_BASE_URL ?? 'http://localhost:3000/api/') : '/api/'

export const rawBaseQuery = fetchBaseQuery({
  baseUrl: apiBaseUrl,
  credentials: 'include',
  prepareHeaders: (headers) => {
    headers.set('Accept', 'application/json')
    return headers
  },
})

// Retry transient network/5xx failures with capped exponential backoff.
export const retryingBaseQuery = retry(rawBaseQuery, {
  backoff: (attempt) => new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt)),
  retryCondition: (error: unknown) => {
    if (typeof error !== 'object' || error === null || !('status' in error)) return false
    const status = (error as { status: unknown }).status
    return status === 'FETCH_ERROR' || (typeof status === 'number' && status >= 500)
  },
})
```

`retry` defaults to 5 backoff retries; override globally or per endpoint with `extraOptions: { maxRetries }`. Call
`retry.fail(error)` to stop immediately (for example non-retryable 4xx). `queryFn` endpoints bypass retry; do not retry
non-idempotent mutations blindly.

```ts
// app/services/productsApi.ts
import { createApi } from '@reduxjs/toolkit/query/react'
import { retryingBaseQuery } from './baseQuery'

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
export type ProductTag = 'Product' | 'Order'

export const productsApi = createApi({
  reducerPath: 'productsApi',
  baseQuery: retryingBaseQuery,
  tagTypes: ['Product', 'Order'] satisfies ProductTag[],
  endpoints: (builder) => ({
    getProduct: builder.query<Product, string>({
      query: (id) => `products/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Product', id }],
    }),
    listProducts: builder.query<readonly Product[], { category?: string }>({
      query: (arg) => ({ url: 'products', params: { category: arg.category } }),
      providesTags: (result) =>
        result ? [...result.map(({ id }) => ({ type: 'Product' as const, id })), 'Product'] : ['Product'],
    }),
    createProduct: builder.mutation<Product, ProductInput>({
      query: (input) => ({ url: 'products', method: 'POST', body: input }),
      invalidatesTags: ['Product'],
    }),
  }),
})
export const { useGetProductQuery, useListProductsQuery, useCreateProductMutation } = productsApi
```

## Custom base queries and auth refresh

Wrap `fetchBaseQuery` to add auth, refresh, or error normalization. Pass the same `api` argument to preserve
`api.signal`, and keep `status`/`data` in errors. Serialize concurrent refreshes in a `WeakMap` keyed by the store's
`api.getState`; retry the original request once only and return the 401 if refresh fails to avoid loops.

```ts
// app/services/baseQueryWithAuth.ts
import type { BaseQueryApi, BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query'
import { rawBaseQuery } from './baseQuery'

const refreshByStore = new WeakMap<object, Promise<boolean>>()

type RawExtraOptions = Parameters<typeof rawBaseQuery>[2]

async function refreshSession(api: BaseQueryApi, extraOptions: RawExtraOptions): Promise<boolean> {
  const existing = refreshByStore.get(api.getState)
  if (existing) return existing
  // Share one refresh request across concurrent 401s for this store.
  const pending = (async () =>
    !(await rawBaseQuery({ url: 'auth/refresh', method: 'POST' }, api, extraOptions)).error)()
  refreshByStore.set(api.getState, pending)
  try {
    return await pending
  } finally {
    refreshByStore.delete(api.getState)
  }
}

export const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  const first = await rawBaseQuery(args, api, extraOptions)
  if (first.error?.status !== 401) return first
  // Retry the original request at most once after a successful refresh.
  if (!(await refreshSession(api, extraOptions))) return first
  return rawBaseQuery(args, api, extraOptions)
}
```

## Typed results, errors, and guards

Hook `error` is `BaseQueryError | SerializedError | undefined`; `catch`/`.unwrap()` rejections are `unknown`. Narrow
both with runtime guards before reading fields. Use `TypedUseQueryHookResult`/`TypedUseMutationResult` instead of
casting results; prefer schema/transform validation over casting `response.json()` to a domain type.

```ts
// app/services/apiErrors.ts
import type { SerializedError } from '@reduxjs/toolkit'
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query'

export function isFetchBaseQueryError(error: unknown): error is FetchBaseQueryError {
  return typeof error === 'object' && error !== null && 'status' in error
}

export function isErrorWithMessage(error: unknown): error is { message: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  )
}

export function getErrorMessage(error: unknown): string {
  if (isFetchBaseQueryError(error)) {
    if (isErrorWithMessage(error.data)) return error.data.message
    return typeof error.status === 'number' ? `Request failed (${error.status})` : 'Network error'
  }
  if (isErrorWithMessage(error)) return error.message
  return (error as SerializedError | null)?.message ?? 'Unexpected error'
}
```

```ts
// app/features/products/hooks/useProductName.ts
import { useGetProductQuery } from '../../../services/productsApi'

export function useProductName(id: string): string {
  const { data, isLoading, isError } = useGetProductQuery(id)
  if (isLoading) return 'Loading...'
  if (isError || !data) return 'Unavailable'
  return data.name
}
```

For error tests, use `fakeBaseQuery<ApiError>()` with `queryFn` returning `{ error }` and assert the error shape.

## Anti-patterns

- Relative `baseUrl: '/api/'` in Node/SSR/tests; casting responses without validation; `any` in generics.
- Secrets in arguments/cache/logs or module-scope mutable refresh state; ignoring `AbortSignal` or dropping
  `status`/`data`.
- Retrying non-idempotent mutations or creating refresh loops; broad `'ALL'` tags; hooks in Server Components.

## Validation

- `npx tsc --noEmit` passes with typed endpoint generics, error unions/guards, and no `any`.
- Test success/error/abort paths in Node/SSR and browser: absolute Request URL, retry limits/backoff, 401 refresh mutex
  (single retry/no loop), and normalized error status/data.
- Verify tags: queries provide expected IDs/types; mutations invalidate detail and list caches.
- Re-check `createApi`, `fetchBaseQuery`, `retry`, and utility signatures against RTK 2.17 docs/types.

## Sources

- [RTK Query overview](https://redux.js.org/toolkit/rtk-query/overview) and
  [TypeScript usage](https://redux.js.org/toolkit/rtk-query/usage-with-typescript) (accessed 2026-12-30).
- [Customizing queries and base queries](https://redux.js.org/toolkit/rtk-query/usage/customizing-queries) and
  [request behavior](https://redux.js.org/toolkit/rtk-query/usage/request-behavior) (accessed 2026-12-30).
- [RTK Query `createApi`](https://redux.js.org/toolkit/rtk-query/api/createApi) and
  [`fetchBaseQuery`](https://redux.js.org/toolkit/rtk-query/api/fetchBaseQuery) (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) (accessed 2026-12-30).
- [`@reduxjs/toolkit` on npm](https://www.npmjs.com/package/@reduxjs/toolkit) (accessed 2026-12-30).
