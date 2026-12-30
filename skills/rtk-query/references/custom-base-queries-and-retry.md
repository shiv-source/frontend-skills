# Custom Base Queries, Retry, and Auth Refresh

**Version:** RTK Query (Redux Toolkit 2.17.0), TypeScript 7.1.2 (strict).

## Read this when

- Wrapping `fetchBaseQuery` for auth headers/refresh, retry/backoff, structured errors, or custom base-query tests.
- Preserving `AbortSignal` and avoiding refresh loops/duplicate refreshes across concurrent requests.

## Retry and composition

`retry(baseQuery, options)` wraps a base query with exponential backoff (5 retries by default); override globally with
`maxRetries` or `backoff`, or per endpoint via `extraOptions: { maxRetries }`. Use `retryCondition` to retry only
transient failures, call `retry.fail(error)` for non-retryable errors, and remember `queryFn` endpoints bypass the retry
wrapper. Preserve the same `api`/signal and keep normalized `status`/`data` in errors.

```ts
// app/services/retryBaseQuery.ts
import { fetchBaseQuery, retry } from '@reduxjs/toolkit/query'

export const baseUrl =
  typeof window === 'undefined' ? (process.env.API_BASE_URL ?? 'http://localhost:3000/api/') : '/api/'

export const rawBaseQuery = fetchBaseQuery({
  baseUrl,
  credentials: 'include',
  prepareHeaders: (headers) => {
    headers.set('Accept', 'application/json')
    return headers
  },
})

export const retryingBaseQuery = retry(rawBaseQuery, {
  backoff: (attempt) => new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt)),
  // Retry only transient network/5xx failures; retry.fail stops non-retryable cases immediately.
  retryCondition: (error: unknown) => {
    if (typeof error !== 'object' || error === null || !('status' in error)) return false
    const status = (error as { status: unknown }).status
    return status === 'FETCH_ERROR' || (typeof status === 'number' && status >= 500)
  },
})
```

## Auth refresh with a per-store mutex

Serialize concurrent refreshes in a `WeakMap` keyed by the store's `api.getState`; retry the original request once and
return the 401 if refresh fails to prevent loops. Reuse the same `api` so the original AbortSignal is preserved; avoid
module-scope mutable tokens in favor of store state/extra options.

```ts
// app/services/baseQueryWithReauth.ts
import type { BaseQueryApi, BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query'
import { rawBaseQuery } from './retryBaseQuery'

type RawExtraOptions = Parameters<typeof rawBaseQuery>[2]
const refreshByStore = new WeakMap<object, Promise<boolean>>()

async function refreshSession(api: BaseQueryApi, extraOptions: RawExtraOptions): Promise<boolean> {
  const existing = refreshByStore.get(api.getState)
  if (existing) return existing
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
  // Retry exactly once after refresh; return the 401 if refresh fails.
  if (!(await refreshSession(api, extraOptions))) return first
  return rawBaseQuery(args, api, extraOptions)
}
```

## Testing base queries

Test base queries directly with `await baseQuery(args, api, extraOptions)` using a mock `api` object or through a fresh
store with `fakeBaseQuery`/injected `extra`; assert retry counts/backoff, 401 refresh mutex (one refresh for concurrent
401s, no loops), preserved signal aborts, and structured error shapes. Mock at the network boundary (MSW/spyOn fetch)
and restore mocks in `afterEach`.

## Anti-patterns

- Retrying non-idempotent mutations or retrying forever; ignoring `retry.fail`/`queryFn` bypass behavior.
- Creating a refresh request per 401 without a mutex; losing `status`/`data`; ignoring `AbortSignal`.
- Token/secret handling in module scope or logs; testing internals instead of base-query behavior.

## Validation

- `npx tsc --noEmit` strict with typed errors; test network/5xx retry, 401 refresh concurrency/loop safety, abort
  cleanup, and normalized errors without `any`.
- Confirm base URLs are absolute in Node/SSR/tests and no secrets enter cache/logs.

## Sources

- [Customizing queries and base queries](https://redux.js.org/toolkit/rtk-query/usage/customizing-queries) and
  [request behavior](https://redux.js.org/toolkit/rtk-query/usage/request-behavior) (accessed 2026-12-30).
- [`fetchBaseQuery`](https://redux.js.org/toolkit/rtk-query/api/fetchBaseQuery) and
  [TypeScript usage](https://redux.js.org/toolkit/rtk-query/usage-with-typescript) (accessed 2026-12-30).
- [Redux Toolkit 2.17.0 release](https://github.com/reduxjs/redux-toolkit/releases/tag/v2.17.0) (accessed 2026-12-30).
