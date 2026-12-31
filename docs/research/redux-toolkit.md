---
title: Redux Toolkit 2.17 Research
description: Research evidence for Redux Toolkit 2.17 store design, TypeScript, React bindings, and SSR/Next.js integration.
status: research
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - research
  - redux
  - typescript
target: "@reduxjs/toolkit 2.17.x with React Redux 9.3.x and TypeScript."
owner_of: application state modeling, store and slice design, selectors, middleware, React Redux bindings, and SSR/Next.js store integration.
related:
  - docs/research/index.md
  - docs/research/rtk-query.md
  - docs/research/react.md
  - docs/research/version-matrix.md
---

# Redux Toolkit 2.17 Research

## Version and requirements

- Current stable: **Redux Toolkit 2.17.0** (2026-12-22), **React Redux 9.3.3**.
- RTK 2.x requires **TypeScript 5.4+**. RTK 2.13 added official TypeScript 7
  support; current TypeScript 7.1 is supported.
- RTK includes Redux core, Immer, Reselect, and RTK Query. React bindings are
  installed separately as `react-redux`.
- RTK 3.0 is a roadmap item, not a target. Do not present future 3.0 APIs as
  current.

### Recent 2.x capabilities worth knowing

- RTK 2.14 exports `Draft` from `@reduxjs/toolkit` and `Patch` from `@reduxjs/toolkit/query` (cache updates), adds
  `removeMany({ where })` and `selectByIds` to entity adapters, and adds RTK
  Query cache selectors. Do not import Immer types directly when RTK re-exports
  the public type.
- RTK 2.15 makes RTK Query runtime state per store (most relevant to RTK Query;
  see [rtk-query.md](rtk-query.md)).
- RTK 2.16 adds guarded `undo` for optimistic RTK Query updates,
  `removeQueryData`, listener middleware `checkCurrent`, and more.
- RTK 2.17 updates Immer to 11.2.x, Reselect to 5.4.x, rewrites entity adapter
  internals for performance, and accepts a Promise in `upsertQueryData`.

## Recommended usage

- Use `configureStore` for store setup. It combines reducers, enables thunk by
  default, adds development checks, and wires Redux DevTools.
- Use `createSlice` for reducers, action creators, and action types. Write
  reducers with Immer's draft syntax and keep them pure.
- Use `createSelector` (re-exported Reselect) for derived or filtered data that
  would otherwise produce new references on every render.
- Use `createEntityAdapter` for normalized collections with lookup by ID,
  sorting, and predictable CRUD operations.
- Use `createAsyncThunk` for request lifecycle state in a slice, or listener
  middleware for reactive side effects. Do not put network calls directly in
  reducers.
- Use `combineSlices` for code-split or feature-owned slice composition when
  the app benefits from it; it is optional, not a default replacement for a
  clear root reducer.
- Keep state minimal and serializable. Derive values with selectors instead of
  storing duplicate derived state.
- Use Redux for truly global, shared, mutable client state. Prefer local
  component state, URL/search params, React context, or framework data APIs for
  local or server-owned data.

## TypeScript patterns

- Infer `RootState` and `AppDispatch` from the store factory:
  `ReturnType<typeof makeStore>`, `RootState = ReturnType<AppStore['getState']>`.
- Use React Redux's `.withTypes<...>()` to create typed `useDispatch`,
  `useSelector`, and `useStore` hooks. Do not hand-cast every selector.
- Type slice state explicitly where inference is insufficient; use
  `PayloadAction<T>` for action payloads.
- Avoid `any` in reducers, selectors, thunks, and listener predicates. Use
  `unknown` at external boundaries and validate before dispatching.
- Do not disable `serializableCheck` to store `Date`, `Map`, `Set`, class
  instances, functions, or Promises. Serialize at the boundary instead.
- Selectors should be pure and stable. Avoid returning a freshly created object
  or array on every call unless the component uses a stable selector and an
  appropriate equality comparison.

## React Redux integration

- Wrap the app in `<Provider store={store}>`; use hooks inside components.
- Keep state selection narrow: select only the fields a component needs.
- Use `createSelector` for derived collections and stable result references.
- React 19 and React Redux 9.3 are compatible; React's compiler does not remove
  the need to write stable selectors or correct subscriptions.
- Avoid using Redux as a message bus for every component interaction. Local
  state is cheaper and simpler.

## Server rendering and per-request stores

The current Redux server-rendering guide states:

- **Never create a store at module scope.** A module-scope store is shared by
  every request and leaks one user's state into another user's page.
