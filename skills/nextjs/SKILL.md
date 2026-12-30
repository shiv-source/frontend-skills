---
name: nextjs
description:
  Use when building, reviewing, or debugging Next.js 16.5 App Router apps — routing and boundaries, data fetching and
  streaming, Cache Components, navigation and prefetching, Server Actions and forms, Route Handlers and Proxy, errors,
  auth/security, metadata, CSS, images/fonts, deployment, or testing.
---

# Next.js 16.5 App Router Engineering

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2 (strict).

Build with Server Components by default and add `'use client'` only at the smallest interactive leaf. Current apps use
**Cache Components with Partial Prefetching** (`cacheComponents: true` and `partialPrefetching: true`): nothing is
cached implicitly; cache explicitly with `'use cache'` and `cacheLife`/`cacheTag`, and isolate request-time work under
`Suspense`. Next.js owns framework behavior; React API semantics belong to the `react` skill.

## Project check

Inspect before applying guidance:

- **Versions:** `next` 16.5.x and `react` 19.3.x; Node.js ≥ 20.9.0; TypeScript ≥ 5.1 (7.1 supported for build checking
  via the project-local `tsc`). Below 16.5, follow the Next.js upgrade guide and do not use 16.5-only APIs
  (`next build --analyze`, `prefetch="navigation"`, `partialPrefetching` defaults).
- **Cache model:** check `next.config.ts` for `cacheComponents` and `partialPrefetching`. If `cacheComponents` is not
  enabled, treat the app as the previous caching model: give migration-only guidance and never mix in
  `dynamic`/`revalidate`/`fetchCache` route configs as if Cache Components were active. With Cache Components enabled,
  `partialPrefetching` must be set explicitly (`true` for current apps; `false` only for migration).
- **Bundler and CSS:** Turbopack is the default; webpack is deprecated. Check for Tailwind's `@tailwindcss/turbopack`
  under `turbopack.rules` (default) or `@tailwindcss/postcss` for webpack/Rspack; never configure both for one build.
- **Tooling:** `typedRoutes`, `reactCompiler`, TypeScript config, test runners (Vitest/Playwright), and
  `experimental.requestInsights`. Prefer the version-matched docs bundled in `node_modules/next/dist/docs/`.
- **Known exclusions:** Pages Router recipes, `middleware.ts` as current, synchronous request APIs, `next lint`, AMP,
  `next/legacy/image`, and `images.domains` are migration-only.

## Route the task

