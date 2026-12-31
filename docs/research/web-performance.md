---
title: Web Performance Research
description: Research evidence for Core Web Vitals, field and lab diagnosis, and optimization levers.
status: research
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - research
  - performance
target: stable Core Web Vitals and user-centric web performance.
owner_of: performance measurement, field and lab diagnosis, budgets, loading strategy, main-thread responsiveness, visual stability, and browser-level resource delivery.
related:
  - docs/research/index.md
  - docs/research/version-matrix.md
---

# Web Performance Research

This skill is framework-neutral. React, Next.js, and Tailwind own their
framework-specific controls; this skill owns what to measure and how to prove
that a change helped.

## Core Web Vitals

| Metric | Good threshold | What it measures |
| --- | --- | --- |
| **LCP** (Largest Contentful Paint) | ≤ **2.5 s** | Loading: when the largest visible content element renders. |
| **INP** (Interaction to Next Paint) | ≤ **200 ms** | Responsiveness across clicks, taps, and key presses for the page lifecycle. |
| **CLS** (Cumulative Layout Shift) | ≤ **0.1** | Unexpected visual movement, measured as the largest session window. |

All three are assessed at the **75th percentile of page loads**, separately for
mobile and desktop. A page passes when all three targets are met.

- FID was retired; INP is the stable responsiveness metric.
- TTFB and FCP are diagnostic metrics, not Core Web Vitals. TBT is a
  lab-measurable proxy for INP, not a field Core Web Vital.
- LCP can be split into TTFB, resource load delay, resource load duration, and
  element render delay. Use these subparts to locate the bottleneck rather than
  optimizing blindly.
- INP equals input delay + processing duration + presentation delay. The
  longest event handler in an interaction and the delay before the next paint
  both matter.
- CLS is the **largest session window** of unexpected layout shifts (not a sum
  over the whole lifecycle): shifts are grouped when less than 1 second apart,
  with a maximum 5-second window duration; the window with the maximum
  cumulative score wins. Each shift is impact fraction × distance fraction.
  Shifts within 500 ms of qualifying discrete user input are excluded, but
  shifts during scrolling or pointer hover remain unexpected. Iframe CLS is
  not measurable through Web APIs yet is included in field data such as CrUX.
- Full threshold bands: LCP good ≤ 2.5 s / needs improvement > 2.5 s–≤ 4.0 s /
  poor > 4.0 s; INP good ≤ 200 ms / needs improvement > 200 ms–≤ 500 ms / poor
  > 500 ms; CLS good ≤ 0.1 / needs improvement > 0.1–≤ 0.25 / poor > 0.25.
  Diagnostic TTFB: ≤ 800 ms / > 800 ms–≤ 1.8 s / > 1.8 s; FCP: ≤ 1.8 s /
  > 1.8 s–≤ 3.0 s / > 3.0 s. LCP subpart targets are roughly 40% TTFB, <10%
  resource load delay, ~40% resource load duration, and <10% element render
  delay.
- web-vitals 6.2.3 is the baseline: v5 removed FID (use INP); v6 adds opt-in
  soft-navigation reporting (`reportSoftNavs`) and makes attribution
  `includeProcessedEventEntries` default to false. Send raw values (never round
  CLS), dedupe by `id`, and include delta/navigation fields.
- CrUX is Chrome-only (desktop Chrome on Windows/macOS/ChromeOS/Linux and
  Android Chrome; no iOS/Safari/Firefox/WebView), uses a 28-day rolling window,
  reports p75 separately by form factor, and aggregates origins/URLs with
  sufficient traffic (PSI falls back to origin). SPA route changes are attributed
  to the initial page view; soft-navigation field metrics are experimental.

## Measurement workflow

1. **Start with field data.** Use CrUX/PageSpeed Insights for public origins and
   RUM for application-specific flows. Field data reflects real devices,
   networks, and interactions.
2. **Find the slow segment.** Break down by route, device class, country,
   navigation type, and interaction target. Do not average away a slow mobile
   cohort.
3. **Reproduce in the lab.** Use Chrome DevTools Performance, Lighthouse, or
   WebPageTest-style throttling to reproduce a specific field problem. Lab data
   explains causes; it does not replace field scores.
4. **Attribute the cost.** Use `web-vitals` attribution builds, the Event
   Timing API, PerformanceObserver, LCP subparts, and layout-shift sources.
5. **Change one bottleneck and re-measure.** Compare distributions, not a single
   run. Add a field regression signal or CI performance budget where practical.

Current JavaScript measurement APIs include Event Timing for INP, Largest
Contentful Paint, Navigation Timing, and Resource Timing. For reporting on
page hide, use `visibilitychange` rather than relying only on unload.

## Loading and LCP

- Make the LCP resource discoverable from the initial HTML. Keep image `src` and
  `srcset` in markup; preload CSS background images or fonts needed for the LCP
  element.
- Never lazy-load the likely LCP image. Use `fetchpriority="high"` on one
  likely LCP image, not on every image. Initially invisible assets can use
  `fetchpriority="low"`.
- Optimize images with correct dimensions, modern formats (AVIF/WebP),
  compression, and an image CDN. Prefer same-origin critical resources to avoid
  extra connection setup.
- Reduce TTFB with fewer redirects, CDN/edge proximity, and cacheable URLs.
  Avoid unique query parameters that defeat caching.
