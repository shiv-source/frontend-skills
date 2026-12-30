# Speculation Rules and Prerendering

**Version:** Speculation Rules API and Prerendering (Chrome/Edge 109+; eagerness/header Chrome/Edge 121+; Safari 27.3;
Firefox Technology Preview), web-vitals 6.2.3.

## Read this when

- Adding prefetch/prerender hints, reviewing Speculation Rules configuration, or handling prerendered pages in
  analytics.
- Explaining prerender support, limits, activation, or near-zero LCP / metric attribution.

## Prefetch vs prerender

- **Prefetch** downloads a document/resource ahead of navigation; the browser still parses and renders on navigation.
- **Prerender** loads, parses, and renders a hidden page before navigation; activation can make navigation feel instant
  and yield near-zero LCP. It costs memory/bandwidth and can execute page scripts while hidden—treat speculation as a
  progressive enhancement the browser may decline.
- Do not prerender authenticated, personalized, sensitive, or state-changing pages; avoid side effects in page scripts
  before activation. Cross-origin iframes do not render on prerendered pages until activation by default.
- Use Speculation Rules for navigation prefetching/prerendering instead of `<link rel="prefetch">` (better reserved for
  subresources). Enforce consent/privacy rules before running analytics or personalization during prerender.

## Rules, eagerness, and limits

- Inline rules use `<script type="speculationrules">` JSON with `prerender` and/or `prefetch` arrays. List rules use
  `"urls": [...]`; document rules use `"where"` (`href_matches`, `selector_matches`, `and`/`not`). Rules are ignored in
  subframes; prerendered-page rules apply only after activation. External rules use the `Speculation-Rules` response
  header (`application/speculationrules+json`, CORS as needed).
- Eagerness controls when speculation starts: `immediate` (as soon as rules are observed; caution on document rules),
  `eager` (Chrome 143 changed `eager` to desktop 10 ms hover / mobile 50 ms after anchor enters viewport), `moderate`
  (desktop 200 ms hover or pointerdown; mobile viewport/scroll heuristics), `conservative` (pointer/touch down).
  Defaults: list rules `immediate`, document rules `conservative`.
- Chrome limits (FIFO replacement): `immediate` up to 50 prefetches/10 prerenders; `eager`/`moderate` mobile 6
  prefetches (Chrome 150 raised mobile prefetch limit to 6)/2 prerenders; desktop 2/2; `conservative` 2/2. Speculation
  is blocked by Save-Data, low-battery Energy Saver, memory pressure, the "Preload pages" setting being off, and
  background tabs.
- Browser support: prerender Chrome/Edge 109+, eagerness/header Chrome/Edge 121+, Safari 27.3, Firefox Technology
  Preview. Feature-detect and keep pages fast without speculation; never depend on prerender happening.

```html
<script type="speculationrules">
  {
    "prerender": [
      {
        "where": { "href_matches": "/products/*" },
        "eagerness": "moderate"
      }
    ],
    "prefetch": [
      {
        "urls": ["/about", "/pricing"],
        "eagerness": "conservative"
      }
    ]
  }
</script>
```

## Detection and analytics

- JavaScript: `document.prerendering` is `true` while hidden; `prerenderingchange` fires on `document` at activation.
  `PerformanceNavigationTiming.activationStart` is non-zero after a prerender activation and records the interval from
  prerender start to activation; `PerformanceNavigationTiming.type` does not use `'prerender'`. web-vitals reports
  `navigationType: 'prerender'` for metrics and measures from activation, which can produce 0-second LCP—segment or
  exclude prerendered navigations when comparing page loads.
- Server/CDN: prerender requests send `Sec-Purpose: prefetch;prerender`; speculative prefetches send
  `Sec-Purpose: prefetch`. A non-2xx final response stops prerendering; 204/205 are invalid for prerender but valid for
  prefetch.
- Guard analytics and state initialization until activation (or first visibility) with the helper below; clean up the
  listener with `AbortController` if the component unmounts. Do not fire conversion/analytics events in a hidden
  prerender.

```ts
// lib/prerender.ts
type PrerenderingDocument = Document & { prerendering?: boolean }

export function wasPrerendered(): boolean {
  const entry = performance.getEntriesByType('navigation')[0] as
    (PerformanceNavigationTiming & { activationStart?: number }) | undefined
  return (entry?.activationStart ?? 0) > 0
}

export function whenActivated(onActivate: () => void): () => void {
  const doc = document as PrerenderingDocument
  if (!doc.prerendering) {
    onActivate()
    return () => {}
  }
  const controller = new AbortController()
  const target = doc as unknown as EventTarget
  target.addEventListener(
    'prerenderingchange',
    () => {
      if (!doc.prerendering) {
        controller.abort()
        onActivate()
      }
    },
    { signal: controller.signal },
  )
  return () => controller.abort()
}
```

## Validation

- Validate rules in DevTools Application/Preloading or Lighthouse checks; verify list/document rules target only safe
  public routes and respect eagerness/limits.
- Navigate from a trigger: confirm a prerender hides until activation, fires `prerenderingchange`, sets
  `activationStart`, and does not send analytics before activation.
- Check `Sec-Purpose` handling at the server/CDN; respond correctly and avoid caching personalized prerenders for other
  users.
- Compare LCP/INP/CLS with and without speculation; segment `navigationType: 'prerender'` rather than mixing near-zero
  LCP with normal loads.
- Test browsers without support and confirm normal navigation/performance remains correct.

## Anti-patterns

- Prerendering authenticated, checkout, destructive, or personalized pages; running analytics/conversions before
  activation.
- Using `immediate` on broad document rules; over-speculating and wasting bandwidth/memory; relying on prerender always
  succeeding.
- Treating `PerformanceNavigationTiming.type === 'prerender'` as the detection signal; ignoring `activationStart` and
  metric attribution.
- Comparing prerendered near-zero LCP directly with regular page loads; failing to feature-detect or provide a
  no-support fallback.
- Sending 204/205 for prerender or non-2xx; ignoring `Sec-Purpose` and caching personalized responses.

## Sources

- [Chrome: Prerender pages with the Speculation Rules API](https://developer.chrome.com/docs/web-platform/prerender-pages)
  (accessed 2026-12-30).
- [web-vitals 6.2.3 on npm](https://www.npmjs.com/package/web-vitals) (accessed 2026-12-30).
- [Web Vitals](https://web.dev/articles/vitals) and [Optimize LCP](https://web.dev/articles/optimize-lcp) (accessed
  2026-12-30).
