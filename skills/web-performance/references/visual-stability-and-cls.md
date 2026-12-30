# Visual Stability and CLS

**Version:** Stable Core Web Vitals — CLS ≤ 0.1 at p75; Layout Instability API (Chromium); current font/CSS behavior.

## Read this when

- Diagnosing or improving CLS, layout shifts, image/embed sizing, font-swap shifts, or animations that shift layout.
- Understanding field vs lab CLS and bfcache effects.

## What CLS measures

CLS is the **largest session window** of unexpected layout shifts over the page lifecycle, not the sum of all shifts. A
session window groups layout shifts with less than 1 second between consecutive shifts and a maximum 5-second total
window duration; the window with the maximum cumulative score wins. Each shift score is the impact fraction × distance
fraction of elements moved between frames. Shifts within 500 ms of qualifying discrete user input are excluded; shifts
during scrolling, hover, or other non-qualifying activity still count. Field data (CrUX included) also includes
third-party/iframe shifts that Web APIs cannot observe.

Common causes: images/videos without dimensions, ads/embeds injected after load, late-loading fonts, dynamic
banners/cookie notices, client-only rendering that replaces SSR markup, and CSS animations affecting layout properties.

## Reserve layout space

- Give images and videos explicit `width` and `height` attributes or `aspect-ratio` CSS. Responsive images in a `srcset`
  must share the same aspect ratio.
- Use modern `aspect-ratio` instead of padding hacks; set explicit width and height or reserve space inside a
  sized/aspect-ratio container.
- Reserve space for ads, embeds, iframes, and injected UI with `min-height` or `aspect-ratio`; do not collapse the
  placeholder when empty.
- Place late-loading content lower in the viewport when possible; load it on interaction/viewport where it does not
  disrupt reading.

```html
<figure>
  <img
    src="/chart.webp"
    width="1200"
    height="630"
    alt="Quarterly revenue chart"
    loading="lazy"
    style="max-width: 100%; height: auto"
  />
  <figcaption>Quarterly revenue</figcaption>
</figure>

<div class="ad-slot" style="min-height: 250px"></div>
```

## Fonts and CSS

- Use `font-display: optional` or `swap` with matched fallback metrics (`size-adjust`, `ascent-override`,
  `descent-override`, `line-gap-override`) to limit font-swap reflow.
- Apply `size-adjust`/metric overrides to a **separate local fallback face** (for example `'Brand Fallback'` wrapping a
  `local()` font), not to the primary web-font face—putting it on `'Brand'` shrinks the real font. Then stack
  `font-family: 'Brand', 'Brand Fallback', sans-serif`. Measure/adjust overrides with a font-metrics tool instead of
  copying illustrative percentages blindly; `next/font` automates fallback metric adjustment in Next.js.
- Preload critical fonts to shorten the swap window; avoid loading many weights/subsets.
- Use `CSS.supports`/fallback stacks that keep line heights consistent between fallback and web font.
- Animate with `transform` and `opacity` instead of `top`, `left`, `width`, `height`, or layout-affecting properties.
  Composited transforms do not count toward CLS.
- Do not hide content until after load and reveal it in a way that shifts layout; render placeholders/skeletons with the
  final dimensions.

```css
@font-face {
  font-family: 'Brand';
  src: url('/fonts/brand.woff2') format('woff2');
  font-display: optional;
}

/* Illustrative overrides; measure them for your actual fallback and web font. */
@font-face {
  font-family: 'Brand Fallback';
  src: local('Arial');
  size-adjust: 96%;
  ascent-override: 90%;
  descent-override: 22%;
  line-gap-override: 0%;
}

body {
  font-family: 'Brand', 'Brand Fallback', sans-serif;
}

.reveal {
  transition:
    transform 200ms ease,
    opacity 200ms ease;
}
```

## Measurement

- Field CLS captures the full lifecycle. Lab tools like Lighthouse often see only load-time shifts; a larger field CLS
  points to post-load shifts (user interactions, scrolling, lazy content).
- Prefer `web-vitals/attribution` (`onCLS` with `reportAllChanges: true` and attribution fields `largestShiftTarget`,
  `largestShiftTime`, `largestShiftValue`, `largestShiftSource`) to identify the source node, time, and input context;
  use DevTools Performance Layout shifts as a visual follow-up.
