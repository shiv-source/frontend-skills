# RUM Instrumentation

**Version:** web-vitals 6.2.3, Stable Core Web Vitals (LCP, INP, CLS), Navigation Timing.

## Read this when

- Instrumenting real-user monitoring (RUM) for Core Web Vitals, sending metrics to an analytics endpoint, or
  deduping/sampling payloads.
- Choosing between `web-vitals` standard and `web-vitals/attribution`, handling hidden/bfcache/soft-navigation
  lifecycle, or auditing a RUM script.

## Baseline and imports

Use web-vitals **6.2.3** (verify `package.json` in the project) for current Core Web Vitals computation. Upgrade notes:
v5 removed FID (use INP); v6 reports soft navigations when `reportSoftNavs: true` and the attribution build's
`includeProcessedEventEntries` defaults to `false` (opt in only for diagnosis). Import standard metrics from
`web-vitals` and attribution builds from `web-vitals/attribution`; the attribution build adds target/subpart fields but
increases bundle size.

Use `Metric`/metric-specific types rather than widening `rating` to `string` or inventing a custom interface. A `Metric`
includes `name`, `value`, `delta`, `rating` (`'good' | 'needs-improvement' | 'poor'`), `id`, `navigationType`
(`navigate`, `reload`, `back-forward`, `back-forward-cache`, `prerender`, `restore`, `soft-navigation`), `navigationId`,
`navigationURL`, and optional `navigationStartTime`/`navigationInteractionId`. Send raw `value` and `delta` (CLS is a
double; rounding it to an integer destroys values between 0 and 0.25); use milliseconds consistently for timing metrics.

## Send raw metrics safely

- Dedupe by `id`: web-vitals can call the callback multiple times for one page load (including visibility changes and
  `reportAllChanges`), and analytics can group `delta` by `id`. A bfcache restore creates a new metric instance/id.
- Do not invent a synthetic `flush` metric or a second visibility listener; web-vitals reports on hidden itself.
- Use `navigationURL ?? location.href`, not `location.pathname` at send time, because reports can arrive after a route
  changed. Strip query strings and fragments before sending.
- Check `navigator.sendBeacon()`'s boolean return; fall back to `fetch(..., { keepalive: true })`. Keep each beacon body
  under the browser's ~64 KiB queued limit, sample or batch large payloads, and handle failures.
- Clean up any listeners, timers, or observers you add with `AbortController`/disconnect; web-vitals owns its internal
  lifecycle.

```ts
// lib/rum.ts
import type { Metric } from 'web-vitals'
import { onCLS, onFCP, onINP, onLCP, onTTFB } from 'web-vitals'

interface RumPayload {
  name: Metric['name']
  value: number
  delta: number
  rating: Metric['rating']
  id: string
  navigationType: Metric['navigationType']
  navigationURL: string
  path: string
}

const seen = new Set<string>()
const SAMPLE_RATE = 0.25
const MAX_BEACON_BYTES = 64 * 1024
const sampled = Math.random() < SAMPLE_RATE

function send(body: string): void {
  if (body.length > MAX_BEACON_BYTES) return
  const blob = new Blob([body], { type: 'application/json' })
  if (navigator.sendBeacon('/api/rum', blob)) return
  void fetch('/api/rum', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {})
}

export function reportMetric(metric: Metric): void {
  if (!sampled || seen.has(metric.id)) return
  seen.add(metric.id)
  const url = new URL(metric.navigationURL ?? location.href)
  const payload: RumPayload = {
    name: metric.name,
    value: metric.value,
    delta: metric.delta,
    rating: metric.rating,
    id: metric.id,
    navigationType: metric.navigationType,
    navigationURL: `${url.origin}${url.pathname}`,
    path: url.pathname,
  }
  send(JSON.stringify(payload))
}

export function observeVitals(): void {
  const opts = { reportSoftNavs: true } as const
  onLCP(reportMetric, opts)
  onINP(reportMetric, opts)
  onCLS(reportMetric, opts)
  onTTFB(reportMetric, opts)
  onFCP(reportMetric, opts)
}
```

