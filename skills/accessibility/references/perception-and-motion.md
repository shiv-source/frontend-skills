# Perception and Motion

**Version:** WCAG 2.2 AA, WAI-ARIA 1.2, CSS Media Queries.

## Read this when

- Reviewing contrast, color-only information, zoom/reflow, text spacing, reduced motion, animation, or forced colors.

## Contrast and color

- Normal text (< 18pt or < 14pt bold) needs at least 4.5:1 contrast against its background (WCAG 1.4.3).
- Large text (≥ 18pt / 24px regular or ≥ 14pt / 18.66px bold) needs at least 3:1.
- UI component boundaries (input borders, focus indicators, icons conveying state) and graphical objects needed to
  understand content need at least 3:1 against adjacent colors (WCAG 1.4.11).
- Do not convey information by color alone (WCAG 1.4.1): pair color with text, icons, patterns, or
  `aria-invalid`/labels. Error states need text and programmatic state, not just a red border.
- Check contrast in both light and dark themes, including disabled/hover states and overlays/text over images.
- Use CSS system colors (`Canvas`, `CanvasText`, `ButtonText`, `LinkText`, `Highlight`, `GrayText`) where appropriate so
  forced-colors/high-contrast modes remain usable.

```css
:root {
  --text: #111827;
  --surface: #ffffff;
  --accent: #1d4ed8;
}

.card {
  color: var(--text);
  background: var(--surface);
}

.error {
  color: #991b1b;
  border-color: #991b1b;
}
```

## Zoom, reflow, and text spacing

- Support 200% text resize without loss of content or functionality (WCAG 1.4.4). Use relative units (`rem`, `em`, `%`,
  `ch`) for text, line height, and containers; avoid fixed-height text containers.
- Support reflow at a 320 CSS px wide viewport (equivalent to 1280px at 400% zoom) without horizontal scrolling for
  vertical content (WCAG 1.4.10); data tables and maps are common exceptions. Prefer `minmax()`, `flex-wrap`, and
  `overflow-wrap` over fixed widths.
- Do not disable user zoom (`user-scalable=no`, `maximum-scale=1`) or prevent pinch zoom.
- Support WCAG 1.4.12 text spacing overrides: line height at least 1.5× font size, paragraph spacing at least 2×, letter
  spacing 0.12×, word spacing 0.16× without clipping or overlap.

```css
.prose {
  max-width: 65ch;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.layout {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
  gap: 1rem;
}
```

## Motion and animation

- Respect `prefers-reduced-motion: reduce` for non-essential animation, transitions, parallax, and scroll-driven effects
  (WCAG 2.3.3 Animation from Interactions is AAA; reducing motion is still required best practice for AA work). Reduce
  or remove motion, not just duration.
- Avoid flashing content: nothing should flash more than three times per second (WCAG 2.3.1, A).
- Audio that plays automatically for more than 3 seconds requires pause/stop or independent volume control (WCAG 1.4.2,
  A). Moving, blinking, scrolling, or auto-updating content that starts automatically, lasts more than 5 seconds, and
  runs alongside other content needs a pause/stop/hide mechanism (WCAG 2.2.2, A); auto-playing video/audio lasting more
  than 5 seconds also needs pause/stop controls.
- Respect `prefers-contrast` / forced colors; test with Windows High Contrast / `forced-colors: active`.
- Animations must not cause layout shift; prefer `transform`/`opacity`. Motion performance belongs to the
  `web-performance` skill, but accessibility decides whether motion is safe and controllable.

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

## Focus and contrast under themes

- Focus indicators must remain visible in light, dark, and forced-colors modes with at least 3:1 contrast against
  adjacent colors.
- Do not rely on `outline: none` with custom styles that fail contrast or get clipped by overflow containers.
- Test custom scrollbars (Tailwind scrollbar utilities or CSS) without making scrollability depend on visible styling;
  ensure keyboard scrolling still works.

## Anti-patterns

- Color-only error/success/required states.
- Low-contrast placeholder text or disabled controls that users still need to read.
- Fixed pixel heights/widths causing clipped text at 200% zoom or narrow reflow.
- Disabling zoom or pinch-to-zoom via viewport meta.
- Animations/parallax with no reduced-motion fallback.
- Autoplay carousels/videos with no pause control.
- Focus outlines removed globally or hidden under sticky headers.
- Claiming contrast compliance from a single theme; verify light, dark, and forced-colors.

## Validation

- Measure text/UI contrast with browser DevTools or a contrast checker for normal text, large text, focus rings, control
  borders, and color-dependent states in every theme.
- Test 200% text resize, 400% zoom at 1280px, 320px reflow, and apply a text-spacing bookmarklet/override stylesheet.
- Enable `prefers-reduced-motion` in DevTools and confirm animations stop/simplify.
- Test forced-colors mode and high contrast; verify controls, focus, and icons remain distinguishable.
- Check flashing/autoplay content has controls and obeys timing thresholds.

## Sources

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) — criteria 1.4.1, 1.4.3, 1.4.4, 1.4.10, 1.4.11, 1.4.12,
  1.4.2, 2.2.2, 2.3.1, 2.3.3, 1.4.13 (accessed 2026-12-30).
- [MDN: prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) and
  [forced-colors](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors) (accessed 2026-12-30).
- [Web.dev: Color and contrast accessibility](https://web.dev/learn/accessibility/color-contrast) (accessed 2026-12-30).
- [WAI-ARIA 1.2 Recommendation](https://www.w3.org/TR/wai-aria-1.2/) (accessed 2026-12-30).
