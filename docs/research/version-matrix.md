---
title: Version Matrix
description: Verified version baseline, requirements, deprecations, and proposed skill version gates.
status: research
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - research
  - versioning
  - manifest
related:
  - docs/research/index.md
  - docs/version-manifest.md
  - docs/research/conventions.md
---

# Version Matrix

Verified with `npm view <package> version` for exact latest stable releases, plus official release notes and
documentation for requirements and behavior.

## Runtime and framework baseline

| Package / standard | Current stable | Verified requirements or notes |
| --- | --- | --- |
| `react` | **19.3.1** | 19.3.0 released 2026-09-09; 19.3.1 released 2026-10-14. React Compiler 1.0.0 is a separate build-time package. |
| `react-dom` | **19.3.1** | Ships with React; match the React minor line for types and TypeScript support (see type rows below). |
| `next` | **16.5.3** | 16.5 released 2026-12-02. Engines: Node.js ≥ 20.9.0. Next.js 16 requires TypeScript ≥ 5.1 and modern browsers (Chrome/Edge/Firefox 111+, Safari 16.4+). |
| `@reduxjs/toolkit` | **2.17.0** | Released 2026-12-22. RTK 2.x requires TypeScript ≥ 5.4. Included RTK Query and Reselect; Immer 11.2.x. |
| `react-redux` | **9.3.3** | Peer dependencies include React 18/19 and Redux 5. |
| `tailwindcss` | **4.3.5** | 4.3 released 2026-05-08; install all Tailwind packages at the same version. |
| `@tailwindcss/turbopack` | **4.3.5** | First-party Turbopack loader for Tailwind CSS v4. Next.js 16.5 CSS docs configure it under `turbopack.rules` for the default Turbopack setup. |
| `@tailwindcss/postcss` | **4.3.5** | PostCSS integration; use for webpack/Rspack (including Next.js builds on those bundlers) or standalone PostCSS setups. No Autoprefixer package is required by the v4 install guide. |
| `typescript` | **7.1.2** | TypeScript 7 is the native, faster compiler. Next.js 16.3+ can use TypeScript 7 for build-time checking. RTK 2.x still declares support back to TS 5.4. |
| `babel-plugin-react-compiler` | **1.0.0** | Stable compiler; not enabled by default in Next.js unless configured. |
| `@types/react` | **19.3.4** | Match the React minor line (19.3.x here), not the runtime patch; check minimum TypeScript support (19.0→TS 5.1, 19.1→5.2, 19.2/19.3→5.6). |
| `@types/react-dom` | **19.3.0** | Match the React minor line and `@types/react` peer requirements. |
| Node.js | **26.15.1** locally | Repository tooling was inspected under Node 26.15.1. Next.js 16.5's own floor is 20.9.0. |

## Testing and quality tooling observed

These versions are current on npm but are not hard requirements for consuming
the skills.

| Package | Version |
| --- | --- |
| `vitest` | 5.1.2 |
| `@testing-library/react` | 16.3.3 |
| `@testing-library/user-event` | 14.6.15 |
| `@playwright/test` | 1.66.1 |
| `@types/node` | 26.6.12 |
| `axe-core` | 4.14.1 |
| `@axe-core/playwright` | 4.14.1 |
| `eslint` | 10.17.0 |
| `typescript-eslint` | 8.79.0 |
| `eslint-plugin-react-hooks` | 7.1.1 |
| `eslint-plugin-jsx-a11y` | 6.10.2 |
| `@eslint/js` | 10.0.1 |
| `prettier` | 3.10.3 |

## Standards and metrics

| Area | Current target | Important status detail |
| --- | --- | --- |
| Accessibility | **WCAG 2.2 AA** | W3C Recommendation dated 2024-12-12; backward-compatible with WCAG 2.1 and 2.0. WCAG 4.1.1 Parsing was removed. |
| ARIA | **WAI-ARIA 1.2** | W3C Recommendation. WAI-ARIA 1.3 was still a Working Draft (published 2026-06-04), so it is not the production target. |
| Core Web Vitals | **LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1** | Assessed at the 75th percentile of page visits, separately for mobile and desktop. |

## Deprecations and removals to avoid teaching as current

### Next.js 16.x

