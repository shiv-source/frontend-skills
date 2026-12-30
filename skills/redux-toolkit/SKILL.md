---
name: redux-toolkit
description:
  Use when designing, reviewing, or integrating Redux Toolkit 2.17 client state — store and slice design, selectors,
  entity adapters, thunks and listener middleware, React Redux bindings, per-request SSR stores, persistence/migration,
  middleware/DevTools, large-store architecture, or the Next.js App Router client-store boundary.
---

# Redux Toolkit Engineering

**Version:** Redux Toolkit 2.17.0, React Redux 9.3.3, React 19.3.1, TypeScript 7.1.2 (strict).

Use Redux Toolkit for shared, mutable **client** state: stores, slices, selectors, and side effects. Keep server
responses in the server-state cache (RTK Query or framework data APIs), not in slices. On the server, create a store per
request; in Next.js App Router, only Client Components create and use the store. Do not read or write the store from
Server Components.

## Project check

Inspect before applying guidance:

- **Versions:** `@reduxjs/toolkit` 2.17.x and `react-redux` 9.3.x. RTK 2.x requires TypeScript ≥ 5.4; 7.1 is supported.
  Below the gate, follow the RTK upgrade notes and do not assume current 2.14–2.17 APIs.
- **Store setup:** check how `configureStore`, root reducer, middleware, and typed hooks are defined; look for
  module-scope stores or module-scope listener middleware (bugs on the server and in Next.js).
- **Framework target:** standalone React SPA/SSR or Next.js App Router. For Next.js, detect the `'use client'` provider
  boundary and Cache Components (`cacheComponents: true`). RSC never use hooks/store; RTK Query owns API cache if
  present.
- **TypeScript:** check `RootState`, `AppDispatch`, selector hooks, and whether `.withTypes` is used. RTK-owned
  `Draft`/`Patch` types avoid direct Immer type imports.
- **Checks:** confirm `serializableCheck` and immutability checks are enabled in development; do not disable them to
  store non-serializable values.

## Route the task

| Task                                                                                                                                                    | Reference                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Store composition, `configureStore`, `createSlice` reducers/actions, state shape, serializability, `RootState`/`AppDispatch` inference, `combineSlices` | [store-and-slices.md](references/store-and-slices.md)                                 |
| Selectors, memoized derivation, `createSelector`, entity adapters (`createEntityAdapter`, `removeMany({ where })`, `selectByIds`), typed selectors      | [selectors-and-entities.md](references/selectors-and-entities.md)                     |
| `createAsyncThunk`, request lifecycle state, typed payload/error handling, listener middleware, `checkCurrent`, side-effect ownership                   | [async-and-side-effects.md](references/async-and-side-effects.md)                     |
| `<Provider>`, `useSelector`/`useDispatch`/`useStore` with `.withTypes`, narrow selections, component-facing types, re-render control                    | [react-integration.md](references/react-integration.md)                               |
| Per-request stores, standalone SSR serialization/hydration, Next.js App Router client-store boundary, route-state reset, Cache Components conflicts     | [ssr-and-nextjs.md](references/ssr-and-nextjs.md)                                     |
| Fresh store per test, selector/side-effect testing, typed test helpers, integration with Testing Library                                                | [testing.md](references/testing.md)                                                   |
| Upgrading RTK 2.x/React Redux 9/Redux 5/Immer 11/Reselect 5, codemods, 2.14–2.17 feature gates                                                          | [migration.md](references/migration.md)                                               |
| Storage rehydration validation, state versioning/migrations, quota/security errors, secrets/PII exclusion, debounced writes                             | [persistence-and-state-versioning.md](references/persistence-and-state-versioning.md) |
| Middleware order/`Tuple`/`prepend`/extraArgument, listener errors/unsubscribe, DevTools/sanitizers, tuned checks                                        | [middleware-and-devtools.md](references/middleware-and-devtools.md)                   |
| Feature folders, slice boundaries, selector co-location, lazy injection, normalization, undo/redo boundaries                                            | [large-store-architecture.md](references/large-store-architecture.md)                 |

Route one or two references per task.

## Scope and fallback

**Owns:** client-state modeling, store/slices/reducers, selectors, entity adapters, thunks/listener middleware, React
Redux bindings, per-request store factories, SSR state transfer, and the Next.js client-store boundary.

**Excludes:** server-state caching and endpoint lifecycle (RTK Query owns API reducer/middleware wiring, cache seeding,
invalidation, and SSR limits), React component/hook semantics (`react`), Next.js routing/caching/Server Actions
(`nextjs`), accessibility criteria, performance budgets, debugging workflow.

**Optional companions (named, not required):** `react` for component/hook semantics; `nextjs` for App Router boundaries
and Cache Components; `rtk-query` for server-state cache (do not duplicate its wiring here). Fallback floor when a
companion is unavailable: use a `makeStore` factory, wrap the app in `<Provider>` from a Client Component, create typed
`.withTypes` hooks, and keep the store serializable and per-request on the server.

## Validation

- `npx tsc --noEmit` with strict TypeScript and no `any`; verify `RootState`/`AppDispatch` and typed hooks infer
  correctly.
- Run unit/component tests with a fresh store per test; assert reducers, selectors, and side effects without shared
  state.
- Inspect state serializability in development; never disable `serializableCheck` for Dates/Maps/Sets/classes —
  serialize at boundaries instead.
- Verify SSR creates a store and listener middleware per request, deletes `window.__PRELOADED_STATE__` after hydration,
  and serializes only safe state; scan client payloads for secrets/PII.
- Run listener debounce/isolation and aborted-thunk tests; aborted requests must not show an error state.
- In Next.js, confirm no Server Component accesses the store and no `dynamic = 'force-dynamic'` example is copied into
  Cache Components apps.
- Verify guidance against official Redux Toolkit 2.17 and React Redux 9.3 docs and release notes; record the verified
  date in sources.
