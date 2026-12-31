---
title: Integration Recipes
description:
  Cross-skill composition recipes for React, React migration, Next.js, Redux Toolkit, RTK Query, Tailwind CSS,
  accessibility, performance, and debugging.
status: guide
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - recipes
  - react
  - nextjs
  - redux
related:
  - docs/research/version-matrix.md
  - docs/skill-architecture.md
---

# Integration Recipes

Baselines: React 19.3.1, Next.js 16.5.3, Redux Toolkit 2.17.0, React Redux 9.3.3, Tailwind CSS 4.3.5, TypeScript 7.1.2.
See [version-matrix.md](research/version-matrix.md).

These recipes show how the nine standalone skills compose without violating ownership. Each skill still works alone;
optional handoffs name companions and include local fallbacks.

```mermaid
flowchart BT
  react
  react-migration
  react --> react-migration
  nextjs --> react
  redux-toolkit --> react
  redux-toolkit --> nextjs
  rtk-query --> redux-toolkit
  rtk-query --> react
  rtk-query --> nextjs
  tailwind-css
  accessibility
  web-performance
  debugging
```

Edges show optional handoffs from a dependent skill to a companion (matching
[skill-architecture.md](skill-architecture.md)); no skill requires another.

Ownership reference: [skill-architecture.md](skill-architecture.md). Skill entry points:
[`react`](../skills/react/SKILL.md), [`react-migration`](../skills/react-migration/SKILL.md),
[`nextjs`](../skills/nextjs/SKILL.md), [`accessibility`](../skills/accessibility/SKILL.md),
[`web-performance`](../skills/web-performance/SKILL.md), [`redux-toolkit`](../skills/redux-toolkit/SKILL.md),
[`rtk-query`](../skills/rtk-query/SKILL.md), [`tailwind-css`](../skills/tailwind-css/SKILL.md),
[`debugging`](../skills/debugging/SKILL.md).

## 1. Standalone React SPA

**Skills:** `react` (required); `tailwind-css` for styling; `accessibility`, `web-performance`, `debugging` as needed.

1. Run the `react` project check: React/React DOM 19.3+, `@types/react` 19.x, compiler/lint config, test runner.
2. Route component/state work to `components-and-state.md`, Effects to `hooks-and-effects.md`, forms to
   `forms-and-actions.md`, transitions/Suspense to `rendering-and-transitions.md`, compiler/lint to
   `compiler-and-lint.md`, error boundaries to `error-handling.md`, testing to `testing.md`.
3. Create the client root with `createRoot` (see `dom-and-ssr.md`) and configure error callbacks.
4. Use the `tailwind-css` skill for CSS-first setup and tokens; keep framework-independent.
5. Verify with strict `tsc --noEmit`, `eslint-plugin-react-hooks`, and Testing Library/`user-event` tests under
   `StrictMode`.

**Boundary:** no Next.js routing/caching; no Redux unless added via recipe 4.

## 2. Standalone React SSR

**Skills:** `react` (required); `accessibility`/`web-performance`/`debugging` optional.

1. Use React DOM server APIs from the `react` `dom-and-ssr.md` reference: prefer `renderToPipeableStream` with Node
   Streams for streaming HTML, or `prerenderToNodeStream`/`prerender` + `resume` for static/incremental rendering.
2. Hydrate on the client with `hydrateRoot` and matching initial props/state; never create per-request state at module
   scope.
3. Use `use(browser())` (`react-dom`) for browser-only subtrees instead of `typeof window` render branching.
4. Serialize only minimal safe state; escape `<` as `\u003c` in hand-built `<script>` JSON and never include
   secrets/tokens/PII.
5. Test hydration under `StrictMode` and production builds; report mismatches with root error callbacks.

**Boundary:** React owns DOM SSR primitives only. Framework routing, caching, Server Components/Server Functions
transport, and deployment belong to the framework skill (`nextjs` when using Next.js).

## 3. React 18.3–19.3 upgrade step

**Skills:** `react-migration` (required for the step); `react` for current API semantics after acceptance; a framework
companion for framework-managed apps.

1. Choose only the current minor step: `18.3.x → 19.0.x`, `19.0.x → 19.1.x`, `19.1.x → 19.2.x`, or `19.2.x → 19.3.x`;
   never skip or combine steps.
2. Run the project check, effective runtime/framework checks, baseline, and security triage; stop on an unsupported
   window, mixed React copies, or missing framework support.
3. Apply only the step; run the checklist and verification floor; close out `coverage.md` with one disposition per
   change ID. Accept or release the step before starting the next one.
4. After acceptance, use `react` for current API guidance and any deferred feature adoption.

**Boundary:** no framework upgrade (future `nextjs-migration`), no new feature adoption, no unrelated cleanup.

## 4. Standalone React + Redux Toolkit / RTK Query

**Skills:** `react`, `redux-toolkit`; add `rtk-query` for server-state cache.

- Client state: `redux-toolkit` owns store design, slices, selectors/entities, thunks/listeners, React Redux bindings,
  and per-request SSR store transfer. It does not own server-state cache.
- Server state: `rtk-query` owns API reducer/middleware wiring, endpoints/base queries, cache lifecycle, invalidation,
  optimistic/streaming updates, and cache seeding. It does not re-teach store architecture.
- Standalone React SSR with Redux: create a store per request (`makeStore`), dispatch/preload needed data before
  rendering, serialize only safe preloaded state, hydrate the client store with it, and reset API state when the request
  store is discarded.
- Use the `react` skill for hooks/component semantics; use `redux-toolkit` `.withTypes` hooks and `createSelector` for
  selections.

**Fallback:** if only `rtk-query` is installed without `redux-toolkit`, use its minimal store/ApiProvider floor from
`skills/rtk-query/references/framework-integration.md`.

