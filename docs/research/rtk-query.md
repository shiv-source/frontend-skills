---
title: RTK Query Research
description: Research evidence for RTK Query 2.x endpoint cache, request lifecycle, framework integration, and SSR limits.
status: research
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - research
  - rtk-query
  - redux
target: RTK Query as shipped in @reduxjs/toolkit 2.17.x, with React 19.3 and React Redux 9.3.x.
owner_of: "server-state caching, API endpoint definitions, request lifecycle, tag invalidation, mutations, optimistic updates, and RTK Query's client/store integration."
related:
  - docs/research/index.md
  - docs/research/redux-toolkit.md
  - docs/research/react.md
  - docs/research/version-matrix.md
---

# RTK Query Research

## Current capabilities

- Import the React entry point from `@reduxjs/toolkit/query/react`; core
  (non-hook) entry is `@reduxjs/toolkit/query`.
- `createApi` defines a base query, tag types, and query/mutation endpoints.
- `fetchBaseQuery` is the default lightweight fetch wrapper. A custom base
  query adds auth headers, refresh logic, error normalization, or GraphQL.
- Generated React hooks are the default consumption path. `initiate`,
  `select`, `useQuery`, `useLazyQuery`, and `useMutation` cover imperative and
  declarative access.
- Endpoint cache entries are reference-counted by subscriptions. Cache lifetime,
  refetch behavior, polling, conditional fetching, and invalidation are
  configured per endpoint or hook.
- `providesTags` and `invalidatesTags` express invalidation relationships.
  Tag types should be domain-oriented and kept small.
- Mutations can invalidate tags, patch the cache in `onQueryStarted`, or apply
  optimistic updates with rollback handling.
- `onCacheEntryAdded` supports streaming or websocket updates with cleanup via
  the provided `cacheDataLoaded`/`cacheEntryRemoved` signals and `AbortSignal`.
- Infinite queries and pagination have supported APIs; use them instead of
  hand-rolling request-state flags.
- `setupListeners(store.dispatch)` enables `refetchOnFocus` and
  `refetchOnReconnect`.
- For apps without a Redux store, `<ApiProvider>` can provide RTK Query's
  store; apps with a store add the API reducer and middleware to
  `configureStore`.

## Changes in RTK 2.14–2.17 that affect guidance

- **2.14:** RTK Query cache entry selectors and `createApiActionSanitizer(api)`
  were added. `createApiActionSanitizer` is display-only: it appends the
  `(endpointName)` suffix to displayed action types and does not modify dispatched
  actions, payload, or meta (no redaction). Configure custom
  `devTools.actionSanitizer`/`stateSanitizer` hooks and gate DevTools with
  `devTools: process.env.NODE_ENV !== 'production'`. Prefer typed cache
  selectors over poking into internal state shapes.
- **2.15:** Each store gets its own RTK Query runtime for subscriber counts,
  timers, running requests, polling, and cache lifecycle. `resetApiState()`
  now resets only that store. `initiate()` promises resolve with their own
  request's result. This is important for SSR and test isolation; older
  guidance about shared API closures is stale.
- **2.16:** `upsertQueryEntries` gained an options argument for safer writes
  while fetches are in flight; guarded `undo` was added for optimistic updates;
  `api.util.removeQueryData` was added; `refetchOnFocus` and
  `refetchOnReconnect` accept a max data age; `prefetch` returns a promise;
  invalidation behavior under `invalidationBehavior: 'immediately'` was fixed.
- **2.17:** `upsertQueryData` accepts a promise; tag updates and middleware
  checks are faster; rehydration, error handling, infinite queries, mutations,
  and `fetchBaseQuery` received fixes.

## Caching and request behavior

- A query cache entry lives while at least one hook subscription is active and
  for the configured unused-data retention period afterward.
- Use `keepUnusedDataFor` to control how long unused data remains; avoid making
  every endpoint retain data indefinitely.
- Use `refetchOnMountOrArgChange`, `refetchOnFocus` (with a max age where
  appropriate), and `refetchOnReconnect` deliberately. Over-eager refetching
  creates duplicate requests and hurts interactivity.