- Node.js 18 is no longer supported; minimum is 20.9.0.
- `next lint` was removed; run ESLint or Biome directly.
- AMP APIs and config were removed.
- `middleware.ts` is deprecated in favor of `proxy.ts`; `proxy.ts` runs on the
  Node.js runtime. Edge middleware remains only for legacy edge use cases.
- Synchronous access to `params`, `searchParams`, `cookies()`, `headers()`, and
  `draftMode()` was removed; these APIs are async.
- `serverRuntimeConfig` and `publicRuntimeConfig` were removed; use environment
  variables.
- `revalidateTag(tag)` with one argument is deprecated. Use
  `revalidateTag(tag, profile)` for stale-while-revalidate or `updateTag(tag)`
  in a Server Action for read-your-writes.
- `images.domains` is deprecated in favor of `images.remotePatterns`;
  `next/legacy/image` is deprecated.
- Turbopack is the default bundler. Webpack support is deprecated; Next.js 17
  is announced to remove webpack support in early 2027. Next.js 16 LTS support
  is extended through late 2028.
- Under Cache Components, route segment configs such as `dynamic`, `revalidate`,
  `fetchCache`, `dynamicParams`, and `runtime` are unsupported or removed.

### Redux Toolkit

- RTK 3.0 is a future roadmap item, not a current target. Do not teach planned
  3.0 APIs.
- RTK 2.x requires TypeScript 5.4 or newer.
- RTK 2.15 moved RTK Query runtime state into each store, which matters for SSR
  and tests. Older guidance that assumes shared closure state is stale.

### Tailwind CSS

- Tailwind CSS 4.x uses CSS-first configuration. The v3 `tailwind.config.js` +
  `content` array setup is migration material, not the default.
- v4 targets Safari 16.4+, Chrome 111+, and Firefox 128+.
- `start-*` and `end-*` positioning utilities were deprecated in v4.2 in favor
  of `inset-s-*` and `inset-e-*`.

## Proposed version gates for the skills

| Skill | Target baseline | Floor for applying current guidance |
| --- | --- | --- |
| React | React 19.3.x | 19.3+; route older projects to the React upgrade guide. |
| Next.js | Next.js 16.5.x App Router | 16.5+; do not present Pages Router patterns as current. |
| Redux Toolkit | RTK 2.17.x + React Redux 9.3.x | RTK 2.17+ and React Redux 9.3+ for current APIs. |
| RTK Query | RTK 2.17.x | 2.17+; call out 2.15+ per-store runtime behavior. |
| Tailwind CSS | Tailwind CSS 4.3.x | 4.3+; v3 projects need migration guidance first. |
| Accessibility | WCAG 2.2 AA / WAI-ARIA 1.2 | Standards are independent of package versions. |
| Web performance | Stable Core Web Vitals | Metric definitions are independent of framework versions. |
| Debugging | Current framework/tool stable lines | Use version-matched docs bundled with the installed framework. |

## Sources

- npm registry metadata queried with `npm view` for every package above
  (accessed 2026-12-30).
- [React versions](https://react.dev/versions) and
  [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3)
  (accessed 2026-12-30).
- [Next.js 16 release notes](https://nextjs.org/blog/next-16),
  [Next.js 16.5](https://nextjs.org/blog/next-16-5), and
  [Next.js 16.5 docs](https://nextjs.org/docs) (accessed 2026-12-30).
- [Next.js 16.3 release notes](https://nextjs.org/blog/next-16-3) for
  TypeScript 7 build checking and Instant Navigations (accessed 2026-12-30).
- [Redux Toolkit getting started](https://redux.js.org/toolkit/introduction/getting-started)
  and [RTK 2.17.0 release notes](https://github.com/reduxjs/redux-toolkit/releases/tag/v2.17.0)
  (accessed 2026-12-30).
- [Tailwind CSS installation](https://tailwindcss.com/docs/installation),
  [Tailwind CSS 4.3](https://tailwindcss.com/blog/tailwindcss-v4-3), and
  [Next.js CSS docs](https://nextjs.org/docs/app/getting-started/css) (accessed
  2026-12-30).
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and
  [WAI-ARIA 1.3 status](https://www.w3.org/TR/wai-aria-1.3/) (accessed
  2026-12-30).
- [Web Vitals](https://web.dev/articles/vitals) (accessed 2026-12-30).