- A raw `LayoutShift` `PerformanceObserver` is a **Chromium-only diagnostic**: the `LayoutShift` API is experimental /
  limited availability (Chrome 77+; not supported in Firefox or Safari), and unrecognized entry types are silently
  ignored. Feature-detect before observing; collect `value`, `hadRecentInput`, `lastInputTime`, and `sources` rects;
  never treat a missing observer as proof of no shifts. RUM/CrUX can still show field CLS from unsupported browsers or
  iframes that this observer cannot see.

```ts
// lib/observeLayoutShifts.ts
interface LayoutShiftSourceLike {
  node?: Node | null
  previousRect?: DOMRectReadOnly
  currentRect?: DOMRectReadOnly
}

interface LayoutShiftEntryLike {
  value: number
  hadRecentInput: boolean
  lastInputTime?: number
  sources?: readonly LayoutShiftSourceLike[]
}

export function observeLayoutShifts(onShift: (entry: LayoutShiftEntryLike) => void): () => void {
  if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) return () => {}
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as unknown as LayoutShiftEntryLike[]) {
      if (!entry.hadRecentInput) onShift(entry)
    }
  })
  observer.observe({ type: 'layout-shift', buffered: true })
  return () => observer.disconnect()
}
```

- Keep pages eligible for bfcache: avoid `unload` handlers, unnecessary `Cache-Control: no-store` on documents (may
  block eligibility; behavior is evolving), open WebSockets/locks, and `beforeunload`; inspect DevTools Application →
  Back/forward cache blocking reasons and Lighthouse's bfcache audit.
- Handle `pageshow` with `event.persisted` to refresh stale UI/analytics after restore, with listener cleanup.
  web-vitals emits a fresh metric instance/id after a bfcache restore (`navigationType: 'back-forward-cache'`); dedupe
  by id and do not count the restore as a duplicate or as a hard navigation.

```ts
// lib/observeBfcache.ts
export function onBfcacheRestore(onRestore: () => void): () => void {
  const handler = (event: PageTransitionEvent): void => {
    if (event.persisted) onRestore()
  }
  window.addEventListener('pageshow', handler)
  return () => window.removeEventListener('pageshow', handler)
}
```

## Framework handoffs

Next.js owns `next/image` dimensions/sizing, `next/font` metric adjustments, and streaming placement; React owns
Suspense fallbacks and transitions; Tailwind owns CSS utilities for sizing. Accessibility owns whether motion is
safe/controllable. Name the companion skill when handing off implementation details.

## Anti-patterns

- Describing CLS as a sum of every shift (the superseded pre-2021 definition); ignoring session windows.
- Fixing CLS by hiding content until after load; skeletons/placeholders that shift when replaced.
- Images without dimensions or `aspect-ratio`, especially responsive `srcset` with differing ratios; empty ad/embed
  containers that collapse.
- Applying `size-adjust` to the primary web-font face; font swaps without fallback metric overrides or preload.
- Animating width/height/top/left instead of transform/opacity; judging CLS from a load-only lab run.
- Using raw `LayoutShift` without feature detection or outside Chromium; treating observer silence as zero field CLS.
- Blocking bfcache unnecessarily with `no-store` or unload listeners.

## Validation

- Measure CLS in field data (p75) before/after and inspect DevTools Layout shifts for source nodes.
- Test slow network/CPU and post-load interactions (lazy content, font swap, embeds) for zero unexpected shifts.
- Check bfcache eligibility and confirm back/forward restores without shifts or refetch.
- Verify image/video aspect ratios, explicit dimensions, and reserved space for embeds.
- Confirm font fallback overrides are on a fallback face and verify composited animations/reduced motion.

## Sources

- [Optimize CLS](https://web.dev/articles/optimize-cls) and [Web Vitals](https://web.dev/articles/vitals) (accessed
  2026-12-30).
- [MDN: LayoutShift](https://developer.mozilla.org/en-US/docs/Web/API/LayoutShift),
  [size-adjust](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/size-adjust), and
  [font-display](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/font-display) (accessed 2026-12-30).
- [Chrome: Back/forward cache](https://web.dev/articles/bfcache) (accessed 2026-12-30).
- [web-vitals 6.2.3 on npm](https://www.npmjs.com/package/web-vitals) (accessed 2026-12-30).
