---
title: RTK Query Skill Design
description: Design record for the RTK Query client-side server-state cache skill, its host boundaries, and SSR limits.
status: approved
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - design
  - rtk-query
  - redux
related:
  - docs/research/rtk-query.md
  - docs/skill-architecture.md
  - docs/authoring.md
---

# RTK Query Skill Design

## Intent

Add a standalone `rtk-query` skill for RTK Query as a client-side server-state cache: endpoints, base queries, request
lifecycle, subscriptions, tag invalidation, mutations, optimistic and streaming updates, pagination, code splitting,
framework integration, SSR limits, and testing. It owns API reducer/middleware wiring and cache behavior; general client
state remains with `redux-toolkit`.

Implemented at [skills/rtk-query/SKILL.md](../../skills/rtk-query/SKILL.md).

## Goals

- Teach RTK Query's cache lifecycle, endpoint typing, tag invalidation, mutations, optimistic updates with rollback,
  streaming updates, pagination, and code splitting.
- Keep RTK Query client-side: on the server, use Server Components or a server data-access layer instead of treating RTK
  Query as a server cache.
- Cover store wiring, `<ApiProvider>`, per-store runtimes, React Strict Mode, and Next.js Client Component boundaries.
- Clarify SSR limits, the Pages Router `next-redux-wrapper` recipe conflict, and safe cache seeding.
- Require a project check for versions, store wiring, framework target, base query/errors, and TypeScript typing.
- Name optional companions without duplicating their wiring or making them mandatory.

## Non-goals

- General Redux store architecture, slices/selectors for client state, provider placement, route-state reset, and SSR
  store transfer (owned by `redux-toolkit`).
- React component/hook semantics, Next.js server data fetching/caching, Server Action security, accessibility criteria,
  performance budgets, or debugging method.
- Using RTK Query as a Next.js server cache or generic React SSR cache.

## Anti-goals

The skill fails if it:

- presents RTK Query as a server cache or recommends it for Server Component data fetching;
- copies the Pages Router `next-redux-wrapper` recipe into App Router apps;
- duplicates API reducer or middleware entries, uses a module-scope store, or creates per-request state incorrectly;
- omits tag invalidation, cache retention, or optimistic rollback behavior from mutation/cache guidance;
- leaks timers, subscriptions, or requests on unmount or cancellation;
- uses `any` in endpoints, hooks, errors, or cache updates;
- requires `redux-toolkit` or any other skill, or links to a sibling skill.

## Constraints

- Baseline: Redux Toolkit 2.17.0 (RTK Query ships inside), React Redux 9.3.3, React 19.3.1, Next.js 16.5.3, TypeScript
  7.1.2 strict (minimum 5.4).
- RTK Query runtime state is per store; SSR support has documented limits and is not a general server cache.
- References are flat files under `references/`, routed once from `SKILL.md`, and stay within repository budgets.
- Version-sensitive claims are backed by [docs/research/rtk-query.md](../research/rtk-query.md) and official Redux
  Toolkit/RTK Query sources.

## Approaches considered

1. **Flat references split by API-cache concern. Chosen.** Separates endpoints/base queries, cache lifecycle, mutations,
   framework integration, SSR limits, testing, pagination, custom base queries, and code splitting.
2. **One RTK Query reference.** Rejected: request lifecycle, optimistic updates, pagination, retry/auth, SSR limits, and
   testing are distinct concerns and would overload unrelated tasks.
3. **Combine with `redux-toolkit`.** Rejected: server-state cache and client-state architecture have separate ownership
   and lifecycles; keeping them independent preserves standalone installation.

## Skill structure

```text
skills/rtk-query/
  SKILL.md
  references/
    endpoints-and-base-queries.md
    cache-and-request-lifecycle.md
    mutations-and-optimistic-updates.md
    framework-integration.md
    ssr-and-hydration.md
    testing.md
    infinite-queries-and-pagination.md
    custom-base-queries-and-retry.md
    code-splitting-and-multi-api.md
```

| Reference                             | Responsibility                                                                                                   |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `endpoints-and-base-queries.md`       | `createApi`, `fetchBaseQuery`, base queries, typed generics, errors, tags, generated hooks.                      |
| `cache-and-request-lifecycle.md`      | Cache entries, subscriptions, retention, refetch/polling, `initiate()`, prefetch, cache selectors, reset.        |
| `mutations-and-optimistic-updates.md` | Mutations, tag invalidation, optimistic rollback/undo, upsert helpers, streaming cleanup, typed cache updates.   |
| `framework-integration.md`            | Store wiring, `setupListeners`, `<ApiProvider>`, Strict Mode, Next.js Client Component boundaries.               |
| `ssr-and-hydration.md`                | SSR limits, Pages Router recipe conflict, safe cache seeding, running queries, hydration ownership.              |
| `testing.md`                          | Fresh stores per test, absolute base URLs, network-boundary mocks, polling cleanup, rollback/cancellation tests. |
| `infinite-queries-and-pagination.md`  | `builder.infiniteQuery`, options, page limits, sequential refetch, `PARTIAL-LIST` consistency.                   |
| `custom-base-queries-and-retry.md`    | Custom base queries, retry/backoff, auth refresh mutex, error shapes, base-query tests.                          |
| `code-splitting-and-multi-api.md`     | `injectEndpoints`, `enhanceEndpoints`, `overrideExisting`, distinct `reducerPath`s, multi-API setup.             |

## Ownership and routing

- `rtk-query` owns API cache, endpoints, request lifecycle, tag invalidation, mutations, optimistic/streaming updates,
  API reducer/middleware wiring, per-store runtime, client cache seeding, and SSR limits.
- `redux-toolkit` owns general store design, slices/selectors, provider placement, route-state reset, and SSR store
  transfer; `react`, `nextjs`, accessibility, performance, and debugging keep their own concerns.
- `SKILL.md` routes one or two references per task and includes a minimal store/provider fallback when `redux-toolkit`
  is unavailable.

## Validation

- Type-check strict TypeScript with typed endpoints, tags, hooks, and errors; no `any`.
- Test loading/error/empty/success, retry, cancellation, invalidation, optimistic rollback, and streaming cleanup with
  fresh stores and network-boundary mocks.
- Verify cache retention, polling, and refetch with fake timers and no leaked timers or subscriptions.
- In Next.js, confirm calls occur only in Client Components, server data comes from RSC/DAL, and both Next.js cache tags
  and RTK Query cache invalidate independently.
- Validate the skill with the repository validator and verify version claims against official sources.
