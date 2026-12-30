# Measurement and Budgets

**Version:** Stable Core Web Vitals (LCP, INP, CLS), web-vitals 6.2.3, Chrome DevTools/Lighthouse/CrUX,
WCAG-independent.

## Read this when

- Defining performance goals, reading field or lab data, choosing measurement methodology, or adding budgets and
  regression checks.

## Core Web Vitals and thresholds

| Metric                          | Good (p75) | Needs improvement | Poor     | Measures                                                      |
| ------------------------------- | ---------- | ----------------- | -------- | ------------------------------------------------------------- |
| LCP (Largest Contentful Paint)  | ≤ 2.5 s    | > 2.5 s–≤ 4.0 s   | > 4.0 s  | Loading: largest visible content element render               |
| INP (Interaction to Next Paint) | ≤ 200 ms   | > 200 ms–≤ 500 ms | > 500 ms | Responsiveness across clicks, taps, key presses for lifecycle |
| CLS (Cumulative Layout Shift)   | ≤ 0.1      | > 0.1–≤ 0.25      | > 0.25   | Unexpected visual movement (largest session window)           |
| TTFB (diagnostic)               | ≤ 800 ms   | > 800 ms–≤ 1.8 s  | > 1.8 s  | Server/network response before content starts                 |
| FCP (diagnostic)                | ≤ 1.8 s    | > 1.8 s–≤ 3.0 s   | > 3.0 s  | First text/image painted                                      |

- Assess Core Web Vitals at the **75th percentile of page visits**, separate **mobile and desktop**; a page passes only
  when all three are good. FID is retired; use INP. TBT is a lab proxy, not a field Core Web Vital.
- LCP subparts are TTFB, resource load delay, resource load duration, and element render delay. Targets for a good LCP:
  TTFB ~40%, resource load delay <10%, resource load duration ~40%, element render delay <10%; fix the dominant subpart.
- INP = input delay + processing duration + presentation delay. Inspect the longest interactions (one highest outlier is
  ignored per 50 interactions); do not optimize an average.
- **CLS is the largest session window**, not the sum of every shift over the page lifecycle. A session window groups
  layout shifts with less than 1 second between shifts and a maximum 5-second total duration; the window with the
  maximum cumulative score wins. Each shift is impact fraction × distance fraction. Shifts within 500 ms of qualifying
  discrete input are excluded; scrolling/hover shifts still count. Iframe CLS is not observable via Web APIs but appears
  in field data (for example CrUX).
- Soft navigations are not included in default hard-navigation reports; use `reportSoftNavs` and segment hard/soft
  series (see the soft navigations and SPAs reference). Field mechanics live in the field data and CrUX reference.

## Field-first workflow

1. **Get field data.** Use CrUX/PageSpeed Insights for public origins (Chrome-only, 28-day rolling, p75) and RUM for
   authenticated/app-specific flows. Field data reflects real devices, networks, and interactions.
2. **Find the slow segment.** Break down by route, device class, country, navigation type (hard/soft), and interaction
   target. Do not average away a slow mobile cohort.
3. **Reproduce in the lab.** Use Chrome DevTools Performance, Lighthouse, or throttled profiles to reproduce one field
   problem. Lab explains causes; it does not replace field scores.
4. **Attribute the cost.** Use `web-vitals/attribution`, Event Timing, LCP subparts, `PerformanceObserver`, and
   layout-shift sources to name the exact element/script/interaction.
5. **Change one bottleneck and re-measure.** Compare distributions across enough samples; add a regression signal (RUM
   alert, CI budget, trace assertion).

## RUM and instrumentation

Use web-vitals 6.2.3 for Core Web Vitals computation (`onLCP`, `onINP`, `onCLS`, `onTTFB`, `onFCP`) and
`web-vitals/attribution` for diagnosis. Send raw values, dedupe by `id`, include
`delta`/`navigationType`/`navigationURL`, rely on the library's hidden/bfcache lifecycle instead of synthetic flushes,
check `sendBeacon` return with a keepalive fallback, and sample/cap payloads. The RUM instrumentation reference owns the
complete strict-TS example, attribution field mapping, privacy rules, and cleanup guidance; the soft navigations and
SPAs reference owns SPA route series.

## Budgets and CI

- Set budgets per route type and metric (LCP p75, INP p75, CLS p75, JS/image/font transfer size, third-party requests).
  Base them on current performance and user/business goals, not arbitrary round numbers. Every budget needs an owner,
  route/device assumption, and throttle/run method.
- Enforce lab budgets in CI with Lighthouse CI assertions or trace-based checks, and field budgets in RUM p75 dashboards
  and alerts. Lab catches regressions early; field reflects real users.
- Lighthouse CI reports are sensitive to throttling method (simulated vs observed), CPU slowdown, cold vs warm cache,
  and single-run noise. Use multiple runs and a median/representative aggregation, pin a stable test URL, and record the
  Node/Lighthouse/LHCI version and throttle settings.

```json
{
  "ci": {
    "collect": {
      "url": ["http://localhost:3000/"],
      "numberOfRuns": 5,
      "settings": { "preset": "desktop" }
    },
    "assert": {
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.9 }],
        "largest-contentful-paint": ["error", { "maxNumericValue": 2500 }],
        "total-byte-weight": ["error", { "maxNumericValue": 500000 }]
      }
    }
  }
}
```

- Sample RUM deliberately (for example a stable percentage of page loads) and record the rate; alert on p75 over a
  sufficient window/volume, not one event. Include route, device, and navigation series in alerts.
- A/B and before/after comparisons must account for seasonality, traffic-mix shifts, cohort differences, and the 28-day
  rolling CrUX lag. Precompute sample size/power where practical; do not call a winner from a single lab run or a
  one-day field change.

## Anti-patterns

- Optimizing a Lighthouse score while field metrics regress; measuring only a fast desktop or one lab run.
- Reporting averages/medians instead of p75, blending mobile and desktop, or comparing origin with URL data.
- Using FID as a current responsiveness metric or TBT as a field metric; rounding CLS or sending synthetic flushes.
- Setting budgets without an owner, device/throttle assumption, or stable test page.
- Declaring an A/B win without accounting for seasonality, traffic mix, sampling, or the 28-day CrUX window.

## Validation

- Confirm p75 values for LCP/INP/CLS are segmented by device class and hard/soft navigation before/after a change.
- Verify RUM payloads carry raw values, delta/navigation fields, dedupe IDs, and no PII/secrets; verify beacon fallback.
- Reproduce the target interaction in DevTools and capture attribution/trace evidence.
- Check CI budget runs are stable across repeated runs and fail on intentional regressions; document throttle
  assumptions.
- Re-check metric definitions/thresholds with official web.dev/Chrome/CrUX sources before changing guidance.

## Sources

- [Web Vitals](https://web.dev/articles/vitals), [CLS](https://web.dev/articles/cls), and
  [INP](https://web.dev/articles/inp) (accessed 2026-12-30).
- [Optimize LCP](https://web.dev/articles/optimize-lcp), [TTFB](https://web.dev/articles/ttfb), and
  [FCP](https://web.dev/articles/fcp) (accessed 2026-12-30).
- [Chrome: CrUX methodology](https://developer.chrome.com/docs/crux/methodology) and
  [Lighthouse CI](https://web.dev/articles/lighthouse-ci) (accessed 2026-12-30).
- [Chrome DevTools Performance panel](https://developer.chrome.com/docs/devtools/performance) (accessed 2026-12-30).
- [web-vitals 6.2.3 on npm](https://www.npmjs.com/package/web-vitals) (accessed 2026-12-30).
