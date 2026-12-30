---
name: web-performance
description:
  Use when measuring, diagnosing, or improving Core Web Vitals and web performance — LCP, INP, CLS, field and lab
  measurement, performance budgets, loading strategy, resource delivery, or third-party impact.
---

# Web Performance Engineering

**Version:** Stable Core Web Vitals — LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at p75 (mobile and desktop separately);
web-vitals library and current browser Performance APIs.

Measure field data first, reproduce the real bottleneck in the lab, change one cause, and prove improvement with
before/after distributions. This skill is framework-neutral: React, Next.js, and Tailwind own their API controls; this
skill owns what to measure, how to diagnose it, and how to verify a change helped.

## Project check

Before applying guidance:

- Determine the user population and device mix: field data (CrUX/PageSpeed Insights for public origins, RUM for
  app-specific flows) segmented by route, device class, country, and navigation type.
- Identify the framework and rendering mode (SSR/SSG/CSR/hybrid) so you hand implementation controls to the right skill:
  React transitions/Suspense/compiler, Next.js caching/streaming/images/fonts, Tailwind CSS output.
- Check existing measurement: web-vitals/attribution, RUM provider, performance budgets, CI checks, and lab setup
  (Chrome DevTools, Lighthouse, throttling).
- Define a measurable goal before optimizing (which metric, route, cohort, and current p75 value).

## Route the task

| Task                                                                                                                              | Reference                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Core Web Vitals definitions, thresholds, field vs lab, RUM/web-vitals, attribution, budgets, experiment design, regression checks | [measurement-and-budgets.md](references/measurement-and-budgets.md)                         |
| LCP discovery, TTFB, priority, images/fonts/CSS/JS delivery, streaming, LCP subparts, loading anti-patterns                       | [loading-and-lcp.md](references/loading-and-lcp.md)                                         |
| INP input/processing/presentation breakdown, long tasks, yielding, callbacks, rendering cost, DOM size, layout thrashing          | [interactivity-and-inp.md](references/interactivity-and-inp.md)                             |
| CLS causes, image/video/embed sizing, font swap shifts, animation, bfcache, field vs lab layout shifts, measurement               | [visual-stability-and-cls.md](references/visual-stability-and-cls.md)                       |
| Caching, compression, HTTP priorities, preconnect/preload discipline, third-party scripts, resource budgets, cleanup              | [runtime-resources-and-third-parties.md](references/runtime-resources-and-third-parties.md) |

Route one or two references per task.

## Scope and fallback

**Owns:** Core Web Vitals definitions and thresholds, field/lab measurement methodology, budgets, LCP/INP/CLS diagnosis,
loading and resource-priority strategy, third-party impact, and before/after verification.

**Excludes:** React/Next.js/Tailwind API rules; WCAG conformance criteria (accessibility owns them); general debugging
process (debugging owns reproduction and isolation). Hand off implementation by name: `react` for transitions, deferred
values, Suspense, and compiler behavior; `nextjs` for Cache Components, streaming, prefetching, `next/image`,
`next/font`, and `next/script`; `tailwind-css` for CSS generation/output; `debugging` for isolating a specific
regression; `accessibility` for motion safety and WCAG criteria.

**Fallback floor when a companion is unavailable:** apply the measurement workflow, loading/interaction/stability
levers, and resource-delivery rules in this skill directly; use browser DevTools and field data; do not wait for another
skill.

## Validation

- Record baseline field and/or lab metrics for the specific route/interaction before changing code.
- Reproduce with a trace (DevTools Performance, LoAF where supported, web-vitals attribution) and identify the exact
  bottleneck (LCP subpart, INP phase, CLS source).
- Change one variable and re-measure with distributions/sufficient samples; compare p75 field or repeated lab runs, not
  a single run.
- Add a regression guard where practical (field RUM alert, CI lab budget, Playwright/DevTools trace assertion).
- State units, thresholds, device/network conditions, and sample limitations; never claim improvement without
  before/after evidence.
- Verify browser API support before recommending new APIs; feature-detect non-baseline APIs and keep fallbacks.