- Do not duplicate server data in Redux slices. RTK Query already owns the
  normalized cache for server state; slices should own client/UI state and
  reference IDs if needed.
- Prefer invalidation tags for shared data and targeted cache updates for
  local, well-understood changes. Manual cache updates must keep list and
  detail queries consistent.
- Use `onQueryStarted` with `updateQueryData` for optimistic UI only when the
  rollback path and conflict behavior are explicit. Treat 2.16's guarded
  `undo` as the supported modern pattern where applicable.
- Remove cached data with current utilities (`removeQueryData` or
  `resetApiState`) rather than mutating internal cache structures.
- A custom base query must normalize errors into a typed, consistent shape and
  preserve abort signals. Do not throw raw `Response` objects into UI code.

## React and framework integration

### React

- Add `[api.reducerPath]: api.reducer` to the root reducer and
  `api.middleware` to the middleware chain. Put `setupListeners` in the client
  entry point.
- Wrap the app in the Redux `<Provider>`; generated hooks read RTK Query state
  from that store.
- Use the generated `useQuery` and `useMutation` hooks instead of manually
  dispatching `initiate` in components unless the imperative behavior is
  required.
- In React 18/19 Strict Mode, effect cleanup and suspended rendering can
  subscribe/unsubscribe more than once in development. RTK Query manages this;
  do not add bespoke request deduplication on top without evidence.
- Select only the fields the UI needs from hook results to reduce rerenders.
- Treat all client-side API data as untrusted input when rendering or
  transforming it.

### Next.js App Router

Current Redux guidance for Next.js is explicit:

- **RTK Query is for client-side fetching only.**
- Server Components must not call RTK Query hooks and must not access the
  Redux store.
- Fetch server data in async Server Components (or a server data-access layer)
  and pass only serializable, safe fields to Client Components.
- Client state and RTK Query live below a `'use client'` provider that creates
  a per-request/per-client store with a factory. Do not use a module-scope store.
- For data needed by Client Components, prefer passing Server Component props.
  If a client cache entry should start warm, seed the RTK Query cache with
  serializable data during client store creation (for example with
  `upsertQueryData`, which accepts a promise in 2.17) rather than serializing
  RTK Query's entire internal cache.
- After a Server Action mutation, invalidate the relevant Next.js cache tags
  (`updateTag` for read-your-writes or `revalidateTag` with a profile) and
  update/invalidate any client RTK Query cache that mirrors the affected data.
  Treat these as two cache layers with separate lifetimes.
- RTK Query's cache does not replace Next.js Cache Components, Server Component
  caching, or Server Actions. Conversely, Next.js server caches do not hydrate
  client RTK Query state automatically.

## SSR and hydration: current limits

This is the most outdated and most misunderstood part of RTK Query guidance.

### What the official RTK Query SSR page still documents

- A Next.js **Pages Router** setup using `next-redux-wrapper`,
  `getStaticProps`/`getServerSideProps`, endpoint `initiate` dispatches,
  `getRunningQueriesThunk`, and `extractRehydrationInfo` for the wrapper's
  `HYDRATE` action.
- A generic SSR escape hatch that constructs a custom `createApi` with
  `reactHooksModule({ unstable__sideEffectsInRender: true })` so queries can run
  during render. The API is explicitly marked unstable.
- Resetting API state after rendering in a disposable server store to avoid
  lingering timers.

### What that means for current projects

- **Do not port the Pages Router `next-redux-wrapper` recipe into the Next.js
  App Router.** It relies on removed data-fetching APIs and does not model
  Server Components, streaming, Suspense, or Cache Components.
- **Do not use RTK Query in Server Components as a server cache.** Redux's
  current Next.js guide limits it to the client.
- For Next.js App Router, the supported architecture is: fetch on the server in
  RSC/DAL; fetch on the client with RTK Query; pass safe serializable data across
  the boundary; invalidate each cache explicitly after mutations.