## 5. Standalone Next.js (App Router)

**Skills:** `nextjs` (required); `react` for React fundamentals; `tailwind-css` for styling; cross-cutting skills
optional.

1. Run the `nextjs` project check: Next.js 16.5+, Node.js ≥ 20.9.0, `cacheComponents: true` and
   `partialPrefetching: true` (or previous-model migration-only guidance), bundler/Tailwind config,
   `typedRoutes`/tooling.
2. Route App Router work to the matching `nextjs` reference: boundaries/routing, data fetching/streaming, Cache
   Components, navigation/prefetching, Server Actions/forms, Route Handlers/Proxy, errors, security/auth, metadata,
   styling, assets, production, testing/tooling.
3. Keep Server Components default and `'use client'` at leaves; isolate request-time reads under Suspense; cache
   explicitly with `'use cache'` + `cacheLife`/`cacheTag`; invalidate with `updateTag`/`revalidateTag(tag, profile)`.
4. Use `react` only for React API semantics (hooks/Effects/transitions/compiler); do not import React tutorials into
   framework routing/caching.
5. Style with `tailwind-css`: default Turbopack uses `@tailwindcss/turbopack` under `turbopack.rules`; PostCSS
   (`@tailwindcss/postcss`) only for webpack/Rspack; never both. Next.js owns CSS integration, Tailwind owns
   utility/token syntax.
6. Verify with `next build`, `npx tsc --noEmit`, `next typegen`, Playwright/`instant()`, lint/format, and Cache
   Components validation insights.

## 6. Next.js + Redux Toolkit + RTK Query

**Skills:** `nextjs`, `redux-toolkit`, `rtk-query`; `react` for component semantics.

- **Server data:** fetch in async Server Components or a server-only Data Access Layer; Cache Components owns persistent
  server caching; Server Actions handle mutations and invalidate Next.js cache tags (`updateTag`/`revalidateTag`).
- **Client state:** `redux-toolkit` owns the per-client store factory, `'use client'` provider with lazy initialization,
  route-state reset by key, serializable props, and safe preloaded state. Never create a module-scope store, never
  read/write the store from Server Components, and never copy Redux's `dynamic = 'force-dynamic'` example into Cache
  Components apps.
- **Client server-state cache:** `rtk-query` is client-only in App Router. Seed serializable entries during client store
  creation (`upsertQueryData` accepts a Promise in 2.17; `upsertQueryEntries` for batches); do not serialize RTK Query's
  full internal cache.
- **Isolation and invalidation:** per-store runtime (RTK 2.15+) isolates client caches per store. RTK Query cache and
  Next.js server caches are separate layers with separate lifetimes; after a Server Action mutation, invalidate Next.js
  cache tags and any mirrored client RTK Query cache independently.
- **Use Redux sparingly:** global client state such as cart/theme/session UI; route/search params, form state, and
  server data belong to Next.js/Server Components.
- **SSR limits:** do not apply RTK Query's Pages Router `next-redux-wrapper` SSR recipe to the App Router; generic SSR
  support is unstable and RTK Query should not run on the server there.

```mermaid
sequenceDiagram
  participant RSC as Server Component (fetch/DAL)
  participant SA as Server Action
  participant Store as Client store + RTK Query
  RSC->>Store: serializable props / seeded upsertQueryData
  Store->>SA: mutation dispatch (client)
  SA->>SA: validate, authorize, mutate
  SA-->>RSC: updateTag/revalidateTag + re-render
  SA-->>Store: action result
  Store->>Store: invalidate/refetch affected client cache
```

## 7. Cross-cutting workflows

| Workflow                     | Lead skill                       | Composes with                                                           | Boundary notes                                                                                                                                     |
| ---------------------------- | -------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tailwind design system       | `tailwind-css`                   | `react`/`nextjs` for component/framework rendering                      | Tailwind owns tokens/utilities/build integration; React/Next own rendering.                                                                        |
| Accessibility audit          | `accessibility`                  | `react`/`nextjs`/`tailwind-css` for implementation                      | Accessibility owns WCAG 2.2 AA/WAI-ARIA 1.2 criteria and test evidence; framework/Tailwind own mechanics. Automated scans never prove conformance. |
| Performance optimization     | `web-performance`                | `react`/`nextjs`/`tailwind-css` for controls; `debugging` for isolation | Performance owns field/lab measurement, budgets, LCP/INP/CLS diagnosis; framework skills own API rules. Require before/after evidence.             |
| Production bug hunt          | `debugging`                      | Owning framework/state skills for correct semantics                     | Debugging owns reproduction, evidence, isolation, fix verification; does not redefine framework semantics.                                         |
| Styling accessibility states | `tailwind-css` + `accessibility` | —                                                                       | Tailwind reference covers only syntax/variants (`focus-visible`, `aria-*`, reduced motion); WCAG criteria/thresholds belong to accessibility.      |

### Suggested combined prompts

- "Use nextjs + redux-toolkit + rtk-query to add a cart: server data for the catalog page, client store provider seeded
  from a Server Component, RTK Query client cache for quantity updates, and Server Action mutation invalidation for both
  cache layers."
- "Use react + accessibility to make this combobox follow the APG pattern: focus/keyboard behavior, ARIA states, and
  manual + axe evidence."
- "Use web-performance + debugging to diagnose why INP regressed after adding a chat widget; measure field data, trace
  the interaction, defer the script behind a facade, and verify before/after."

## Verification checklist for composed work

- Run `pnpm run validate:all` in this repository when editing skills or guides.
- Run each task's own validation (typecheck, tests, build, Playwright/lint) in the consuming project.
- Confirm no skill duplicated another skill's ownership or required a missing companion; verify the fallback floor
  applies when a companion is unavailable.