Keep sampling stable per page (or hash `metric.id`) and record the sample rate; never send user IDs, tokens, or
PII-bearing query strings. Metric `id` is needed for dedupe, unlike user identifiers/selectors, which are
high-cardinality and privacy-sensitive. For soft-navigation series, keep hard and soft navigations separate; see the
soft navigations and SPAs reference.

## Attribution for diagnosis

Attribution maps a metric to the element/phase to fix. Use the attribution build in diagnostic tooling or sampled field
collection; it is larger than the standard build.

- **LCP:** `target`, `url`, `timeToFirstByte`, `resourceLoadDelay`, `resourceLoadDuration`, `elementRenderDelay`,
  `navigationEntry`, `lcpResourceEntry`.
- **INP:** `interactionTarget`, `interactionType`, `inputDelay`, `processingDuration`, `presentationDelay`,
  `longAnimationFrameEntries`, `longestScript`, `totalStyleAndLayoutDuration`, `totalScriptDuration`, and
  `processedEventEntries` only when `includeProcessedEventEntries: true`.
- **CLS:** `largestShiftTarget`, `largestShiftTime`, `largestShiftValue`, `largestShiftSource`, `loadState`.
- **TTFB:** `waitingDuration`, `cacheDuration`, `dnsDuration`, `connectionDuration`, `requestDuration`,
  `navigationEntry` (including `serverTiming`).

```ts
// lib/vitalsAttribution.ts
import { onCLS, onINP, onLCP, onTTFB } from 'web-vitals/attribution'

export function logAttribution(): void {
  const log = (name: string, fields: Record<string, unknown>): void => {
    console.debug('[vitals]', name, fields)
  }

  onLCP((metric) => log('LCP', { value: metric.value, ...metric.attribution }))
  onINP(
    (metric) => {
      log('INP', {
        value: metric.value,
        inputDelay: metric.attribution.inputDelay,
        processingDuration: metric.attribution.processingDuration,
        presentationDelay: metric.attribution.presentationDelay,
        interactionTarget: metric.attribution.interactionTarget,
        longestScript: metric.attribution.longestScript?.entry,
      })
    },
    { reportAllChanges: true, includeProcessedEventEntries: false },
  )
  onCLS((metric) => log('CLS', { value: metric.value, ...metric.attribution }))
  onTTFB((metric) => log('TTFB', { value: metric.value, ...metric.attribution }))
}
```

The `onINP` signature is `onINP(onReport, opts)` (not `onINP(metric, opts)`); the callback receives the metric with an
`attribution` object. Use `reportAllChanges: true` only while diagnosing, not for production volume.

## Anti-patterns

- Sending rounded CLS values or a synthetic `flush`/`hide` record; manually re-reporting on `visibilitychange` without
  dedupe.
- Custom interfaces that widen `rating` or omit `delta`, `navigationType`, `navigationURL`, or `id`.
- Ignoring `sendBeacon()`'s return value; payloads over 64 KiB; unbounded batches or sampling without recording rate.
- Sending full URLs with query tokens/PII, user IDs, or DOM selectors as high-cardinality analytics dimensions.
- Leaving custom listeners/timers attached after unmount; calling the attribution build everywhere without need.

## Validation

- Verify `package.json` uses web-vitals 6.2.3 (or record the version) and imports resolve for the chosen build.
- Send test metrics: confirm raw CLS survives, `id` dedupes repeated callbacks, and navigation fields match the route.
- Force `sendBeacon` to fail and verify keepalive fallback; inspect payload size and privacy.
- Compare RUM p75 with CrUX where available and document segment, sampling, and coverage differences.
- Check attribution output names the element/subpart and that cleanup leaves no listeners after unmount.

## Sources

- [web-vitals 6.2.3 on npm](https://www.npmjs.com/package/web-vitals) (accessed 2026-12-30).
- [Web Vitals](https://web.dev/articles/vitals) and [Optimize INP](https://web.dev/articles/optimize-inp) (accessed
  2026-12-30).
- [MDN: Navigator.sendBeacon](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/sendBeacon) and
  [Fetch keepalive](https://developer.mozilla.org/en-US/docs/Web/API/Request/keepalive) (accessed 2026-12-30).
- [Chrome: Soft navigations](https://developer.chrome.com/docs/web-platform/soft-navigations) (accessed 2026-12-30).
