# Endpoints and Base Queries

**Version:** RTK Query (Redux Toolkit 2.17.0), TypeScript 7.1.2 (strict).

## Read this when

- Creating `createApi`, choosing `fetchBaseQuery` or a custom base query, defining endpoints, tags, or typed hooks.
- Normalizing errors, adding auth headers, or typing endpoint arguments/results/errors.

## API definition

Import React hooks from `@reduxjs/toolkit/query/react`; import core APIs (base queries, thunks) from
`@reduxjs/toolkit/query`. `createApi` defines a `reducerPath`, `baseQuery`, tag types, and query/mutation endpoints.
Generated React hooks are the default consumption path; `initiate` covers imperative access.

- Keep tag types domain-oriented and small (`Product`, `Order`, `User`); tags describe entity families, not UI widgets.
- Type every endpoint's argument, result, and error. Use `fetchBaseQuery`'s `FetchBaseQueryError` for normalized HTTP
  errors, or define your own error union for custom base queries; never pass `any` through generics or hooks.
- Use `providesTags` on queries and `invalidatesTags` on mutations to express invalidation relationships.
- Use `skipToken` for disabled conditional queries when hooks must be called unconditionally (or `skip: true` when
  providing an argument is harmless).

```ts
// app/services/productsApi.ts
import { createApi, fetchBaseQuery, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react'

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
  baseQuery: fetchBaseQuery({ baseUrl: '/api/', credentials: 'same-origin' }),
  tagTypes: ['Product', 'Order'] satisfies ProductTag[],
  endpoints: (builder) => ({
    getProduct: builder.query<Product, string>({
      query: (id) => `products/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Product', id }],
    }),
    listProducts: builder.query<readonly Product[], { category?: string }>({
      query: (arg) => ({ url: 'products', params: { category: arg.category } }),
      keepUnusedDataFor: 300,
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

Use `query` for `GET` reads and `mutation` for writes. `providesTags` callbacks receive `(result, error, arg)`; for list
endpoints usually tag both individual entity IDs and the list type so both detail and list queries invalidate.

## Custom base queries

A custom base query wraps `fetchBaseQuery` (or your own fetch/GraphQL client) to add auth headers, token refresh, error
normalization, or extra logging. Always preserve the `AbortSignal` from `baseQueryApi.signal`, and return
`{ error: { status, data } }` or `{ data }` shapes.

```ts
import { fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query'

interface ApiError {
  status: 'client' | 'server' | 'network'
  message: string
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: '/api/',
  prepareHeaders: (headers) => {
    headers.set('Accept', 'application/json')
    return headers
  },
})

export const baseQueryWithAuth: BaseQueryFn<string | FetchArgs, unknown, ApiError> = async (
  args,
  api,
  extraOptions,
) => {
  const result = await rawBaseQuery(args, api, extraOptions)
  if (result.error) {
    const status = result.error.status
    const isNetwork = status === 'FETCH_ERROR'
    const isServer = typeof status === 'number' && status >= 500
    const error: ApiError = {
      status: isNetwork ? 'network' : isServer ? 'server' : 'client',
      message: isNetwork ? 'Network unavailable' : isServer ? 'Server error' : 'Request failed',
    }
    return { error }
  }
  return result
}

export type ProductsApiError = ApiError | FetchBaseQueryError
```

To honor auth refresh, perform the retry inside the base query using `api.dispatch`/`api.getState` and pass the same
`signal`; do not create module-scope mutable auth state. Keep base queries pure per request and testable.

## Typed endpoint shapes

- Query arg types are the hook's first argument; results and errors flow into hook result unions (`isLoading`,
  `isSuccess`, `isError`, `error`, `data`, `refetch`).
- Mutation trigger types expose `trigger(arg)` and `.unwrap()` which throws on error; catch typed errors in the caller.
- Use transforms (`transformResponse`, `transformErrorResponse`) to validate/narrow unknown server payloads; never cast
  `response.json()` directly to a domain type without validation.
- Prefer `typed` helper wrappers/endpoint-level generics over casting hook results; avoid `any` in generics.

```ts
import { useGetProductQuery } from './productsApi'

export function useProductName(id: string): string {
  const { data, isLoading, isError } = useGetProductQuery(id)
  if (isLoading) return 'Loading...'
  if (isError || !data) return 'Unavailable'
  return data.name
}
```

## Error handling conventions

- Normalize errors into a consistent union (`status`, `message`, optional field errors) so UI can render safe messages
  and retry decisions.
- Avoid showing raw server error bodies or stack traces to users; log redacted server-side context.
- Map 401/403 to auth/authorization flows in the base query or calling layer without leaking token details.
- Treat all response data as untrusted input when rendering; validate/narrow before transformation.

## Anti-patterns

- Defining endpoint generics with `any`, casting responses without validation, or throwing raw `Response` objects into
  UI code.
- Putting auth tokens/secrets in query arguments, cache data, or logs.
- Duplicating API responses in Redux slices; use RTK Query cache selectors instead.
- Raw `fetch` wrappers per component instead of a shared `createApi`/base query.
- Base queries that ignore `AbortSignal` or swallow errors into `{ data: undefined }`.
- Overly broad tag types (single `'ALL'` tag) causing refetch storms or missed invalidations.
- Importing hooks from `@reduxjs/toolkit/query/react` in Server Components (Next.js App Router); RTK Query is
  client-only there.

## Validation

- `npx tsc --noEmit` passes with typed endpoint generics, tag types, and error unions; no `any`.
- Test success/error/abort paths of the base query (including network failure and 401/500 normalization).
- Verify cache tags: query provides expected IDs/types; mutation invalidates detail and list caches.
- Confirm hooks render loading/error/empty/success states with typed results.
- Re-check `createApi`, `fetchBaseQuery`, and utility signatures against RTK 2.17 docs/types.

## Sources

- [RTK Query overview](https://redux.js.org/toolkit/rtk-query/overview) and
  [RTK Query usage with TypeScript](https://redux.js.org/toolkit/rtk-query/usage-with-typescript) (accessed 2026-12-30).
- [RTK Query `createApi`](https://redux.js.org/toolkit/rtk-query/api/createApi) and
  [`fetchBaseQuery`](https://redux.js.org/toolkit/rtk-query/api/fetchBaseQuery) (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) (accessed 2026-12-30).
- [`@reduxjs/toolkit` on npm](https://www.npmjs.com/package/@reduxjs/toolkit) (accessed 2026-12-30).
