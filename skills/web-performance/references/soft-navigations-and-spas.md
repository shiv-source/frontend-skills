# Soft Navigations and SPAs

**Version:** web-vitals 6.2.3, Stable Core Web Vitals (LCP, INP, CLS), Soft Navigation API (Chrome/Edge 151+).

## Read this when

- Measuring Core Web Vitals in a single-page app or client-side route transition.
- Deciding whether to enable `reportSoftNavs`, segmenting hard vs soft navigations, or explaining CrUX/SPA
  discrepancies.

## Hard vs soft navigations

By default web-vitals 6.2.3 reports only the hard (document) navigation. A soft navigation is a client-side route change
that updates the URL and renders new content without a full document load. Opt in with `reportSoftNavs: true` on
`onCLS`, `onINP`, and `onLCP` to report soft navigations separately:

- **Hard series:** keep the default callbacks (no `reportSoftNavs`) for initial page loads and full reloads.
- **Soft series:** register separate callbacks with `{ reportSoftNavs: true }`. The initial URL's metrics are finalized
  when the first soft navigation occurs, locking in CLS/INP; subsequent soft navigations reset measurement.
- Soft-navigation semantics: TTFB is reported as `0` (not the time of the next network request); FCP/LCP are the first
  and largest contentful paint after the soft navigation (unchanged elements that were not repainted do not count); INP
  resets to interactions after the navigation; CLS resets for each soft navigation.
- Use `metric.navigationURL` (fallback `location.pathname` only when absent) rather than the current URL at callback
  time, because reports may arrive after a later route change. Send `navigationType`, `navigationId`,
  `navigationStartTime`, and `navigationInteractionId` when present.
- Segment hard and soft series separately in dashboards and p75 calculations; mixing them hides SPA route problems or
  makes them look like hard navigations.

```ts
// lib/softNavigationRum.ts
import type { Metric } from 'web-vitals'
import { onCLS, onINP, onLCP } from 'web-vitals'

type Report = (metric: Metric, series: 'hard' | 'soft') => void

export function observeHardAndSoftNavigations(report: Report): void {
  const hard = (metric: Metric): void => report(metric, 'hard')
  const soft = (metric: Metric): void => report(metric, 'soft')

  onCLS(hard)
  onINP(hard)
  onLCP(hard)

  const softOpts = { reportSoftNavs: true } as const
  onCLS(soft, softOpts)
  onINP(soft, softOpts)
  onLCP(soft, softOpts)
}
```

## Support, limits, and attribution

- Soft navigation measurement relies on the browser Soft Navigation API and heuristics (URL change plus rendered
  content); it is available in Chromium (Chrome/Edge 151+) and does not change reporting in browsers without support.
  Passing `reportSoftNavs` on other browsers simply leaves the traditional series unchanged.
- Heuristics can produce false positives (URL changes that are not meaningful navigations) or false negatives
  (meaningful SPA transitions that do not meet the browser criteria). Validate against your router's route events.
- Private/experimental CrUX treatment: CrUX attributes SPA route changes to the initial page view while soft-navigation
  field metrics are experimental (graduation planned around May 2027); do not expect URL-level CrUX to represent SPA
  routes yet. Use route-level RUM for SPA routes and document the coverage gap.
- Cross-browser RUM cannot use Soft Navigation API entries in Safari/Firefox; use framework-neutral route timing marks
  or explicit route instrumentation as a separate, clearly named diagnostic, not as a substitute for Core Web Vitals.
- Soft-navigation metrics can look better than hard loads (TTFB 0, reused DOM/resources); compare route quality with
  both series and watch CLS/INP after the transition. Prerendered navigations use `navigationType: 'prerender'`; see the
  speculation rules and prerendering reference.
- Keep the same privacy/beacon rules as RUM: strip query strings/tokens, dedupe by `id`, check `sendBeacon` return, cap
  payloads, and clean up custom listeners/observers.

## Validation

- Confirm hard-navigation metrics still arrive and soft-navigation metrics carry `navigationType: 'soft-navigation'`
  with the expected `navigationURL`.
- Exercise client navigation between routes: verify LCP/CLS/INP reset, the initial URL finalizes at first soft nav, and
  delayed callbacks attribute to the route that produced them (not the current route).
- Test in a browser without Soft Navigation API support and confirm behavior is unchanged and dashboards label SPA
  coverage limitations.
- Compare SPA route RUM against CrUX/PSI and document that CrUX may attribute SPA route changes to the initial page
  view.
- Verify analytics payloads contain no PII/tokens and that sampling/beacon fallback still works for soft series.

## Anti-patterns

- Reporting only hard navigations for a SPA and concluding route performance is healthy.
- Sending one mixed series; using `location.pathname` at send time for delayed/soft reports.
- Treating `reportSoftNavs` as cross-browser or assuming URL-level CrUX reflects individual SPA routes.
- Comparing soft-navigation LCP (TTFB 0, reused DOM) directly with hard-navigation LCP without labeling the series.
- Counting soft navigations as hard page loads or ignoring CLS/INP reset at the transition.

## Sources

- [web-vitals 6.2.3 on npm](https://www.npmjs.com/package/web-vitals) (accessed 2026-12-30).
- [Chrome: Soft navigations](https://developer.chrome.com/docs/web-platform/soft-navigations) (accessed 2026-12-30).
- [Web Vitals](https://web.dev/articles/vitals) (accessed 2026-12-30).
- [Chrome: CrUX methodology](https://developer.chrome.com/docs/crux/methodology) (accessed 2026-12-30).
