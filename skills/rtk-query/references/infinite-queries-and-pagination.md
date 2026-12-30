# Infinite Queries and Pagination

**Version:** RTK Query (Redux Toolkit 2.17.0), React Redux 9.3.3, TypeScript 7.1.2 (strict).

## Read this when

- Implementing cursor/page pagination with `builder.infiniteQuery` or keeping indexed pages consistent after mutations.
- Configuring `infiniteQueryOptions`, page eviction, or sequential fetches.

## `builder.infiniteQuery`

`builder.infiniteQuery<Result, QueryArg, PageParam>({ query, infiniteQueryOptions })` requires `initialPageParam` and
`getNextPageParam` (plus optional `getPreviousPageParam`, `maxPages`, `refetchCachedPages`, default `true`). The query
function receives `{ queryArg, pageParam }`; hooks return `data.pages`, `data.pageParams`, `hasNextPage`,
`hasPreviousPage`, `fetchNextPage`, `fetchPreviousPage`, `refetch`, and `isFetching`/status flags. Use
`infiniteQueryOptions` to cap cached pages (`maxPages`) and control whether refetches reuse cached pages.

```ts
// app/services/postsApi.ts
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

export interface Post {
  id: string
  title: string
}

interface Page {
  items: readonly Post[]
  nextCursor: string | null
}

export const postsApi = createApi({
  reducerPath: 'postsApi',
  baseQuery: fetchBaseQuery({ baseUrl: typeof window === 'undefined' ? 'http://localhost:3000/api/' : '/api/' }),
  tagTypes: ['Post'],
  endpoints: (builder) => ({
    getPosts: builder.infiniteQuery<readonly Post[], string | undefined, string | null>({
      query: ({ pageParam, queryArg }) => ({
        url: 'posts',
        params: { cursor: pageParam, category: queryArg },
      }),
      providesTags: (result) => [
        ...(result?.pages.flatMap((page) => page.map((post) => ({ type: 'Post' as const, id: post.id }))) ?? []),
        { type: 'Post' as const, id: 'LIST' },
      ],
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage[0]?.id ?? undefined,
        maxPages: 5,
        refetchCachedPages: true,
      },
    }),
  }),
})
```

- Initiate imperatively with `endpoint.initiate({ direction: 'forward', param: arg })` or from hooks; sequential
  refetch/eviction follows page order and `maxPages` limits cached pages. Evict pages intentionally and refetch after
  mutations via tag invalidation (`PARTIAL-LIST` for indexed lists) or explicit page updates.
- For index/offset pagination use `PARTIAL-LIST` tags and invalidate/refetch only affected list pages after mutations;
  keep cursor/page params typed and validate response pages as untrusted data.

## Anti-patterns

- Hand-rolled loading flags/array concatenation instead of `infiniteQuery`; omitting
  `initialPageParam`/`getNextPageParam`.
- Unbounded pages without `maxPages`; stale page order after concurrent mutations/refetch; `any` page params.

## Validation

- Test first/next/previous pages, maxPages eviction, refetch of cached pages, and mutation invalidation consistency.
- Type page params/results explicitly; confirm concurrent fetches preserve order and no `any` appears.

## Sources

- [RTK Query infinite queries](https://redux.js.org/toolkit/rtk-query/usage/infinite-queries) and
  [pagination](https://redux.js.org/toolkit/rtk-query/usage/pagination) (accessed 2026-12-30).
- [RTK Query hooks](https://redux.js.org/toolkit/rtk-query/api/created-api/hooks) (accessed 2026-12-30).
- [`@reduxjs/toolkit` on npm](https://www.npmjs.com/package/@reduxjs/toolkit) (accessed 2026-12-30).
