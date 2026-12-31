---
title: Next.js Skill Design
description:
  'Design record for the standalone Next.js 16.5 App Router skill: Cache Components, boundaries, reference set, and
  ownership.'
status: approved
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - design
  - nextjs
related:
  - docs/research/nextjs.md
  - docs/skill-architecture.md
  - docs/authoring.md
---

# Next.js Skill Design

## Intent

Add a standalone `nextjs` skill for current Next.js 16.5 App Router applications. The skill owns framework behavior:
routing boundaries, data fetching and streaming, Cache Components, navigation, Server Actions, Route Handlers, Proxy,
errors, auth/security, metadata, CSS, assets, deployment, and tooling. React API semantics remain with `react`.

Implemented at [skills/nextjs/SKILL.md](../../skills/nextjs/SKILL.md).

## Goals

- Lead with Server Components and add `'use client'` only at the smallest interactive leaf.
- Treat Cache Components and Partial Prefetching as the current model: nothing caches implicitly; cache explicitly with
  `'use cache'`, `cacheLife`, and `cacheTag`, and isolate request-time work under Suspense.
- Cover the full App Router surface in focused references, including durable cache storage, Proxy, auth, security
  hardening, navigation traps, and streaming/Suspense pattern choices.
- Require a project check for versions, cache configuration, bundler/CSS integration, tooling, and migration-only legacy
  patterns before applying guidance.
- Keep version gates aligned with the Next.js 16.5.3 baseline and avoid experimental 16.5 features as defaults.
- Name optional companions with concrete fallbacks rather than requiring sibling skills.

## Non-goals

- React component, hook, rendering, or RSC API semantics.
- Redux/RTK Query state and cache design, Tailwind syntax, WCAG criteria, Core Web Vitals budgets, or general debugging.
- Pages Router recipes as current guidance, MDX, PWA/offline, i18n, multi-zone, custom server/webpack, adapters, AI SDK,
  analytics vendors, video, background jobs, platform quickstarts, and experimental 16.5 features.

## Anti-goals

The skill fails if it:

- mixes the Cache Components model with `dynamic`, `revalidate`, or `fetchCache` configuration recipes;
- teaches implicit caching, copies the `force-dynamic` example, or presents `middleware.ts` as the current Proxy model;
- re-teaches React hooks or Server Component API semantics instead of handing them to `react`;
- treats Pages Router recipes, `next lint`, AMP, `next/legacy/image`, or `images.domains` as current defaults;
- exposes secrets through client boundaries, serializable props, or Server Actions;
- loads every reference for every task or links to a sibling skill;
- treats experimental 16.5 features as production defaults.

## Constraints

- Baseline: Next.js 16.5.3 App Router, React 19.3.1, Node.js ≥ 20.9, TypeScript 7.1.2 strict (minimum 5.1); Turbopack is
  the default and webpack is deprecated.
- Current apps configure `cacheComponents: true` and explicit `partialPrefetching`; Cache Components guidance cannot be
  mixed with the previous explicit caching model.
- Tailwind integration follows the project bundler: `@tailwindcss/turbopack` under `turbopack.rules` or
  `@tailwindcss/postcss` for webpack/Rspack, never both.
- References are flat files under `references/`, routed once from `SKILL.md`; no cross-skill relative links.
- Version-sensitive claims are backed by [docs/research/nextjs.md](../research/nextjs.md) and official Next.js sources.

## Approaches considered

1. **Flat references split by framework concern. Chosen.** Separates Cache Components from durable cache storage, data
   fetching, streaming patterns, navigation, and Server Actions while keeping each file within budget.
2. **One Next.js reference.** Rejected: the App Router surface is too large and loading it would flood unrelated tasks.
3. **React-owned pages with additional Next.js notes.** Rejected: framework behavior has distinct caching, security, and
   deployment rules and needs its own owner.

## Skill structure

