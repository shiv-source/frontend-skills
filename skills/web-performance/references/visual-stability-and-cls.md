# Visual Stability and CLS

**Version:** Stable Core Web Vitals — CLS ≤ 0.1 at p75; Layout Instability API; current font/CSS behavior.

## Read this when

- Diagnosing or improving CLS, layout shifts, image/embed sizing, font-swap shifts, or animations that shift layout.
- Understanding field vs lab CLS and bfcache effects.

## What CLS measures

CLS sums unexpected layout shift scores over the page lifecycle. Each shift score is the impact fraction × distance
fraction of elements moved between frames. Shifts within 500 ms of qualifying user input are excluded, but shifts during
scrolling, hover, or other non-qualifying activity still count. Field data (CrUX included) also includes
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
  size-adjust: 96%;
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
- Investigate with DevTools Performance (Layout shifts), `LayoutShift` entries via `PerformanceObserver`, and
  `web-vitals` attribution (`onCLS` with `reportAllChanges`/attribution) to find the source node and recent input.

```ts
interface LayoutShiftEntryLike {
  value: number
  hadRecentInput: boolean
  sources?: readonly { node?: Element | null }[]
}

export function observeLayoutShifts(onShift: (entry: LayoutShiftEntryLike) => void): () => void {
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as unknown as LayoutShiftEntryLike[]) {
      if (!entry.hadRecentInput) onShift(entry)
    }
  })
  observer.observe({ type: 'layout-shift', buffered: true })
  return () => observer.disconnect()
}
```

- Keep pages eligible for bfcache (avoid `Cache-Control: no-store` on document responses unless necessary, avoid unload
  handlers) so back/forward navigation avoids re-fetching and repeated shifts. Check bfcache blocking reasons in
  DevTools Application panel.

## Framework handoffs

Next.js owns `next/image` dimensions/sizing, `next/font` metric adjustments, and streaming placement; React owns
Suspense fallbacks and transitions; Tailwind owns CSS utilities for sizing. Accessibility owns whether motion is
safe/controllable. Name the companion skill when handing off implementation details.

## Anti-patterns

- Fixing CLS by hiding content until after load.
- Adding skeletons/placeholders that shift when replaced by real content.
- Images without dimensions or `aspect-ratio`, especially responsive `srcset` with differing ratios.
- Empty ad/embed containers that collapse until filled.
- Font swaps without fallback metric overrides or preload, causing text reflow.
- Animating width/height/top/left instead of transform/opacity.
- Judging CLS from a lab load-only run when field CLS is worse.
- Blocking bfcache unnecessarily with `no-store` or unload listeners.

## Validation

- Measure CLS in field data (p75) before/after and inspect DevTools Layout shifts for source nodes.
- Test slow network/CPU and post-load interactions (lazy content, font swap, embeds) for zero unexpected shifts.
- Check bfcache eligibility and confirm back/forward restores without shifts or refetch.
- Verify image/video aspect ratios, explicit dimensions, and reserved space for embeds.
- Confirm animations use composited properties and respect reduced motion (accessibility).

## Sources

- [Optimize CLS](https://web.dev/articles/optimize-cls) (accessed 2026-12-30).
- [Web Vitals](https://web.dev/articles/vitals) (accessed 2026-12-30).
- [MDN: LayoutShift](https://developer.mozilla.org/en-US/docs/Web/API/LayoutShift) and
  [font-display](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/font-display) (accessed 2026-12-30).
- [Chrome: Back/forward cache](https://web.dev/articles/bfcache) (accessed 2026-12-30).
