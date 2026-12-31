---
title: Redux Toolkit Skill Design
description: Design record for the Redux Toolkit client-state skill, its React/SSR boundaries, and reference routing.
status: approved
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - design
  - redux
related:
  - docs/research/redux-toolkit.md
  - docs/skill-architecture.md
  - docs/authoring.md
---

# Redux Toolkit Skill Design

## Intent

Add a standalone `redux-toolkit` skill for shared, mutable client state: stores, slices, selectors, entity adapters,
thunks, listener middleware, React Redux bindings, per-request SSR stores, persistence, and the Next.js client-store
boundary. Server responses stay in the server-state cache; RTK Query owns API reducer/middleware wiring, cache seeding,
invalidation, and SSR limits.

Implemented at [skills/redux-toolkit/SKILL.md](../../skills/redux-toolkit/SKILL.md).

## Goals

- Model client state clearly with `configureStore`, slices, serializable state, and inferred `RootState`/`AppDispatch`.
- Cover selectors, entity adapters, async thunks, listener middleware, React bindings, SSR/Next.js boundaries, testing,
  migration, persistence, middleware/DevTools, and large-store architecture.
- Require a project check for versions, store setup, module-scope stores, framework target, TypeScript typing, and
  serializability checks.
- Keep SSR stores per request and keep Next.js stores inside Client Components.
- Name optional companions (`react`, `nextjs`, `rtk-query`) without duplicating their rules or requiring them.

## Non-goals

- RTK Query endpoint/cache design, tag invalidation, optimistic updates, API reducer/middleware wiring, or SSR cache
  limits (owned by `rtk-query`).
- React component/hook semantics (`react`), Next.js routing/caching/Server Actions (`nextjs`), accessibility criteria,
  performance budgets, or debugging workflow.
- Storing API responses in Redux slices.
- Module-scope stores or module-scope listener middleware that leak across requests.

## Anti-goals

The skill fails if it:

- duplicates RTK Query wiring or cache behavior while claiming to teach it;
- stores server responses in client-state slices instead of the server-state cache;
- creates a store or listener middleware at module scope for SSR or Next.js;
- disables `serializableCheck` to store Dates, Maps, Sets, or class instances;
- reads or writes the Redux store from a React Server Component;
- copies the `dynamic = 'force-dynamic'` example into a Cache Components app;
- persists secrets or PII, or uses `any` in state, selectors, or hooks;
- links to a sibling skill or makes a companion mandatory.

## Constraints

- Baseline: Redux Toolkit 2.17.0, React Redux 9.3.3, React 19.3.1, TypeScript 7.1.2 strict (RTK minimum 5.4).
- References are flat files under `references/`, routed once from `SKILL.md`, and stay within repository budgets.
- SSR and Next.js guidance respects per-request store creation, safe state serialization, and the Client Component
  provider boundary.
- Version-sensitive claims are backed by [docs/research/redux-toolkit.md](../research/redux-toolkit.md) and official
  Redux Toolkit/React Redux sources.

## Approaches considered

1. **Flat references split by state concern. Chosen.** Separates store/slices, selectors/entities, async side effects,
   React bindings, SSR, testing, migration, persistence, middleware/DevTools, and large-store architecture.
2. **Single Redux architecture reference.** Rejected: SSR, testing, persistence, and large-store concerns would
   overwhelm everyday slice or selector tasks.
3. **Combine with RTK Query in one state-management skill.** Rejected: client-state and server-state caching have
   different lifecycles and ownership; separate skills keep each usable alone.

## Skill structure

```text
skills/redux-toolkit/
  SKILL.md
  references/
    store-and-slices.md
    selectors-and-entities.md
    async-and-side-effects.md
    react-integration.md
    ssr-and-nextjs.md
    testing.md
    migration.md
    persistence-and-state-versioning.md
    middleware-and-devtools.md
    large-store-architecture.md
```

| Reference                             | Responsibility                                                                                                       |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `store-and-slices.md`                 | Store composition, `configureStore`, slices/reducers/actions, state shape, serializability, typed state.             |
| `selectors-and-entities.md`           | Selectors, memoized derivation, entity adapters, typed selectors.                                                    |
| `async-and-side-effects.md`           | `createAsyncThunk`, request lifecycle state, typed payloads/errors, listener middleware, side-effect ownership.      |
| `react-integration.md`                | Provider, typed hooks, narrow selections, component-facing types, re-render control.                                 |
| `ssr-and-nextjs.md`                   | Per-request stores, standalone SSR hydration, Next.js Client Component boundary, route-state reset, Cache conflicts. |
| `testing.md`                          | Fresh store per test, selector/side-effect tests, typed test helpers, Testing Library integration.                   |
| `migration.md`                        | RTK 2.x/React Redux 9/Redux 5/Immer 11/Reselect 5 upgrades and 2.14–2.17 feature gates.                              |
| `persistence-and-state-versioning.md` | Rehydration validation, state versioning, quota/security errors, PII exclusion, debounced writes.                    |
| `middleware-and-devtools.md`          | Middleware order, listener errors/unsubscribe, DevTools sanitizers, tuned checks.                                    |
| `large-store-architecture.md`         | Feature folders, slice boundaries, selector co-location, lazy injection, normalization, undo/redo boundaries.        |

## Ownership and routing

- `redux-toolkit` owns client-state modeling, store/slices, selectors/entities, thunks/listeners, React Redux bindings,
  per-request stores, SSR state transfer, and the Next.js client-store boundary.
- `rtk-query` owns server-state cache and endpoint lifecycle; `react` owns component/hook semantics; `nextjs` owns App
  Router caching and Server Actions; accessibility, performance, and debugging own their methods.
- `SKILL.md` routes one or two references per task and includes a self-contained fallback for optional companions.

## Validation

- Type-check strict TypeScript with no `any` and verify inferred state/hooks types.
- Run tests with a fresh store per test and assert reducers, selectors, and side effects without shared state.
- Verify SSR creates a store and listener middleware per request, removes preloaded state after hydration, and
  serializes only safe state.
- Verify aborted work does not surface as an error state and serializability checks stay enabled.
- Confirm no Server Component accesses the store and no `force-dynamic` recipe is copied into Cache Components apps.
- Validate the skill with the repository validator and verify version claims against official sources.
