# Browser and Network Tools

**Version:** Current Chrome/Edge/Firefox/Safari DevTools; Performance and Network APIs.

## Read this when

- Inspecting network requests, cache headers, source maps, breakpoints, DOM/accessibility, or performance traces.
- Reproducing issues with throttling, cache state, or third-party requests.

## DevTools panels

- **Console:** read exact errors/warnings and stack traces; use `console.table`/`debugger`/breakpoints rather than
  render hot-path logging. Preserve log across navigations when debugging redirects/auth flows.
- **Network:** inspect request order, waterfall, sizes, status codes, redirects, retries, cache headers, priority,
  initiator, and whether responses came from network, memory/disk cache, or service worker. For bfcache, use
  **Application → Background services → Back/forward cache** blocking/restore reasons, `pageshow.persisted`, and a
  missing network request on restore.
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
  cache-dependent issues. `next dev` also bypasses caches, and Disable cache/Draft Mode/hard reload suppress Cache
  Components diagnostics, so verify cache behavior in a production build.

```js
// Summarize slow resource requests without leaking signed URLs or PII paths.
const ALLOWED_PATH_PREFIXES = ['/api/products', '/_next/static']
function safePath(url) {
  const { pathname } = new URL(url)
  // Allowlist known routes; hash or redact everything else before sharing.
  return ALLOWED_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ? pathname : '[redacted-path]'
}

const entries = performance
  .getEntriesByType('resource')
  .filter((entry) => entry.duration > 500)
  .map((entry) => ({
    path: safePath(entry.name),
    duration: Math.round(entry.duration),
    // Cross-origin entries report 0 without Timing-Allow-Origin.
    transferSize: entry.transferSize,
    crossOrigin: entry.transferSize === 0,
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
// Measure interaction timing phases; call the returned disposer on teardown.
function observeEventTiming(onEntry) {
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.entryType !== 'event') continue
      const inputDelay = entry.processingStart - entry.startTime
      const processingTime = entry.processingEnd - entry.processingStart
      const presentationDelay = entry.duration - (entry.processingEnd - entry.startTime)
      onEntry({ name: entry.name, duration: entry.duration, inputDelay, processingTime, presentationDelay })
    }
  })
  // 16 ms is the minimum threshold; the default 104 ms hides faster interactions.
  observer.observe({ type: 'event', durationThreshold: 16, buffered: true })
  return () => observer.disconnect()
}

const dispose = observeEventTiming((timing) => console.debug(timing))
// Call dispose() on component unmount/test cleanup.
```

## CPU profiling, breakpoints, streams, and devices

- **CPU profile:** record Performance (Main flame chart, Call tree, Bottom-up, Event log) around the slow interaction;
  inspect long tasks, script attribution, style/layout, GC, and self-time. Use `console.profile('label')`/
  `console.profileEnd('label')` around suspect code temporarily; remove instrumentation after diagnosis.
- **Breakpoints:** Sources event-listener breakpoints (click/keyboard/focus/timer), XHR/fetch breakpoints with URL
  filters/conditions, DOM mutation breakpoints (Elements), and pause-on-exception/caught exceptions. Conditional
  breakpoints/logpoints replace noisy `console.log` in render loops.
- **WebSocket/EventStream:** Network panel Messages/EventStream panes show frames/SSE payloads and connection state;
  check reconnect/close handling and filter sensitive payloads before export.
- **Throttling and devices:** Chrome DevTools throttling presets (Fast/Slow 4G, offline, CPU slowdown) plus custom
  network profiles; test mobile via Android `chrome://inspect` port forwarding, iOS Safari Web Inspector, and remote
  debugging; capture device/browser/network conditions in evidence.

| Symptom                  | Start with                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------- |
| Handler never fires      | Event Listener Breakpoints, Elements listeners, DOM/attribute state                         |
| Slow click/tap/keyboard  | Performance trace + Event Timing/LoAF attribution (web-performance owns metric definitions) |
| Stale data/UI            | Network response/cache, Redux/RTK action log, framework cache indicators                    |
| Memory growth            | Detached elements profile, then heap snapshots/Allocations on timeline (memory reference)   |
| Request failures/retries | Network waterfall/filters, fetch/XHR breakpoints, cache/service worker panel                |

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