| Task                                                                                                                                                                                                                | Reference                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Routing, layouts/pages/templates, dynamic/parallel/intercepting routes, `default.js`, Server/Client boundaries, async request APIs, typed route props, root params                                                  | [routing-and-boundaries.md](references/routing-and-boundaries.md)           |
| RSC fetch/database fetching, memoization, `React.cache`, preloading, parallel/sequential fetching, streaming, `loading.tsx`/Suspense/`use`, client fetch boundaries, bots                                           | [data-fetching-and-streaming.md](references/data-fetching-and-streaming.md) |
| Cache Components, `'use cache'` scopes, `cacheLife`/`cacheTag`, invalidation, `refresh`, `ensureStatic`, `instant`, cache handlers, previous-model migration, auth caching, draft mode                              | [cache-components.md](references/cache-components.md)                       |
| `Link`, `next/form`, router/navigation hooks, `useLinkStatus`, redirects, prefetching/Partial Prefetching, `navigation()`/`prefetch()`, instant navigation, view transitions, Activity state, slow-network UX       | [navigation-and-prefetching.md](references/navigation-and-prefetching.md)   |
| Server Actions, forms, validation, pending/optimistic UI, progressive enhancement, revalidation after mutation                                                                                                      | [server-actions-and-forms.md](references/server-actions-and-forms.md)       |
| Route Handlers, Web Request/Response, streaming, webhooks, CORS, status codes; Proxy runtime, matcher, rewrites/redirects/headers, limitations                                                                      | [route-handlers-and-proxy.md](references/route-handlers-and-proxy.md)       |
| Expected errors as values, `notFound`, nested `error.tsx`, `global-error.tsx`, `catchError`/`retry`, redirect/not-found semantics, event/async errors, safe fallback UI                                             | [error-handling.md](references/error-handling.md)                           |
| Auth/session flows, DAL/DTO, `server-only`/env vars, taint, CSP, Server Action origins/encryption/IDOR/rate limits, render side effects, Proxy limits                                                               | [security-and-auth.md](references/security-and-auth.md)                     |
| Metadata/viewport, metadata files, OG images/`ImageResponse`, sitemap/robots, JSON-LD, streaming metadata/`htmlLimitedBots`                                                                                         | [metadata-and-seo.md](references/metadata-and-seo.md)                       |
| Global CSS, CSS Modules, external stylesheets, Sass, CSS-in-JS, import order/chunking, FOUC, Tailwind/Turbopack/PostCSS integration                                                                                 | [styling.md](references/styling.md)                                         |
| `next/image`, `next/font`, `next/script`, static assets, lazy loading/dynamic imports, third-party assets                                                                                                           | [assets-and-optimization.md](references/assets-and-optimization.md)         |
| Deployment options, static export limits, build/Turbopack, self-hosting/cache handlers, multi-instance invalidation, encryption/version-skew keys, streaming proxies, `after()`/shutdown, instrumentation/telemetry | [production-and-deployment.md](references/production-and-deployment.md)     |
| Vitest/Playwright/`instant()`, TypeScript typed routes/helpers/plugin/TS 7 checker, React Compiler config, bundle analyzer, `useReportWebVitals`, version-matched docs                                              | [testing-and-tooling.md](references/testing-and-tooling.md)                 |

Route one or two references per task.

## Scope and fallback

**Owns:** App Router file conventions and boundaries, data fetching/streaming, Cache Components, navigation and
prefetching, Server Actions integration, Route Handlers, Proxy, error/not-found UI, auth and security architecture,
metadata/SEO, CSS integration, assets/optimization components, build/runtime/deployment behavior, and Next tooling.

**Excludes:** React hooks/render semantics (owned by `react`), Redux store design and RTK Query cache, Tailwind utility
syntax (owned by `tailwind-css`), WCAG criteria (`accessibility`), Core Web Vitals methodology (`web-performance`),
general debugging method (`debugging`). Specialist/experimental topics are out of scope: Pages Router, MDX, PWA/offline,
i18n routing, multi-zone/multi-tenant, custom server/webpack, adapter authoring, AI SDK, analytics vendor setup, video
optimization, durable background-job SDKs, platform-specific deployment quickstarts, and experimental 16.5 features (Go
Route Handlers `route.go`, Go Proxy `proxy.go`, `experimental.useOffline`, `experimental.imgOptSafeMode`, Rust React
Compiler, `global-not-found.js`, auth interrupts `forbidden`/`unauthorized`).

**Optional companions named, not required:** `react`, `redux-toolkit`, `rtk-query`, `tailwind-css`, `accessibility`,
`web-performance`, `debugging`. Fallback floor when a companion is unavailable: follow this skill's React boundary notes
for component basics, use native accessible semantics and labels, measure before optimizing, and reproduce before
changing one variable. Tailwind syntax fallback: use the project's existing utility conventions; do not configure
Tailwind in this skill beyond the documented Next.js integration.

## Validation

- `npx tsc --noEmit` with strict TypeScript; run the project's lint and confirm no `next lint` dependency (removed in
  Next 16).
- `next build` (Turbopack) and `next typegen`; confirm route types, Cache Components validation insights, and bundle
  analyzer output (`next build --analyze` or `next analyze`) are clean.
- Test Server Components, Server Actions, forms, Route Handlers, and cache invalidation at the boundaries the framework
  supports; run Playwright with `@next/playwright` `instant()` for instant-navigation regressions.
- Verify claims against version-matched bundled docs in `node_modules/next/dist/docs/` and official Next.js docs; record
  the verified date in sources.
- Do not recommend disabling Cache Components validation, type checks, or error boundaries to silence failures.
