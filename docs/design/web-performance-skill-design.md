---
title: Web Performance Skill Design
description: Design record for the framework-neutral Core Web Vitals measurement, diagnosis, and verification skill.
status: approved
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - design
  - performance
related:
  - docs/research/web-performance.md
  - docs/skill-architecture.md
  - docs/authoring.md
---

# Web Performance Skill Design

## Intent

Add a framework-neutral `web-performance` skill for measuring, diagnosing, and improving Core Web Vitals. The skill owns
measurement methodology, diagnosis, budgets, and before/after verification; React, Next.js, and Tailwind own their API
controls.

Implemented at [skills/web-performance/SKILL.md](../../skills/web-performance/SKILL.md).

## Goals

- Measure field data first, reproduce the real bottleneck in the lab, change one cause, and prove improvement with
  distributions.
- Cover LCP, INP, CLS, TTFB, and FCP definitions, thresholds, field versus lab workflows, budgets, and regression
  checks.
- Cover loading/LCP, interactivity/INP, visual stability/CLS, runtime resources and third parties, soft navigations,
  CrUX field data, RUM instrumentation, and speculation rules/prerendering.
- Require a measurable goal and baseline before optimizing a route, cohort, or interaction.
- Hand implementation controls to framework skills by name while providing a self-contained measurement fallback.

## Non-goals

- React, Next.js, or Tailwind API rules such as transitions, caching, images, fonts, or CSS output.
- WCAG conformance criteria or motion-safety requirements.
- General debugging method and reproduction workflow.
- A single-number performance certification or universal budget without user/device context.

## Anti-goals

The skill fails if it:

- recommends optimizations without a recorded baseline field and/or lab measurement;
- compares a single lab run or treats Chrome-only CrUX data as all-user reality;
- recommends FID, ignores INP, or drops soft-navigation measurement from SPA analysis;
- mixes field and lab definitions or reports rounded CLS instead of the raw value;
- recommends preloads, early hints, speculation rules, or third-party scripts without checking priority and support;
- claims an improvement without distributions, sufficient samples, and stated caveats;
- depends on a framework skill or duplicates its API guidance.

## Constraints

- Baseline: stable Core Web Vitals at p75 with LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1, evaluated separately for mobile and
  desktop; `web-vitals` 6.2.3 and current browser Performance APIs.
- Browser APIs that are not baseline must be feature-detected with fallbacks, including in RUM and speculation guidance.
- References are flat files under `references/`, routed once from `SKILL.md`, and stay within repository budgets.
- Version and API claims are backed by [docs/research/web-performance.md](../research/web-performance.md) and primary
  browser/vendor documentation.

## Approaches considered

1. **Flat references split by measurement layer and metric. Chosen.** Separates measurement/budgets, loading, INP, CLS,
   field data, RUM, speculation, soft navigations, and runtime resources so tasks load only the needed method.
2. **One performance guide.** Rejected: field-data mechanics, RUM instrumentation, metric diagnosis, and resource
   strategy are distinct concerns and would overload every task.
3. **Framework-specific performance skill.** Rejected: measurement methodology and Core Web Vitals definitions are
   framework-neutral; framework skills own implementation controls.

## Skill structure

```text
skills/web-performance/
  SKILL.md
  references/
    measurement-and-budgets.md
    loading-and-lcp.md
    interactivity-and-inp.md
    visual-stability-and-cls.md
    runtime-resources-and-third-parties.md
    soft-navigations-and-spas.md
    field-data-and-crux.md
    speculation-rules-and-prerendering.md
    rum-instrumentation.md
```

| Reference                                | Responsibility                                                                                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `measurement-and-budgets.md`             | Metric definitions/thresholds, field vs lab workflow, timing APIs, budgets, experiments, regressions.        |
| `loading-and-lcp.md`                     | LCP discovery, TTFB, priority, image/font/CSS/JS delivery, preloads, streaming, LCP subparts, anti-patterns. |
| `interactivity-and-inp.md`               | INP input/processing/presentation breakdown, long tasks, yielding, callbacks, rendering cost, LoAF.          |
| `visual-stability-and-cls.md`            | CLS session windows, media/embed sizing, font metrics, animation, LayoutShift diagnostics, bfcache.          |
| `runtime-resources-and-third-parties.md` | Caching, compression, HTTP priorities, preconnect discipline, third-party scripts, resource budgets.         |
| `soft-navigations-and-spas.md`           | Hard vs soft navigation series, `reportSoftNavs`, SPA route RUM, navigation IDs, API limits.                 |
| `field-data-and-crux.md`                 | CrUX API/History/BigQuery/PSI mechanics, rolling windows, origin vs URL, p75, coverage, RUM reconciliation.  |
| `speculation-rules-and-prerendering.md`  | Speculation Rules, prefetch vs prerender, eagerness/limits, `Sec-Purpose`, analytics guard, metric impact.   |
| `rum-instrumentation.md`                 | web-vitals standard/attribution imports, typing, dedupe/lifecycle, beaconing, sampling, cleanup.             |

## Ownership and routing

- `web-performance` owns metric definitions and thresholds, field/lab methodology, CrUX and RUM mechanics, soft
  navigation measurement, budgets, LCP/INP/CLS diagnosis, resource priority, speculation rules, and verification.
- `react`, `nextjs`, and `tailwind-css` own the implementation controls; `accessibility` owns WCAG and motion safety;
  `debugging` owns reproduction and isolation for a specific regression.
- The route table selects one or two references per task; the skill remains usable without any companion skill.

## Validation

- Record baseline field/lab metrics, scope, device form factor, window, and sample rate before changing code.
- Reproduce with a trace and identify the exact bottleneck (LCP subpart, INP phase, CLS session window).
- Change one variable and re-measure with distributions and sufficient samples; account for CrUX lag and traffic mix.
- Add a regression guard where practical and state units, thresholds, conditions, and limitations.
- Verify browser API support and fallbacks; check raw values, beacon health, and absence of PII or secrets.
