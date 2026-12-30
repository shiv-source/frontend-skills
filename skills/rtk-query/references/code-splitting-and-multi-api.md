# Code Splitting and Multiple APIs

**Version:** RTK Query (Redux Toolkit 2.17.0), React Redux 9.3.3, TypeScript 7.1.2 (strict).

## Read this when

- Injecting endpoints per feature/lazy route, overriding endpoint definitions, or composing multiple RTK Query APIs.
- Configuring separate `reducerPath`s, middleware, and `<ApiProvider>` scope.

## `injectEndpoints` and `enhanceEndpoints`

Define a base API and inject endpoints from feature modules with `api.injectEndpoints({ endpoints })`; the returned
typed API includes new hooks. Re-injecting an existing endpoint name logs a warning/skips unless
`overrideExisting: true` (or `'throw'`) is set; use override only intentionally and keep the same API reference/types
for type augmentation. Call injection eagerly at module load or lazily during route loading before rendering consumers;
`enhanceEndpoints` adds tag types or updates endpoint definitions (for example provides/invalidates tags) without
redefining queries.

```ts
// app/services/baseApi.ts
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

export const baseApi = createApi({
  reducerPath: 'baseApi',
  baseQuery: fetchBaseQuery({ baseUrl: typeof window === 'undefined' ? 'http://localhost:3000/api/' : '/api/' }),
  tagTypes: ['Post'],
  endpoints: () => ({}),
})
```

```ts
// app/features/posts/postsApi.ts
import { baseApi } from '../../services/baseApi'

export interface Post {
  id: string
  title: string
}

export const postsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPost: builder.query<Post, string>({
      query: (id) => `posts/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Post', id }],
    }),
  }),
})

export const { useGetPostQuery } = postsApi
```

## Multiple APIs and provider scope

Each API needs a distinct `reducerPath`, its reducer registered in the store, and its middleware concatenated
(`apiA.middleware.concat(apiB.middleware)`) or supplied via `<ApiProvider api={api}>` for a standalone scope. Multiple
APIs share cache only through explicit coordination (invalidate tags in each or use one API where practical); avoid
duplicate middleware registration. `<ApiProvider>` manages its own store for one API; use Redux `<Provider>` with a
configured store when combining APIs or app slices.

```ts
// app/store/multiApiStore.ts
import { configureStore } from '@reduxjs/toolkit'
import { baseApi } from '../services/baseApi'

export const store = configureStore({
  reducer: { [baseApi.reducerPath]: baseApi.reducer },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
})
```

- `enhanceEndpoints({ addTagTypes: ['User'], endpoints: { getPost: { providesTags: ['Post', 'User'] } } })` can retrofit
  tags without rewriting base endpoints. Keep `overrideExisting: false` unless hot reload/tests need explicit overrides,
  and document why; avoid duplicate API instances that fragment cache.
- SSR/tests: per-store API runtime (2.15+) isolates each store; create stores per request/test and seed each API's cache
  intentionally; `<ApiProvider>` is client-only like hooks.

## Anti-patterns

- Multiple APIs with the same `reducerPath`/missing middleware; relying on module-scope singletons for per-request
  state.
- Re-injecting endpoints with different definitions silently; overriding without documenting why; duplicate cache
  layers.
- Importing hook modules in Server Components; using `<ApiProvider>` alongside a conflicting Redux store.

## Validation

- Typecheck strict; confirm injected endpoint hooks/types appear and `overrideExisting` behavior is intentional.
- Test store middleware has each API once; multiple APIs invalidate/coordinate caches deliberately.
- Provide fresh stores in tests/SSR; verify `<ApiProvider>` scope and no duplicate reducer/middleware warnings.

## Sources

- [RTK Query code splitting](https://redux.js.org/toolkit/rtk-query/usage/code-splitting) (accessed 2026-12-30).
- [RTK Query `createApi`](https://redux.js.org/toolkit/rtk-query/api/createApi) and
  [`ApiProvider`](https://redux.js.org/toolkit/rtk-query/api/ApiProvider) (accessed 2026-12-30).
- [Redux Toolkit 2.17.0 release](https://github.com/reduxjs/redux-toolkit/releases/tag/v2.17.0) (accessed 2026-12-30).
