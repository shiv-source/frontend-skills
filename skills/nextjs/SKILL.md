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

- **Versions:** `next` 16.5.x, `react` 19.3.x, Node.js ≥ 20.9, TypeScript ≥ 5.1 (7.1 via project-local `tsc`); below
  16.5 follow the upgrade guide and avoid 16.5-only APIs (`next build --analyze`, `prefetch="navigation"`,
  `partialPrefetching` defaults).
- **Cache model:** check `cacheComponents` and `partialPrefetching` in `next.config.ts`. Without `cacheComponents`, give
  previous-model migration-only guidance and never mix in `dynamic`/`revalidate`/`fetchCache` configs. With Cache
  Components, set `partialPrefetching` explicitly (`true` for current apps; `false` only for migration).
- **Bundler and CSS:** Turbopack is default; webpack is deprecated. Configure `@tailwindcss/turbopack` under
  `turbopack.rules` (default) or `@tailwindcss/postcss` for webpack/Rspack, never both.
- **Tooling:** `typedRoutes`, `reactCompiler`, TypeScript config, test runners (Vitest/Playwright), and
  `experimental.requestInsights`; prefer docs bundled in `node_modules/next/dist/docs/`.
- **Legacy patterns:** Pages Router recipes, `middleware.ts` as current, synchronous request APIs, `next lint`, AMP,
  `next/legacy/image`, and `images.domains` are migration-only.

## Route the task

| Task                                                                                                                                                                                         | Reference                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Routing/boundaries, layouts/pages/templates, dynamic/parallel/intercepting routes, `default.js`, async request APIs, typed props, root params                                                | [routing-and-boundaries.md](references/routing-and-boundaries.md)           |
| RSC fetching, `React.cache`, preloading, parallel/sequential fetching, streaming, `loading.tsx`/Suspense/`use`, client fetches, bots                                                         | [data-fetching-and-streaming.md](references/data-fetching-and-streaming.md) |
| Cache Components, `'use cache'`, `cacheLife`/`cacheTag`, invalidation, `refresh`, `ensureStatic`, `instant`, auth caching, draft mode                                                        | [cache-components.md](references/cache-components.md)                       |
| Durable cache storage, `'use cache: remote'`/`private`, `cacheHandlers`, multi-instance tags, previous-model migration                                                                       | [cache-storage-and-handlers.md](references/cache-storage-and-handlers.md)   |
| `Link`, `next/form`, router/navigation hooks, redirects, prefetching/Partial Prefetching, `navigation()`/`prefetch()`, instant navigation, view transitions, Activity                        | [navigation-and-prefetching.md](references/navigation-and-prefetching.md)   |
| `useLinkStatus` pending hints, URL-hook Suspense traps in layouts                                                                                                                            | [navigation-traps.md](references/navigation-traps.md)                       |
| Server Actions, forms, validation, pending/optimistic UI, progressive enhancement, revalidation after mutation                                                                               | [server-actions-and-forms.md](references/server-actions-and-forms.md)       |
| Route Handlers, Request/Response, streaming, webhooks, CORS, status codes; Proxy runtime, matcher, rewrites/redirects/headers, limits                                                        | [route-handlers-and-proxy.md](references/route-handlers-and-proxy.md)       |
| Errors as values, `notFound`, `error.tsx`/`global-error.tsx`, `catchError`/`retry`, redirects, event/async errors, fallback UI                                                               | [error-handling.md](references/error-handling.md)                           |
| Auth/session flows, DAL/DTO, `server-only`/env, taint, CSP, Server Action origins/encryption/IDOR/rate limits, render effects, Proxy limits                                                  | [security-and-auth.md](references/security-and-auth.md)                     |
| Metadata/viewport, metadata files, OG images/`ImageResponse`, sitemap/robots, JSON-LD, streaming metadata/`htmlLimitedBots`                                                                  | [metadata-and-seo.md](references/metadata-and-seo.md)                       |
| Global CSS, CSS Modules, external stylesheets, Sass, CSS-in-JS, import order/chunking, FOUC, Tailwind/Turbopack/PostCSS                                                                      | [styling.md](references/styling.md)                                         |
| `next/image`, `next/font`, `next/script`, static assets, lazy loading/dynamic imports, third-party assets                                                                                    | [assets-and-optimization.md](references/assets-and-optimization.md)         |
| Deployment, static export limits, build/Turbopack, self-hosting/cache handlers, multi-instance invalidation, encryption/version skew, streaming proxies, `after()`/shutdown, instrumentation | [production-and-deployment.md](references/production-and-deployment.md)     |
| Vitest/Playwright/`instant()`, typed routes/helpers/TS 7 checker, React Compiler, bundle analyzer, `useReportWebVitals`, bundled docs                                                        | [testing-and-tooling.md](references/testing-and-tooling.md)                 |

Route one or two references per task.

## Scope and fallback

**Owns:** App Router boundaries/file conventions, data fetching/streaming, Cache Components and storage, navigation and
prefetching, Server Actions, Route Handlers, Proxy, error UI, auth/security, metadata/SEO, CSS, assets, deployment, and
Next tooling.

**Excludes:** React hooks/render semantics (`react`), Redux/RTK Query state, Tailwind syntax (`tailwind-css`), WCAG
(`accessibility`), Core Web Vitals (`web-performance`), debugging method (`debugging`). Out of scope: Pages Router, MDX,
PWA/offline, i18n, multi-zone, custom server/webpack, adapter authoring, AI SDK, analytics vendors, video optimization,
background jobs, platform quickstarts, and experimental 16.5 features (Go route/proxy, `useOffline`, `imgOptSafeMode`,
Rust compiler, `global-not-found`, auth interrupts).

**Optional companions (named, not required):** `react`, `redux-toolkit`, `rtk-query`, `tailwind-css`, `accessibility`,
`web-performance`, `debugging`. Fallback floor: follow this skill's React boundary notes, use native accessible
semantics/labels, measure before optimizing, and reproduce before changing one variable. Tailwind fallback: use the
project's utility conventions; do not configure Tailwind beyond the documented Next.js integration.

## Validation

- `npx tsc --noEmit` with strict TypeScript; run lint and confirm no `next lint` dependency (removed in Next 16).
- `next build` (Turbopack) and `next typegen`; confirm route types, Cache Components insights, and bundle analyzer
  output are clean.
- Test Server Components, Server Actions, forms, Route Handlers, and cache invalidation; use Playwright `instant()` for
  instant-navigation regressions.
- Verify claims against bundled docs in `node_modules/next/dist/docs/` and official Next.js docs; record the verified
  date in sources.
- Do not disable Cache Components validation, type checks, or error boundaries to silence failures.
