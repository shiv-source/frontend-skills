# Loading and LCP

**Version:** Stable Core Web Vitals — LCP ≤ 2.5 s at p75; current browser resource priority and performance APIs.

## Read this when

- Diagnosing or improving LCP, TTFB, resource discovery, image/font/CSS/JS loading, or streaming delivery.
- Reviewing preload/fetchpriority/lazy-loading decisions.

## LCP subparts

Split LCP into four parts before optimizing:

1. **TTFB** — time to first byte (server response, CDN, redirects, cache).
2. **Resource load delay** — time between TTFB and when the LCP resource request starts.
3. **Resource load duration** — time to download the LCP resource.
4. **Element render delay** — time from resource loaded to LCP element rendered (blocking JS/CSS, main-thread work).

Use DevTools Performance, field attribution, or WebPageTest to see which subpart dominates on the slow segment. Fix the
dominant subpart instead of applying every optimization. Targets for a good LCP are roughly 40% TTFB, <10% resource load
delay, ~40% resource load duration, and <10% element render delay; thresholds are LCP good ≤ 2.5 s, needs improvement >
2.5 s–≤ 4.0 s, poor > 4.0 s at p75.

## Discovery and priority

- Make the LCP resource discoverable in the initial HTML: keep image `src`/`srcset` in markup (avoid CSS background
  images for LCP), and preload only what is not discoverable (for example some fonts or late CSS images).
- Never lazy-load the likely LCP image (`loading="lazy"` or client-side gating) and do not hide it behind JavaScript
  hydration. LCP finalizes after the first user input/scroll and ignores elements that are hidden, clipped,
  `opacity: 0`, or CSS background images; confirm the candidate in DevTools rather than assuming a background hero
  counts.
- Set `fetchpriority="high"` on the single likely LCP image, not on every image. Use `fetchpriority="low"` for initially
  invisible or below-the-fold assets.
- Use `preconnect` for critical third-party origins only; avoid excess origins and preconnect for everything. See the
  resource-hint and Early Hints section below for preload/modulepreload details.
- Avoid redirects/chains before the LCP resource; keep critical resources same-origin where practical.

```html
<picture>
  <source srcset="/hero-800.avif 800w, /hero-1600.avif 1600w" sizes="100vw" type="image/avif" />
  <img src="/hero-1600.webp" width="1600" height="900" alt="Product dashboard" fetchpriority="high" decoding="async" />
</picture>
```

## Resource hints, modulepreload, and Early Hints

- Preload only late-discovered LCP/first-paint resources and match `as`/`type`/`crossorigin` attributes to the request.
  Do not preload resources already discovered in HTML or mark many assets high priority; excess preloads compete for
  bandwidth.
- Responsive LCP image preload belongs in HTML so `imagesrcset`/`imagesizes` can select a variant; HTTP `Link` headers
  cannot express `imagesrcset`. Combine with `fetchpriority="high"` on the single likely LCP image, not every image.
- Use `<link rel="modulepreload">` for critical ES modules needed early (including static imports of the entry module);
  avoid preloading every chunk or lazy route.
- **HTTP 103 Early Hints** lets the server send `Link` preconnect/preload hints before the final HTML response on
  HTTP/2+ (Chrome/Edge 103+, Firefox 120/123, Safari 17 preconnect only and no preload support). Keep hints few and
  verified; browsers may ignore them, and the final response must still deliver the resources (100 Continue is not
  applicable). Early Hints cannot carry `imagesrcset`/`imagesizes`; use HTML image preload for responsive images.

```html
<link rel="preload" href="/fonts/inter-variable.woff2" as="font" type="font/woff2" crossorigin />
<link
  rel="preload"
  as="image"
  href="/hero-1600.webp"
  imagesrcset="/hero-800.webp 800w, /hero-1600.webp 1600w"
  imagesizes="100vw"
  fetchpriority="high"
/>
<link rel="modulepreload" href="/assets/app.js" />
```

```http
HTTP/1.1 103 Early Hints
Link: </assets/app.css>; rel=preload; as=style
Link: <https://cdn.example.com>; rel=preconnect; crossorigin
```

## TTFB and delivery

- Reduce TTFB with CDN/edge proximity, fewer redirects, cacheable URLs, and appropriate caching; avoid unique query
  parameters that defeat caching.
- Serve HTML with compression and streaming where it improves first content and LCP.
- Prefer SSR/static HTML for above-the-fold content instead of client-only rendering that waits for JS.
- Stream HTML where it improves first content and LCP; keep critical above-the-fold content in the initial shell and
  stream slower sections later.

## Images, fonts, CSS, JS

- Optimize images: correct dimensions, modern formats (AVIF/WebP), compression, responsive `srcset`/`sizes`, and an
  image CDN. Only the displayed size should be downloaded.
- Fonts: preload critical fonts (not every weight), reduce font payload/subset, and use a `font-display` value other
  than `auto`/`block` (`swap` or `optional`) so text stays visible. Match fallback metrics to reduce shift.
- CSS: remove unused CSS, defer non-critical CSS, and keep critical inline CSS small (large inline blobs lose caching);
  render-blocking stylesheets and synchronous head scripts delay FCP/LCP, so load third-party scripts asynchronously or
  after interaction and avoid chained CSS `@import`s.
- JavaScript: defer non-critical JS, reduce bundle startup work, and avoid long tasks that delay element render even
  after the resource arrives; audit synchronous `<script>` tags in `<head>`.

## Framework handoffs

- React owns `lazy`, Suspense, `useDeferredValue`, transitions, and resource preloading APIs; Next.js owns streaming,
  Cache Components, `next/image`, `next/font`, `next/script`, and `prefetch`; Tailwind owns CSS generation and source
  scanning. Accessibility owns motion safety/contrast; debugging owns isolating a regression. Name the companion skill
  when handing implementation controls off.

## Anti-patterns

- Lazy-loading the LCP image or hiding it behind a client-side gate.
- Marking many assets `fetchpriority="high"` or preloading everything.
- Using CSS background images or JS-injected content for above-the-fold LCP elements.
- Blocking CSS/font fetches in `<head>` for non-critical assets.
- `font-display: auto/block` on long-loading web fonts.
- Server-side rendering then hydrating a completely different LCP element.
- Optimizing a lab score while field LCP stays poor for mobile users.

## Validation

- Measure LCP subparts in DevTools/field data before and after; confirm the dominant subpart improved.
- Inspect network waterfall for redirects, request priority, resource discovery, and duplicate/preloaded assets.
- Check rendered HTML has LCP `loading`/`fetchpriority`/dimensions and responsive sources correct.
- Test on throttled mobile CPU/network and verify field p75 on the target cohort.
- Confirm images/fonts do not regress CLS (see visual-stability reference).

## Sources

- [Optimize LCP](https://web.dev/articles/optimize-lcp) (accessed 2026-12-30).
- [Web Vitals](https://web.dev/articles/vitals) (accessed 2026-12-30).
- [MDN: img element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img) and
  [fetchPriority](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/fetchPriority) (accessed
  2026-12-30).
- [Chrome: Early Hints](https://developer.chrome.com/blog/early-hints) (accessed 2026-12-30).
- [MDN: rel=preload](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel/preload) and
  [modulepreload](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel/modulepreload) (accessed
  2026-12-30).
