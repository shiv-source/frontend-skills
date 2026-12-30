---
name: rtk-query
description:
  Use when designing, reviewing, or integrating RTK Query 2.17 server-state cache — API endpoints, base queries, cache
  lifecycle, tag invalidation, mutations, optimistic updates, streaming updates, infinite queries/pagination, Standard
  Schema validation, retry/auth-refresh base queries, code splitting/multi-API, lazy hooks, React/Next.js client
  fetching, or SSR limits.
---

# RTK Query Engineering

**Version:** Redux Toolkit 2.17.0 (RTK Query), React Redux 9.3.3, React 19.3.1, Next.js 16.5.3, TypeScript 7.1.2
(strict).

RTK Query is a **client-side server-state cache**. It owns API endpoints, request lifecycle, subscriptions, tag
invalidation, mutations, optimistic/streaming updates, and cache retention. It does not own general client-state
modeling or Next.js server caches. On the server, do not use RTK Query as a server cache; fetch in React Server
Components or a server data-access layer. The Pages Router `next-redux-wrapper` SSR recipe does not apply to the App
Router, and generic React SSR support is unstable.

## Project check

Inspect before applying guidance:

- **Versions:** `@reduxjs/toolkit` 2.17.x (RTK Query ships inside), `react-redux` 9.3.x, React 19.3.x, and TypeScript ≥
  5.4 (7.1 supported). 2.14–2.17 include cache entry selectors, DevTools action sanitizer, guarded optimistic `undo`,
  `removeQueryData`, refetch max-age options, `prefetch` promises, and Promise support in `upsertQueryData`; RTK 2.15
  made RTK Query runtime state per store.
- **Store wiring:** check whether the app uses an existing Redux store (`configureStore` with
  `[api.reducerPath]: api.reducer` and `api.middleware`) or `<ApiProvider api={api}>`. Detect duplicate API
  reducer/middleware entries or a module-scope store.
- **Framework target:** React SPA, standalone SSR, or Next.js App Router. In Next.js, confirm RTK Query runs only in
  Client Components and server data comes from Server Components/DAL. Detect `cacheComponents: true` and never treat RTK
  Query cache as a Next.js server cache.
- **Base query/errors:** inspect auth headers, refresh logic, error normalization, and abort-signal handling.
- **TypeScript:** check endpoint generics, tag types, hook types, and error types; no `any`.

## Route the task

| Task                                                                                                                                                                                  | Reference                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `createApi`, `fetchBaseQuery`, custom/retry/auth-refresh base queries, typed endpoint argument/result/error generics, error guards, tag types, generated hooks                        | [endpoints-and-base-queries.md](references/endpoints-and-base-queries.md)             |
| Cache entry lifecycle, subscriptions, `keepUnusedDataFor`, refetch/polling controls, `initiate()`, `prefetch`, cache selectors, `removeQueryData`, `resetApiState`, per-store runtime | [cache-and-request-lifecycle.md](references/cache-and-request-lifecycle.md)           |
| Mutations, tag invalidation, optimistic updates with rollback and guarded `undo`, `upsertQueryData`/`upsertQueryEntries`, streaming cleanup, typed hooks/cache updates                | [mutations-and-optimistic-updates.md](references/mutations-and-optimistic-updates.md) |
| Store reducer/middleware wiring, `setupListeners` cleanup, `<ApiProvider>`, React StrictMode, Next.js client-only boundaries, Server Action/client-cache coordination                 | [framework-integration.md](references/framework-integration.md)                       |
| SSR limits, Pages Router recipe conflict, safe cache seeding, `getRunningQueriesThunk`, `resetApiState`; store/provider/hydration owned by `redux-toolkit`                            | [ssr-and-hydration.md](references/ssr-and-hydration.md)                               |
| Fresh stores per test, Node/SSR absolute base URLs, `resetApiState`, network-boundary mocks, polling cleanup, error/rollback/cancellation tests                                       | [testing.md](references/testing.md)                                                   |
| Infinite queries/pagination: `builder.infiniteQuery`, `infiniteQueryOptions`, `maxPages`, sequential refetch, `PARTIAL-LIST` consistency                                              | [infinite-queries-and-pagination.md](references/infinite-queries-and-pagination.md)   |
| Custom base queries, retry/backoff, per-store auth refresh mutex, error shapes, base-query tests                                                                                      | [custom-base-queries-and-retry.md](references/custom-base-queries-and-retry.md)       |
| Code splitting (`injectEndpoints`, `enhanceEndpoints`, `overrideExisting`), distinct `reducerPath`s, multi-API middleware/`ApiProvider`                                               | [code-splitting-and-multi-api.md](references/code-splitting-and-multi-api.md)         |

Route one or two references per task.

## Scope and fallback

**Owns:** RTK Query API cache, endpoint definitions, base queries, request lifecycle, tag invalidation, mutations,
optimistic/streaming updates, API reducer/middleware wiring, per-store runtime, client cache seeding, cache separation
from Next.js server caches, and RTK Query SSR limits.

**Excludes:** Redux store architecture, slices/selectors for client state, provider placement, route-state reset, and
SSR store transfer (owned by `redux-toolkit`); React hook/component semantics (`react`); Next.js server data
fetching/caching (`nextjs`); security policy and Server Action rules (`nextjs`).

**Optional companions (named, not required):** `redux-toolkit` for store design; `react`; `nextjs`; `debugging`.
Fallback floor when `redux-toolkit` is unavailable (self-contained setup limited to enabling RTK Query): create a
minimal store with
`configureStore({ reducer: { [api.reducerPath]: api.reducer }, middleware: (gdm) => gdm().concat(api.middleware) })`,
wrap a standalone React app in `<Provider store={store}>` or use `<ApiProvider api={api}>`, and call
`setupListeners(store.dispatch)` in the client entry. In Next.js App Router, create that store per client inside a
`'use client'` provider (never module scope) and seed cache entries from serializable props; `ApiProvider` also works
inside a Client Component. Do not build general client-state architecture here.

## Validation

- `npx tsc --noEmit` with strict TypeScript; endpoint argument/result/error generics and tags are typed; no `any`.
- Test with a fresh store per test and network-boundary mocks: loading/error/empty/success, retry, cancellation,
  invalidation, optimistic rollback, and streaming cleanup.
- Verify cache retention, polling, and refetch behavior with fake timers and no leaked timers/subscriptions.
- In Next.js, confirm RTK Query is only called from Client Components; server data is fetched in RSC/DAL; mutations
  invalidate Next.js cache tags and client RTK Query cache independently.
- Never serialize tokens, secrets, or unfiltered PII into cache/preloaded state; inspect client payloads.
- Verify claims against RTK 2.17 release notes and current Redux RTK Query docs; record the verified date.
