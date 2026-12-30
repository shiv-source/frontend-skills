# Browser and Network Tools

**Version:** Current Chrome/Edge/Firefox/Safari DevTools; Performance and Network APIs.

## Read this when

- Inspecting network requests, cache headers, source maps, breakpoints, DOM/accessibility, or performance traces.
- Reproducing issues with throttling, cache state, or third-party requests.

## DevTools panels

- **Console:** read exact errors/warnings and stack traces; use `console.table`/`debugger`/breakpoints rather than
  render hot-path logging. Preserve log across navigations when debugging redirects/auth flows.
- **Network:** inspect request order, waterfall, sizes, status codes, redirects, retries, cache headers, priority,
  initiator, and whether responses came from network, memory cache, disk cache, service worker, or bfcache.
- **Sources:** set breakpoints (including "Pause on exceptions"/"Pause on caught exceptions"), step through async code,
  inspect scope/closures, and map production stacks with source maps.
- **Elements/Accessibility:** inspect DOM state, computed styles, layout, accessibility tree, and ARIA attributes
  (accessibility criteria belong to the accessibility skill).
- **Application:** inspect cookies, storage, service workers, cache storage, bfcache blocking reasons, and background
  services.
- **Performance:** record traces of load/interaction; inspect main-thread tasks, long tasks, layout shifts, style
  recalculation, forced reflows, and interactions.
- **Memory:** compare heap snapshots, find detached DOM nodes, inspect listener/subscription growth.

## Network investigation

Check and record before changing code:

- Cache headers (`Cache-Control`, `ETag`, `Vary`, CDN headers) and whether a response was cached or fetched.
- Duplicate requests, retry loops, redirect chains, failed requests, CORS/preflight failures, and wrong HTTP
  methods/status codes.
- Request priority/initiator and whether critical LCP resources are discoverable early (metrics methodology belongs to
  the web-performance skill).
- Payloads containing secrets/PII in URLs/headers/query strings; redact before sharing.
- Service-worker or CDN caching behaving unexpectedly between environments; use "Disable cache" only while testing
  cache-dependent issues.

```js
// Copy a sanitized request summary from the Network panel via DevTools console.
const entries = performance
  .getEntriesByType('resource')
  .filter((entry) => entry.duration > 500)
  .map((entry) => ({
    name: new URL(entry.name).pathname,
    duration: Math.round(entry.duration),
    transferSize: entry.transferSize,
  }))
console.table(entries)
```

## Performance and rendering traces

- Record a trace around the exact slow interaction/navigation; inspect long tasks, blocking/style/layout, GC pauses, and
  script attribution.
- Use the Performance panel's Interactions track to map user interactions to input delay, processing, and presentation
  (definitions/thresholds belong to the web-performance skill).
- Chrome's Rendering drawer helps visualize paint/layout shifts, but verify with the Performance panel layout-shift
  entries.

```js
// Measure one interaction's timing phases using the Event Timing API.
const observer = new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    if (entry.entryType === 'event') {
      console.debug(entry.name, Math.round(entry.duration), 'ms')
    }
  }
})
observer.observe({ type: 'event', buffered: true })
```

## Breakpoints and source maps

- Prefer conditional breakpoints/logpoints when reproducing timing-sensitive issues.
- In production, confirm source maps exist and are not publicly served if they reveal source; map minified stacks before
  filing issues.
- Use `debugger` statements only temporarily; remove before commit.

## Anti-patterns

- Debugging with `console.log` in render loops that change timing or spam output.
- Believing dev-mode behavior matches production (caching, minification, Strict Mode differences).
- Ignoring Network cache status and drawing wrong conclusions about duplicate fetches.
- Testing only with cache disabled or with browser extensions active.
- Sharing network HAR files/console output without redacting tokens, cookies, or PII.
- Changing code before recording a trace/evidence of the failure.

## Validation

- Capture before/after network waterfall/trace evidence for your diagnosis and fix.
- Confirm cache headers, retries, and source map behavior in the environment matching the failing report.
- Verify breakpoints hit the intended code path and that diagnostic instrumentation is removed.
- Re-test with a clean profile/throttling profile when browser-specific behavior is suspected.

## Sources

- [Chrome DevTools](https://developer.chrome.com/docs/devtools) — Network, Sources, Performance, Memory, Application
  panels (accessed 2026-12-30).
- [MDN: PerformanceObserver](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver) and
  [Event Timing API](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceEventTiming) (accessed 2026-12-30).
- [Chrome DevTools Performance panel](https://developer.chrome.com/docs/devtools/performance) (accessed 2026-12-30).
- [Firefox Developer Tools](https://firefox-source-docs.mozilla.org/devtools-user/) (accessed 2026-12-30).
