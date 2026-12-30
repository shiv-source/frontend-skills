# Perception and Motion

**Version:** WCAG 2.2 AA, WAI-ARIA 1.2, CSS Media Queries.

## Read this when

- Reviewing contrast, color-only information, zoom/reflow, text spacing, reduced motion, animation, hover/focus content,
  or forced colors.

## Contrast and color

- Normal text (< 18pt or < 14pt bold) needs at least 4.5:1 contrast against its background (WCAG 1.4.3); large text (≥
  18pt / 24px regular or ≥ 14pt / 18.66px bold) needs at least 3:1.
- Visual information required to identify UI components and states—and meaningful parts of graphics—needs at least 3:1
  against adjacent colors (WCAG 1.4.11 Non-text Contrast, AA). A boundary needs contrast only when no other visual cue
  (label, icon, placement, shape) identifies the control or state; focus indicators and state markers always need 3:1.
  Exceptions: inactive/disabled components, UA-default appearance not modified by the author, and essential
  presentation. Low contrast on disabled content users must read is best practice, not a 1.4.11 failure.
- Do not convey information by color alone (WCAG 1.4.1): pair color with text, icons, patterns, or
  `aria-invalid`/labels. Error states need text and programmatic state, not just a red border.
- Check contrast in light and dark themes, including focus rings, hover/disabled states, and text over images. Set
  `color-scheme: light dark` so controls, scrollbars, and system colors match; pair tokens and verify ratios.
- Use system colors (`Canvas`, `CanvasText`, `Highlight`, `GrayText`) for forced-colors/high-contrast support and add a
  `@media (forced-colors: active)` fallback for custom colors such as focus rings.

```css
:root {
  color-scheme: light dark;
  --text: light-dark(#111827, #f8fafc);
  --surface: light-dark(#ffffff, #0f172a);
  --accent: light-dark(#1d4ed8, #93c5fd);
  --error: light-dark(#991b1b, #fca5a5);
}

.card {
  color: var(--text);
  background: var(--surface);
}

.error {
  color: var(--error);
  background: var(--surface);
  border-color: currentColor;
}
```

Verified on `--surface`: light text 17.74:1, accent 6.70:1, error 8.31:1; dark text 17.06:1, accent 9.90:1, error
9.41:1. Pair `.error` with `--surface`, never `--text`; define focus-ring tokens with a verified ratio and forced-colors
fallback (keyboard and focus reference).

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

- Default to static presentation and opt into motion with `@media (prefers-reduced-motion: no-preference)`. For existing
  motion, scope `prefers-reduced-motion: reduce` to motion properties and keep color transitions. Never use a global
  `animation-duration: 0.01ms !important`/`transition-duration: 0.01ms !important` reset: it leaves delays and
  scroll-driven timelines active and kills color transitions. (WCAG 2.3.3 is AAA; reducing motion is still best practice
  for AA.)
- Stop or simplify CSS animation, scroll-driven timelines (`animation-timeline`), Web Animations (`element.animate()`),
  and JS motion (`requestAnimationFrame`, parallax, auto-scroll, carousels). Guard script motion with
  `matchMedia('(prefers-reduced-motion: reduce)')`, listen for preference changes, and retain non-motion color/opacity
  feedback. The preference does not replace a WCAG 2.2.2 pause/stop/hide control; deliver both.
- Avoid flashing content: nothing may flash more than three times in any one second period or exceed the general and red
  flash thresholds (WCAG 2.3.1 Three Flashes or Below Threshold, A).
- WCAG 1.4.2 Audio Control (A): audio that plays automatically for more than 3 seconds needs pause/stop or independent
  volume control. No essential exception; user-triggered playback and two-way voice are not automatic.
- WCAG 2.2.2 Pause, Stop, Hide (A): moving, blinking, or scrolling content that starts automatically, lasts more than 5
  seconds, and appears in parallel with other content needs pause/stop/hide. Auto-updating content that starts
  automatically and appears in parallel with other content needs pause/stop/hide or frequency control at any duration,
  even under 5 seconds. Exception: movement/update is essential to the activity. Moving auto-playing video falls under
  2.2.2; audio uses 1.4.2's 3-second rule.
- Motion must not cause layout shift; prefer `transform`/`opacity`. Performance belongs to `web-performance`;
  accessibility decides whether motion is safe and controllable.

```css
@media (prefers-reduced-motion: no-preference) {
  .card {
    transition: transform 200ms ease;
  }
  .card:hover {
    transform: translateY(-2px);
  }
  .hero {
    animation: float 6s ease-in-out infinite;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero {
    animation: none;
  }
  .card {
    transition-property: color, background-color, border-color, opacity;
  }
  html {
    scroll-behavior: auto;
  }
}
```

```js
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
if (!reduceMotion.matches) {
  document.querySelector('.hero')?.animate([{ transform: 'translateY(8px)' }, { transform: 'none' }], 300)
}
```

## Content on hover or focus

- Content revealed by hover or focus (tooltips, popovers, hovercards) must be dismissible without moving pointer or
  focus, hoverable, and persistent until dismissed or invalid, unless controlled by the user agent (WCAG 1.4.13, AA).
  Hover must not move focus (3.2.1); tooltip/popover details are in the ARIA and widgets reference.

## Anti-patterns

- Fixed sizes causing clipped text at 200% zoom or narrow reflow; zoom disabled via viewport meta.
- Color-only error/success/required states; low-contrast placeholder or disabled text users need to read (best practice;
  1.4.11 exempts disabled).
- Global `0.01ms !important` motion reset, or motion/parallax/JS effects with no reduced-motion fallback.
- Autoplay carousels/video/audio without required 2.2.2 or 1.4.2 controls.
- Tooltips/hovercards that vanish when hovered, cannot be dismissed with Escape, or move focus on hover.
- Claiming contrast compliance from one theme instead of light, dark, and forced-colors.

## Validation

- Measure text/UI contrast for normal/large text, focus rings, control borders, and state colors in every theme,
  including `light-dark()` tokens.
- Test 200% text resize, 400% zoom at 1280px, 320px reflow, and text-spacing overrides.
- Enable `prefers-reduced-motion` and confirm CSS, scroll-driven, WAAPI, and JS motion stop or simplify while color
  transitions remain; test forced-colors/high contrast and verify controls, focus, and icons remain distinguishable.
- Verify flashing/autoplay controls and timing thresholds (2.2.2 moving/auto-updating, 1.4.2 audio) plus essential
  exceptions.
- Verify hover/focus content is Escape-dismissible without moving pointer/focus, hoverable, persistent, and never moves
  focus on hover.

## Sources

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) — criteria 1.4.1, 1.4.2, 1.4.3, 1.4.4, 1.4.10, 1.4.11,
  1.4.12, 1.4.13, 2.2.2, 2.3.1, 2.3.3, 3.2.1 (accessed 2026-12-30).
- [WCAG 2.2 Understanding: Audio Control](https://www.w3.org/WAI/WCAG22/Understanding/audio-control.html),
  [Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html),
  [Three Flashes or Below Threshold](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html),
  [Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), and
  [Content on Hover or Focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) (accessed
  2026-12-30).
- [MDN: prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion),
  [color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme), and
  [forced-colors](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors) (accessed 2026-12-30).
