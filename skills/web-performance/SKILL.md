---
name: web-performance
description:
  Use when measuring, diagnosing, or improving Core Web Vitals and web performance — LCP, INP, CLS, TTFB, FCP, field and
  lab measurement, CrUX/PageSpeed Insights/Lighthouse/web-vitals RUM instrumentation, soft navigations and SPAs,
  bfcache, preload/resource delivery, performance budgets, loading strategy, speculation rules/prerendering, or
  third-party impact.
---

# Web Performance Engineering

**Version:** Stable Core Web Vitals — LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at p75 (mobile and desktop separately);
web-vitals 6.2.3; current browser Performance APIs.

Measure field data first, reproduce the real bottleneck in the lab, change one cause, and prove improvement with
before/after distributions. This skill is framework-neutral: React, Next.js, and Tailwind own their API controls; this
skill owns what to measure, how to diagnose it, and how to verify a change helped.

## Project check

Before applying guidance:

- Determine the user population and device mix: field data (CrUX/PageSpeed Insights for public origins—Chrome-only,
  28-day rolling, p75—and RUM for app-specific flows/other browsers) segmented by route, device class, country, and
  navigation type (hard vs soft).
- Verify installed `web-vitals` version in `package.json`; this skill targets **6.2.3**. Upgrade notes: v5 removed FID
  (use INP); v6 adds opt-in soft-navigation reporting (`reportSoftNavs`) and defaults attribution
  `includeProcessedEventEntries` to `false`. Confirm attribution imports and Soft Navigation API support before relying
  on them.
- Identify the framework and rendering mode (SSR/SSG/CSR/hybrid) so you hand implementation controls to the right skill:
  React transitions/Suspense/compiler, Next.js caching/streaming/images/fonts/prefetching, Tailwind CSS output.
- Check existing measurement: web-vitals/attribution, RUM provider, performance budgets, CI checks, and lab setup
  (Chrome DevTools, Lighthouse, throttling).
- Define a measurable goal before optimizing (which metric, route, cohort, and current p75 value).

## Route the task

| Task                                                                                                                                                             | Reference                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Core Web Vitals definitions/thresholds, field vs lab workflow, Navigation/Resource Timing, budgets/Lighthouse CI, experiment design, regression checks           | [measurement-and-budgets.md](references/measurement-and-budgets.md)                         |
| LCP discovery, TTFB, priority, image/font/CSS/JS delivery, preload/modulepreload/Early Hints, streaming, LCP subparts, loading anti-patterns                     | [loading-and-lcp.md](references/loading-and-lcp.md)                                         |
| INP input/processing/presentation breakdown, long tasks, yielding, callbacks, rendering cost, DOM size, layout thrashing, LoAF                                   | [interactivity-and-inp.md](references/interactivity-and-inp.md)                             |
| CLS session windows, image/video/embed sizing, font fallback metrics, animation, LayoutShift diagnostics, bfcache/pageshow restore handling, field vs lab shifts | [visual-stability-and-cls.md](references/visual-stability-and-cls.md)                       |
| Caching, compression, HTTP priorities, preconnect discipline, third-party scripts, resource budgets, cleanup                                                     | [runtime-resources-and-third-parties.md](references/runtime-resources-and-third-parties.md) |
| Hard vs soft navigation series, `reportSoftNavs`, SPA route RUM, `navigationURL`/navigation IDs, Soft Navigation API limits                                      | [soft-navigations-and-spas.md](references/soft-navigations-and-spas.md)                     |
| CrUX API/History/BigQuery/PSI mechanics, 28-day rolling window, origin vs URL, p75, Chrome-only coverage, SPA/iframe attribution, RUM reconciliation             | [field-data-and-crux.md](references/field-data-and-crux.md)                                 |
| Speculation Rules, prefetch vs prerender, eagerness/limits/support, `document.prerendering`, `activationStart`, `Sec-Purpose`, analytics guard, metric impact    | [speculation-rules-and-prerendering.md](references/speculation-rules-and-prerendering.md)   |
| web-vitals standard vs attribution imports, `Metric` typing, dedupe/lifecycle, beacon/keepalive/sampling, attribution fields, cleanup                            | [rum-instrumentation.md](references/rum-instrumentation.md)                                 |

Route one or two references per task.

## Scope and fallback

**Owns:** Core Web Vitals definitions and thresholds, field/lab measurement methodology, CrUX/field-data mechanics, RUM
instrumentation, soft-navigation/SPA measurement, budgets, LCP/INP/CLS diagnosis, loading and resource-priority
strategy, speculation/prerendering, third-party impact, and before/after verification.

**Excludes:** React/Next.js/Tailwind API rules; WCAG conformance criteria (accessibility owns them); general debugging
process (debugging owns reproduction and isolation). Hand off implementation by name: `react` for transitions, deferred
values, Suspense, and compiler behavior; `nextjs` for Cache Components, streaming, prefetching, `next/image`,
`next/font`, and `next/script`; `tailwind-css` for CSS generation/output; `debugging` for isolating a specific
regression; `accessibility` for motion safety and WCAG criteria.

**Fallback floor when a companion is unavailable:** apply the measurement workflow, loading/interaction/stability
levers, and resource-delivery rules in this skill directly; use browser DevTools and field data; do not wait for another
skill.

## Validation

- Record baseline field and/or lab metrics for the specific route/interaction before changing code; document scope (URL
  vs origin), device form factor, window, and sample rate.
- Reproduce with a trace (DevTools Performance, LoAF where supported, web-vitals attribution) and identify the exact
  bottleneck (LCP subpart, INP phase, CLS session window/largest shift).
- Change one variable and re-measure with distributions/sufficient samples; compare p75 field or repeated lab runs, not
  a single run; account for seasonality, traffic mix, and the 28-day CrUX lag.
- Add a regression guard where practical (field RUM alert, CI Lighthouse budget, Playwright/DevTools trace assertion)
  with an owner and throttle assumptions.
- State units, thresholds, device/network conditions, and sample limitations; verify raw values (never rounded CLS), API
  support/fallbacks, beacon health, and no PII/secrets.
- Verify browser API support before recommending new APIs; feature-detect non-baseline APIs (`scheduler.yield`,
  LayoutShift, Soft Navigation, Long Animation Frames, Speculation Rules) and keep fallbacks.