- For standalone React SSR, the stable contract is less complete than Redux's
  own store SSR contract. Use a per-request store, dispatch queries before
  rendering, await `getRunningQueriesThunk` where the chosen SSR integration is
  supported, serialize only safe state, hydrate the same store, and reset API
  state when the request store is discarded. Treat the generic SSR integration
  as unstable and verify it with the project's React/framework versions.
- RTK 2.15's per-store runtime reduces cross-request timer/subscriber leakage,
  but it does not make React Server Components support automatic; the boundary
  and data-loading rules still apply.
- Never serialize auth tokens, secrets, or unfiltered PII into a client cache.
  SSR state is visible to the browser.

## Testing

- Create a fresh store per test; RTK 2.15's per-store runtime prevents
  cross-test timer and subscription state from leaking through the shared API
  object.
- Use `resetApiState` between tests or a new store instance for each test.
- Mock at the network boundary (for example with Mock Service Worker) or use a
  test `baseQuery`; test loading, error, empty, retry, cancellation, and cache
  invalidation paths.
- Use fake timers for polling and retention tests, and verify cleanup by
  checking that no timers or subscriptions remain.
- Type responses and errors explicitly; avoid `any` in endpoint generics and
  hook results.

## Scope boundaries

- **RTK Query owns:** API cache, request lifecycle, invalidation, optimistic
  mutations, polling, streaming cache updates, and server-state synchronization.
- **Redux Toolkit owns:** the store, slices, selectors, middleware, and client
  state. RTK Query integrates into that store but does not replace state
  modeling.
- **React owns:** component semantics and hook behavior.
- **Next.js owns:** server data fetching, cache invalidation across Next.js
  caches, and Server Action security.
- **Web performance owns:** measuring request waterfalls and data-loading
  impact. RTK Query guidance should describe mechanisms, not promise speedups.

## Anti-patterns to call out

- Using RTK Query on the server in Next.js App Router.
- Copying the Pages Router `next-redux-wrapper` SSR recipe into App Router.
- Creating a module-scope store or a module-scope API runtime shared across
  requests.
- Duplicating cached server data into slices.
- Treating RTK Query cache as a security boundary or storing secrets in it.
- Assuming `createApiActionSanitizer` redacts payloads/meta, or shipping
  production builds with Redux DevTools enabled by default.
- Manual `useEffect` fetch loops around hooks, or manual request de-duplication
  that fights RTK Query's subscription model.
- Unbounded `keepUnusedDataFor` and ubiquitous polling.
- Optimistic updates with no rollback or conflict policy.
- Mutating cache internals directly or depending on undocumented state shapes.
- Passing `any` through endpoint generics and UI components.

## Sources

- [RTK Query overview](https://redux.js.org/toolkit/rtk-query/overview) and
  [usage with TypeScript](https://redux.js.org/toolkit/rtk-query/usage-with-typescript)
  (accessed 2026-12-30).
- [RTK Query server-side rendering](https://redux.js.org/toolkit/rtk-query/usage/server-side-rendering)
  and [request behavior](https://redux.js.org/toolkit/rtk-query/usage/request-behavior)
  (accessed 2026-12-30).
- [Redux Toolkit setup with Next.js](https://redux.js.org/usage/nextjs) and
  [Redux server rendering](https://redux.js.org/usage/server-rendering)
  (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases)
  for 2.14–2.17 behavior changes (accessed 2026-12-30).
- [`createApiActionSanitizer`](https://redux.js.org/toolkit/rtk-query/api/createApiActionSanitizer)
  and [`configureStore`](https://redux.js.org/toolkit/api/configureStore)
  (accessed 2026-12-30).
- **2.14–2.17 APIs:** cache entry selectors (`selectEntriesForEndpoint`/`selectAllQueryEntries`), `infiniteQuery` with `infiniteQueryOptions`, Standard Schema (`responseSchema` etc., 2.7+), `retry` base-query enhancer, code splitting (`injectEndpoints`/`enhanceEndpoints`), per-store runtime (2.15), `retainFor`/function polling/`skipPollingIfUnfocused`/`getRunningQuery`/`getMiddlewareState`/`invalidationBehavior` (2.15–2.16), and sanitizer semantics (display-only labeler, not redaction).