```text
skills/nextjs/
  SKILL.md
  references/
    routing-and-boundaries.md
    data-fetching-and-streaming.md
    streaming-and-suspense-patterns.md
    cache-components.md
    cache-storage-and-handlers.md
    navigation-and-prefetching.md
    navigation-traps.md
    server-actions-and-forms.md
    action-validation-and-optimistic.md
    route-handlers-and-proxy.md
    error-handling.md
    authentication-and-sessions.md
    security-hardening.md
    metadata-and-seo.md
    styling.md
    assets-and-optimization.md
    production-and-deployment.md
    testing-and-tooling.md
```

| Reference                             | Responsibility                                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `routing-and-boundaries.md`           | Routing/file conventions, layouts/pages, dynamic/parallel/intercepting routes, async request APIs, typed props.    |
| `data-fetching-and-streaming.md`      | RSC fetching, `React.cache`, preloading, streaming, `loading.tsx`/Suspense, client fetches, bots.                  |
| `streaming-and-suspense-patterns.md`  | Boundary choices, promises to `use()`, accessible fallbacks, proxy streaming.                                      |
| `cache-components.md`                 | Cache Components, `'use cache'`, `cacheLife`/`cacheTag`, invalidation, `ensureStatic`, `instant`, draft mode.      |
| `cache-storage-and-handlers.md`       | Durable storage, `'use cache: remote'`/`private`, `cacheHandlers`, multi-instance tags, migration.                 |
| `navigation-and-prefetching.md`       | `Link`, `next/form`, router hooks, redirects, prefetching, instant navigation, view transitions.                   |
| `navigation-traps.md`                 | `useLinkStatus` hints and URL-hook Suspense traps.                                                                 |
| `server-actions-and-forms.md`         | Server Actions, validation boundaries, ownership, single-roundtrip updates, revalidation.                          |
| `action-validation-and-optimistic.md` | Form UI, action state/status/optimistic hooks, pending, progressive enhancement, reset.                            |
| `route-handlers-and-proxy.md`         | Route Handlers, streaming, webhooks, CORS; Proxy runtime, matcher, rewrites, redirects, headers, limits.           |
| `error-handling.md`                   | Errors as values, `notFound`, error/global-error UI, catch/retry, redirects, fallback UI.                          |
| `authentication-and-sessions.md`      | Authentication, sessions, login/logout/refresh, DAL/DTO, authorization, Cache Components auth, draft mode.         |
| `security-hardening.md`               | Server Action origins/encryption/body limits, Route Handler CSRF/Origin, rate limits, CSP Proxy, sanitization.     |
| `metadata-and-seo.md`                 | Metadata/viewport, metadata files, OG images, sitemap/robots, JSON-LD, streaming metadata.                         |
| `styling.md`                          | Global CSS, CSS Modules, Sass, CSS-in-JS, import order, FOUC, Tailwind/Turbopack/PostCSS.                          |
| `assets-and-optimization.md`          | `next/image`, `next/font`, `next/script`, static assets, lazy/dynamic imports, third-party assets.                 |
| `production-and-deployment.md`        | Deployment, static export, self-hosting, cache handlers, multi-instance invalidation, version skew, `after()`.     |
| `testing-and-tooling.md`              | Vitest/Playwright/`instant()`, typed routes/TS checker, React Compiler, bundle analyzer, Web Vitals, bundled docs. |

## Ownership and routing

- `nextjs` owns App Router conventions, Server/Client boundaries, framework caching and invalidation, Server Actions,
  Route Handlers, Proxy, auth/security, metadata, styling integration, assets, deployment, and Next tooling.
- `react` owns React component/hook/RSC API semantics; `redux-toolkit` and `rtk-query` own client and server state;
  `tailwind-css`, `accessibility`, `web-performance`, and `debugging` own their cross-cutting concerns.
- The route table sends one or two references per task; each companion has a fallback floor.

## Validation

- Inspect versions, `next.config.ts` cache flags, bundler/CSS integration, tooling, and legacy patterns before applying
  guidance.
- Verify examples against strict TypeScript, runtime boundaries, and the example verification procedure.
- Confirm Cache Components, navigation, auth, and security claims against the research note and official Next.js
  sources.
- Validate the skill with the repository validator and keep references routed and within budget.
