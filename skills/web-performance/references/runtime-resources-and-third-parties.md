# Runtime Resources and Third Parties

**Version:** Stable Core Web Vitals; current browser caching, compression, resource hints, and third-party guidance.

## Read this when

- Reviewing caching/compression, resource hints, third-party scripts, bundle/resource budgets, or cleanup of unused
  work.

## Caching and delivery

- Serve static assets with long-lived cache headers plus content hashes in filenames
  (`Cache-Control: public, max-age=31536000, immutable`). HTML should revalidate (`no-cache` or short max-age with
  ETag/Last-Modified) so deployments pick up new asset URLs.
- Use a CDN/edge cache for public content with appropriate cache keys; avoid query params/cookies that fragment caching
  unless needed.
- Compress text responses with Brotli or gzip; serve modern image formats (AVIF/WebP) at correct dimensions.
- Avoid render-blocking third-party CSS/fonts; inline only tiny critical CSS and keep the rest cacheable.
- Use HTTP/2 or HTTP/3 multiplexing; reduce the number of critical origins to limit connection setup.

```http
Cache-Control: public, max-age=31536000, immutable
```

```http
Cache-Control: no-cache
ETag: "release-123"
```

## Resource hints and priorities

- `preconnect` early to critical third-party origins (for example font/CDN) only; too many origins waste connections.
  `dns-prefetch` is a lighter fallback.
- `preload` only resources discovered late that are needed for LCP/first paint; preloading unused resources competes for
  bandwidth and hurts metrics. Match `as`/`crossorigin`/`type` attributes to the actual request.
- Use `fetchpriority="high"` for the single LCP image and `low` for non-critical images; browser defaults handle most
  requests.
- Prefer `<link rel="preconnect">` over `preload` when the resource URL is not known yet.

```html
<link rel="preconnect" href="https://fonts.example.com" crossorigin />
<link rel="preload" href="/fonts/inter-variable.woff2" as="font" type="font/woff2" crossorigin />
```

## Third-party scripts

Third parties are a leading cause of INP/CLS/LCP regressions. Audit every script and embed:

- Load only scripts required for the page; defer/async non-critical scripts and load them after paint/interaction
  (`next/script` `afterInteractive`/`lazyOnload` in Next.js; dynamic imports in SPAs).
- Use facade/click-to-load patterns for heavy embeds (video players, maps, chat widgets, social embeds); load the real
  embed on interaction.
- Set explicit dimensions/containers for third-party widgets to avoid CLS; do not let them inject late layout.
- Self-host or proxy critical third-party assets where practical (fonts, analytics) and constrain origin preconnects.
- Apply consent/privacy requirements before loading trackers; do not block first paint with consent bundles that can be
  deferred.
- Monitor third-party transfer size and main-thread time per release; remove unused tags/duplicate pixels.

```html
<iframe
  src="/embed-placeholder.html"
  title="Product video"
  width="640"
  height="360"
  loading="lazy"
  data-video-src="https://video.example.com/embed/123"
></iframe>
```

## Resource and runtime budgets

- Track per-route JS/CSS/image/font transfer sizes and request counts; set budgets and review regressions with bundle
  analysis.
- Remove dead code/split bundles; prefer code-splitting on routes/interactions rather than loading everything at
  startup.
- Avoid importing large libraries for small utilities; measure impact on transfer and main-thread time.
- Clean up timers, listeners, observers, and subscriptions that keep work running after navigation; leaked work
  increases memory use and input delay.
- Evaluate `content-visibility: auto` and virtualization for long lists, verifying accessibility and visual stability.

## Anti-patterns

- Blanket lazy loading (delays LCP) or blanket preloading (competes for bandwidth/CPU).
- Long-lived caching on HTML or unhashed assets without invalidation.
- Preconnecting to many origins or preloading resources not needed above the fold.
- Loading chat/video/analytics embeds eagerly without facades or deferral.
- Third-party widgets injected without reserved dimensions.
- Ignoring third-party bytes/main-thread cost in performance reviews.
- Keeping listeners/timers/observers alive after components unmount.

## Validation

- Inspect network waterfall for cache hits/misses, compression, redirects, duplicate requests, and request priorities on
  load and interaction.
- Verify cache headers on HTML vs hashed assets across deployments.
- Measure third-party main-thread/transfer cost in DevTools Performance/Network and with RUM attribution; compare
  before/after when adding or deferring a script.
- Check preload/preconnect usage: no unused preloads, correct attributes, minimal origins.
- Confirm facade embeds load on interaction and cause no CLS when loaded.

## Sources

- [Web Vitals](https://web.dev/articles/vitals) and [Optimize LCP](https://web.dev/articles/optimize-lcp) (accessed
  2026-12-30).
- [MDN: HTMLImageElement fetchPriority](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/fetchPriority)
  (accessed 2026-12-30).
- [MDN: Resource hints](https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/rel/preconnect) and
  [HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching) (accessed 2026-12-30).
- [Chrome DevTools: Third parties insight](https://developer.chrome.com/docs/performance/insights/third-parties)
  (accessed 2026-12-30).
