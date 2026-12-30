# Measurement and Budgets

**Version:** Core Web Vitals (LCP, INP, CLS), web-vitals library, Chrome DevTools/Lighthouse, WCAG-independent.

## Read this when

- Defining performance goals, reading field or lab data, instrumenting RUM, or adding budgets/regression checks.

## Core Web Vitals

| Metric                          | Good threshold (p75) | Measures                                                                   |
| ------------------------------- | -------------------- | -------------------------------------------------------------------------- |
| LCP (Largest Contentful Paint)  | ≤ 2.5 s              | Loading: when the largest visible content element renders                  |
| INP (Interaction to Next Paint) | ≤ 200 ms             | Responsiveness across clicks, taps, and key presses for the page lifecycle |
| CLS (Cumulative Layout Shift)   | ≤ 0.1                | Unexpected visual movement across the page lifecycle                       |

- Assess all three at the **75th percentile of page visits**, separately for **mobile and desktop**. A page passes only
  when all three meet the target.
- FID is retired; do not use it as a current metric. INP is the stable responsiveness metric.
- TTFB and FCP are diagnostic metrics, not Core Web Vitals. TBT is a lab proxy for responsiveness, not a field Core Web
  Vital. TTFB can be a major cause of poor LCP.
- LCP subparts: TTFB, resource load delay, resource load duration, and element render delay. Measure them to locate the
  bottleneck rather than guessing.
- INP = input delay + processing duration + presentation delay. The slowest interaction matters, not just the average.
- CLS excludes shifts within 500 ms of qualifying user input; scrolling/hover shifts still count. Iframe CLS is not
  observable via Web APIs but appears in field data (for example CrUX).

## Field-first workflow

1. **Get field data.** Use CrUX/PageSpeed Insights for public origins and RUM for authenticated/app-specific flows.
   Field data reflects real devices, networks, and interactions.
2. **Find the slow segment.** Break down by route, device class, country, navigation type, and interaction target. Do
   not average away a slow mobile cohort.
3. **Reproduce in the lab.** Use Chrome DevTools Performance, Lighthouse, or throttled profiles to reproduce a specific
   field problem. Lab explains causes; it does not replace field scores.
4. **Attribute the cost.** Use `web-vitals` attribution, Event Timing, LCP subparts, `PerformanceObserver`, and
   layout-shift sources to name the exact element/script/interaction.
5. **Change one bottleneck and re-measure.** Compare distributions across enough samples; add a regression signal (RUM
   alert, CI budget, trace assertion) where practical.

## RUM instrumentation

Use the `web-vitals` library (`onLCP`, `onINP`, `onCLS`, `onTTFB`, `onFCP`) so metrics are computed against the current
spec, including lifecycle edge cases; `web-vitals/attribution` exposes subparts and target elements for diagnosis. Send
metrics on page hide using `visibilitychange` rather than relying only on `unload`, with `navigator.sendBeacon` or
`fetch(..., { keepalive: true })`. Keep payloads minimal and privacy-safe (no tokens or PII-bearing URLs).

```ts
import { onCLS, onINP, onLCP, onTTFB } from 'web-vitals'

interface VitalsMetric {
  name: string
  value: number
  rating: string
  id: string
}

function report(metric: VitalsMetric): void {
  const body = JSON.stringify({
    name: metric.name,
    value: Math.round(metric.value),
    rating: metric.rating,
    id: metric.id,
    path: location.pathname,
  })
  navigator.sendBeacon('/api/rum', new Blob([body], { type: 'application/json' }))
}

export function observeVitals(): void {
  onLCP(report)
  onINP(report)
  onCLS(report)
  onTTFB(report)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') report({ name: 'flush', value: 0, rating: 'good', id: 'hide' })
  })
}
```

Use `reportAllChanges`/attribution callbacks when diagnosing a specific slow route or interaction; do not ship
high-cardinality IDs or user data to analytics.

## Budgets

- Set budgets per route type and metric (for example LCP p75, INP p75, CLS p75, JS transfer size, image bytes,
  third-party requests). Base them on current performance and user/business goals, not arbitrary round numbers.
- Enforce lab budgets in CI (Lighthouse CI, Lighthouse user flows, or trace-based assertions) and field budgets in RUM
  dashboards/alerts. Lab budgets catch regressions early; field budgets reflect real users.
- Budgets must specify device/network throttle assumptions and stable test pages.
- Track budgets alongside releases; compare against the previous release and attribute regressions to specific
  bundles/assets.

## Anti-patterns

- Optimizing a Lighthouse score while field metrics regress.
- Measuring only a fast desktop or a single lab run.
- Reporting averages instead of p75 distributions, or blending mobile and desktop.
- Using FID as a current responsiveness metric or TBT as a field metric.
- Collecting RUM with tokens, full URLs containing PII, or unbounded payloads.
- Setting budgets without a device/throttle assumption or owner.
- Claiming improvement without before/after data.

## Validation

- Confirm p75 values for LCP/INP/CLS are segmented by device class before/after a change.
- Verify the report sends once per page hide and beacon payloads contain no PII/secrets.
- Reproduce the target interaction in DevTools and capture attribution/trace evidence.
- Check CI budget runs are stable across repeated runs and fail on intentional regressions.
- Re-check metric definitions/thresholds with official web.dev/Chrome sources before changing guidance.

## Sources

- [Web Vitals](https://web.dev/articles/vitals) (accessed 2026-12-30).
- [Interaction to Next Paint](https://web.dev/articles/inp) and [Optimize INP](https://web.dev/articles/optimize-inp)
  (accessed 2026-12-30).
- [Optimize LCP](https://web.dev/articles/optimize-lcp) and [Optimize CLS](https://web.dev/articles/optimize-cls)
  (accessed 2026-12-30).
- [Chrome DevTools Performance panel](https://developer.chrome.com/docs/devtools/performance) (accessed 2026-12-30).