- Create a store inside each request handler, framework loader, or request
  boundary via a factory such as `makeStore(preloadedState?)`.
- Redux's only server-side job is to provide the initial state. Render HTML and
  serialize `store.getState()` for hydration.
- Load required data before rendering. Await a fetch, a thunk, or an RTK Query
  `initiate` action before rendering HTML.
- In manual HTML SSR, escape serialized JSON before injecting it into a
  `<script>` context (`<` as `\u003c`) and sanitize or validate user input.
  Prefer framework-provided serialization instead of hand-built HTML.
- On the client, pass the preloaded state directly to `makeStore` and call
  `hydrateRoot`. Avoid retaining extra references so the state can be garbage
  collected.
- React Router framework mode and TanStack Start use route loaders. Next.js uses
  its own data-loading conventions. Do not transfer one framework's loader
  pattern to another.

## Next.js App Router integration

Current Redux guidance for Next.js differs materially from standalone SSR:

- RSC and Server Components cannot use hooks or React context and must not read
  or write the Redux store. Only Client Components create, provide, read, or
  write the store.
- Use a store factory (`makeStore`) and create it inside a `'use client'`
  provider with a lazy `useState` initializer. Do not create a module-scope
  store.
- Place the provider only as high as needed; a root layout provider makes the
  store persist across client-side navigation.
- Pass server-fetched data from a Server Component as serializable props. Seed
  the client store synchronously during store creation, not in `useEffect`,
  because Effects only run on the client and cause hydration mismatch.
- Route-scoped state persists across navigation when the store lives in a
  layout. Initialize it from route data on first render and key the component
  by the route identifier so each resource gets a fresh instance.
- Use Redux sparingly in Next.js: global mutable client state such as a cart,
  theme, or session UI state. Use Next.js route params, search params, form
  state, and Server Components for server-owned data.
- Server-side data fetching belongs in async Server Components using `fetch` or
  a data-access layer. RTK Query is for client-side fetching.
- With Next.js 16 Cache Components, request-specific data and session reads must
  be isolated under Suspense. Redux state is client state and does not cache
  server data.
- **Conflict to avoid:** Redux's Next.js guide still shows
  `export const dynamic = 'force-dynamic'` for user-specific routes. That route
  segment config errors under Cache Components. Follow the Next.js skill's
  Cache Components and authentication guidance instead.

## Scope boundaries

- **Redux Toolkit owns:** store composition, slices, reducers, selectors,
  middleware, entity adapters, React Redux binding, per-request store patterns.
- **RTK Query owns:** API endpoints, network cache, subscriptions, tag
  invalidation, mutations, and optimistic updates. Do not duplicate server
  responses in slices.
- **React owns:** component state, hooks, contexts, render behavior.
- **Next.js owns:** Server/Client boundaries, caching, Server Actions, and
  framework routing.
- **Web performance owns:** measurement and budgets. Redux guidance should
  mention selector stability as a rendering cost, not claim a performance win
  without measurement.

## Anti-patterns to call out

- Module-scope stores on a server.
- Initializing a Next.js store in `useEffect`.
- Reading the Redux store from a Server Component or passing the store instance
  into a Server Component.
- Storing server responses in both Redux slices and RTK Query cache.
- Putting secrets or session tokens in serialized client state.
- Storing non-serializable values and disabling development checks.
- Selecting an entire slice into every component or creating a new derived
  object in an inline selector.
- Using Redux for transient form state, hover state, or data already owned by
  the URL.
- Writing side effects in reducers or firing API calls directly from components
  when a thunk/listener/RTK Query endpoint is the right owner.

## Sources

- [Redux Toolkit getting started](https://redux.js.org/toolkit/introduction/getting-started)
  and [Redux Toolkit setup with Next.js](https://redux.js.org/usage/nextjs)
  (accessed 2026-12-30).
- [Redux server rendering](https://redux.js.org/usage/server-rendering)
  (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases)
  for 2.13–2.17 changes (accessed 2026-12-30).
- [React Redux usage with SSR](https://redux.js.org/usage/server-rendering)
  — redirect target checked; the canonical SSR guidance is the server-rendering
  page above (accessed 2026-12-30).
- [React Redux 9.3.3 package metadata](https://www.npmjs.com/package/react-redux)
  (accessed 2026-12-30).

- **2.15–2.17 capabilities:** per-store RTK Query runtime (2.15), listener `checkCurrent`/guarded optimistic `undo`/upsert options/`removeQueryData` (2.16), and Promise `upsertQueryData` (2.17).
