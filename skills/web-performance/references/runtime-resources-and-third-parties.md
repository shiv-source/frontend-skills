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
- Use `stale-while-revalidate` for suitable public assets/responses (serve stale briefly while refreshing in the
  background) and set `Vary` deliberately (for example `Accept-Encoding`, `Cookie`, or negotiated format) instead of
  fragmenting caches with `Vary: User-Agent` or per-user cookies. Mark authenticated responses `private, no-store`.

```http
Cache-Control: public, max-age=31536000, immutable
```

```http
Cache-Control: no-cache
ETag: "release-123"
```

## Resource hints and priorities

- `preconnect` early to critical third-party origins (for example font/CDN) only; too many origins waste connections.
  `dns-prefetch` is a lighter fallback. Prefer preconnect over preload when the resource URL is not known yet.
- Preload, `fetchpriority`, `modulepreload`, and Early Hints specifics belong with loading/LCP guidance; keep hints
  minimal, match attributes to the request, and remove unused preloads (they compete for bandwidth and hurt metrics).

```html
<link rel="preconnect" href="https://fonts.example.com" crossorigin />
```

## Third-party scripts

Third parties are a leading cause of INP/CLS/LCP regressions. Audit every script and embed:

- Load only scripts required for the page; defer/async non-critical scripts and load them after paint/interaction
  (`next/script` `afterInteractive`/`lazyOnload` in Next.js; dynamic imports in SPAs).
- Use facade/click-to-load patterns for heavy embeds (video players, maps, chat widgets, social embeds); load the real
  embed on interaction.
- Set explicit dimensions/containers for third-party widgets to avoid CLS; do not let them inject late layout.
- Self-host or proxy critical third-party assets where practical (fonts, analytics) and constrain origin preconnects.
- Apply consent/CMP requirements before loading trackers; load the consent UI without blocking first paint and defer
  tags until consent is granted. Do not load analytics/pixels before consent or hide consent walls behind slow bundles.
- Monitor third-party transfer size and main-thread time per release; use LoAF/web-vitals attribution (`scripts` source
  URLs, `interactionTarget`) to identify which vendor frame/handler causes INP, and remove unused tags/duplicate pixels.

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
- [MDN: Resource hints](https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/rel/preconnect) and
  [HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching) (accessed 2026-12-30).
- [Chrome DevTools: Third parties insight](https://developer.chrome.com/docs/performance/insights/third-parties)
  (accessed 2026-12-30).