- Preload critical web fonts, reduce font payload, and use a `font-display`
  value other than `auto` or `block` so text stays visible.
- Remove unused CSS and defer noncritical CSS/JS. Small inline critical CSS is
  acceptable; large inline blobs lose caching benefits.
- Server rendering or prerendering delivers content without waiting for client
  JavaScript. Stream HTML where it improves first content and LCP.
- Long tasks delay element render even when the resource has arrived.

## Interactivity and INP

- Keep event callbacks minimal. Do render-critical work immediately and defer
  nonessential work (analytics, validation previews, persistence) until after
  the next paint.
- Break up long work into smaller tasks and yield between them. Do not rely on
  one giant handler or synchronous processing of large lists.
- Avoid layout thrashing: do not write styles and then synchronously read layout
  in the same task.
- Minimize DOM size. Large DOMs make every update and style recalculation more
  expensive.
- Use `content-visibility` for off-screen, expensive sections where it fits.
- Client-rendered HTML blocks until parsing and rendering complete; streamed
  server HTML can be parsed incrementally.
- Reduce third-party JavaScript and main-thread startup work. A third-party
  script that executes before hydration extends input delay.
- A single slow interaction matters. Optimize long handlers and expensive
  renders, not just average input delay.

**Authoring follow-up:** verify current support and guidance for
`scheduler.yield`, Long Animation Frames (LoAF), and attribution APIs before
writing API examples. The verified pages above describe yielding and long tasks
but do not document those specific APIs.

## Visual stability and CLS

- Give images and videos explicit `width` and `height` attributes or reserve
  space with CSS `aspect-ratio`. Responsive images in a `srcset` must share an
  aspect ratio.
- Reserve space for ads, embeds, iframes, and injected UI with `min-height` or
  `aspect-ratio`; do not collapse the placeholder when empty.
- Place late-loading content lower in the viewport and use placeholders or
  skeletons that do not themselves shift.
- Use `font-display: optional`, compatible fallback metrics, metric overrides
  such as `size-adjust`, and font preloading to limit font-swap reflow.
- Animate with `transform` and `opacity` instead of `top`, `left`, width,
  height, or other layout-affecting properties where possible. Composited
  transforms do not count toward CLS.
- Keep pages eligible for bfcache (`pageshow.persisted`, no `unload`/unnecessary `no-store`, DevTools Application
  blocking reasons) so back/forward navigation avoids re-fetching; web-vitals emits a new metric id after restore
  and repeated shifts.
- Investigate shifts with DevTools Performance layout-shift entries, the
  Layout shifts track, PerformanceObserver, and `web-vitals` attribution.
- Lab tools (Lighthouse) may only see load-time shifts; field CLS captures the
  full page lifecycle. A larger field CLS points to post-load shifts.

## Framework boundaries

| Concern | Owner |
| --- | --- |
| Metrics, thresholds, field/lab measurement, budgets, resource priority, caching strategy, third-party impact | Web performance |
| Component rendering, transitions, Suspense, deferred values, compiler, render cost | React |
| Cache Components, route streaming, prefetching, Server Components, framework bundling and image/font components | Next.js |
| CSS generation, source scanning, utility output size | Tailwind CSS |
| Reproducing and isolating a specific bug or regression | Debugging |

Performance guidance can name framework controls, but framework-specific API
rules belong in their own skills. For example, React owns how to use
`startTransition`; performance owns how to measure whether it improved INP.

## Anti-patterns to call out

- Optimizing a Lighthouse score while field metrics regress.
- Lazy-loading the LCP image or hiding it behind a client-side gate.
- Marking many assets `fetchpriority="high"` or preloading everything.
- Measuring only a fast desktop laptop or a single lab run.
- Splitting work into microtasks without yielding to the browser.
- Blaming JavaScript for every INP issue without checking presentation delay
  and layout costs.
- Fixing CLS by hiding content until after load.
- Adding a skeleton that shifts when swapped for real content.
- Loading third-party scripts before the page can paint or accept input.
- Treating INP as an average rather than inspecting the slowest interactions.
- Claiming a change improved performance without before/after data.

## Sources

- [Web Vitals](https://web.dev/articles/vitals) (accessed 2026-12-30).
- [Interaction to Next Paint](https://web.dev/articles/inp) and
  [Optimize INP](https://web.dev/articles/optimize-inp) (accessed 2026-12-30).
- [Optimize LCP](https://web.dev/articles/optimize-lcp), [Optimize CLS](https://web.dev/articles/optimize-cls),
  [TTFB](https://web.dev/articles/ttfb), and [FCP](https://web.dev/articles/fcp) (accessed 2026-12-30).
- [web-vitals 6.2.3 on npm](https://www.npmjs.com/package/web-vitals) (accessed 2026-12-30).
- [Chrome: CrUX methodology](https://developer.chrome.com/docs/crux/methodology),
  [Soft navigations](https://developer.chrome.com/docs/web-platform/soft-navigations), and
  [Prerender pages with the Speculation Rules API](https://developer.chrome.com/docs/web-platform/prerender-pages)
  (accessed 2026-12-30).
- [Chrome: Early Hints](https://developer.chrome.com/blog/early-hints) and
  [Lighthouse CI](https://web.dev/articles/lighthouse-ci) (accessed 2026-12-30).
