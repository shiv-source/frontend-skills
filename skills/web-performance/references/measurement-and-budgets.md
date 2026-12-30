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

- Assess CWV at **p75 of page visits**, separate **mobile and desktop**; a page passes only when all three are good. FID
  is retired; use INP; TBT is a lab proxy.
- LCP subparts: TTFB ~40%, load delay <10%, load duration ~40%, render delay <10%; fix the dominant subpart. INP = input
  delay + processing + presentation; inspect longest interactions (one outlier per 50 ignored), not averages.
- **CLS is the largest session window**, not the sum of every shift: shifts grouped <1s apart, max 5s window, max
  cumulative score wins; each score is impact × distance. Shifts within 500ms of qualifying discrete input are excluded;
  scrolling/hover shifts count. Iframe CLS is not observable via Web APIs but appears in CrUX.
- Soft navigations are excluded from default hard-nav reports; use `reportSoftNavs` and segment hard/soft series. See
  the soft-navigation and CrUX references.

## Navigation and Resource Timing

Use `PerformanceNavigationTiming` for redirect/connect/TTFB breakdown and `PerformanceResourceTiming` (plus
`serverTiming`/`nextHopProtocol` where exposed) to attribute LCP-resource and third-party cost. Guard feature support,
disconnect observers on teardown, and remember cross-origin sizes are zero unless `Timing-Allow-Origin` permits them.

```ts
// lib/observeTiming.ts
export function readNavigationTiming(): { redirectMs: number; connectMs: number; ttfbMs: number } | null {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  return entry
    ? {
        redirectMs: Math.max(0, entry.redirectEnd - entry.redirectStart),
        connectMs: Math.max(0, entry.connectEnd - entry.connectStart),
        ttfbMs: Math.max(0, entry.responseStart - entry.requestStart),
      }
    : null
}

export function observeSlowResources(onSlow: (entry: PerformanceResourceTiming) => void): () => void {
  if (!PerformanceObserver.supportedEntryTypes.includes('resource')) return () => {}
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      // Attribute slow resource loads; cross-origin transferSize is 0 without Timing-Allow-Origin.
      if (entry.entryType === 'resource' && entry.duration > 500) onSlow(entry as PerformanceResourceTiming)
    }
  })
  observer.observe({ type: 'resource', buffered: true })
  return () => observer.disconnect()
}
```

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

- Set budgets per route/metric (LCP/INP/CLS p75, JS/image/font transfer, third-party requests) from baseline + goals,
  with an owner, device assumption, and throttle/run method.
- Enforce lab budgets with Lighthouse CI assertions/trace checks and field budgets with RUM p75 dashboards/alerts.
- Lighthouse CI is sensitive to simulated vs observed throttling, CPU slowdown, cold/warm cache, and single-run noise:
  use multiple runs/median, pin a stable URL, and record Node/Lighthouse/LHCI versions + throttle settings.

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
- A/B/before-after comparisons must account for seasonality, traffic mix, cohorts, and the 28-day CrUX lag; precompute
  sample size/power where practical and never call a winner from one lab run or a one-day field change.

## Anti-patterns

- Optimizing a lab score while field regresses; single-run/desktop-only measurement; averages/medians instead of p75;
  blending mobile/desktop or origin/URL; FID/TBT as field metrics; rounding CLS or synthetic flushes.
- Budgets without owner/throttle/test page; calling an A/B win without seasonality, traffic-mix, sampling, or CrUX lag.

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
