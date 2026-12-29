# Accessible Styling with Tailwind

**Version:** Tailwind CSS 4.3.5; WCAG criteria owned by the accessibility skill.

## Read this when

- Expressing focus states, error/validation states, reduced motion, or visually hidden content with Tailwind utilities.
- Checking that Tailwind classes support—not replace—semantic HTML and accessible behavior.

## Scope: syntax, not criteria

This reference covers only Tailwind syntax and variants used to express accessible states. WCAG success criteria,
contrast ratios, keyboard models, focus management, and assistive-technology expectations are owned by the
`accessibility` skill; consult it for requirements and verification. Tailwind utilities do not create semantics, labels,
keyboard behavior, or accessible names.

## Focus and keyboard states

- Style `focus-visible:` for keyboard focus instead of removing outlines globally. Use `outline-*` with
  `outline-offset-*` or `ring-*`; never `outline-none` without an equivalent visible indicator.
- Avoid `focus:`-only styling that also shows on mouse clicks; prefer `focus-visible:` for clarity, and ensure the
  indicator has sufficient contrast against adjacent colors.
- Keep focus styles visible on buttons, links, inputs, and custom controls; test with keyboard navigation.

```html
<a
  class="rounded-card underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
  href="/docs"
>
  Read documentation
</a>

<button
  class="min-h-11 rounded-card bg-brand-600 px-4 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
  type="button"
>
  Save
</button>
```

## State variants tied to real attributes

Use `aria-*:` and `data-*:` variants only when the underlying attribute reflects real state and accessible semantics are
already implemented:

- `aria-invalid:border-red-700 aria-invalid:ring-1` complements a programmatic `aria-invalid="true"` and visible error
  text; styling alone is not validation.
- `aria-expanded:`/`aria-selected:`/`aria-pressed:` variants mirror boolean ARIA states maintained by the component.
- `data-[state=open]:` styles component state stored in data attributes; ensure assistive technology gets the
  corresponding ARIA state, not just CSS.
- Use `aria-[sort=ascending]:` etc. for table/column indicators while keeping sortable headers buttons.

```html
<label class="block text-sm font-medium" for="email">Email</label>
<input
  class="mt-1 w-full rounded-card border border-slate-300 px-3 py-2 aria-invalid:border-red-700 aria-invalid:ring-1 aria-invalid:ring-red-700 focus-visible:outline-2 focus-visible:outline-brand-700"
  id="email"
  name="email"
  type="email"
  aria-invalid="true"
  aria-describedby="email-error"
/>
<p id="email-error" class="mt-1 text-sm text-red-700">Enter a valid email address.</p>
```

Never convey state by color alone: pair color with text, an icon, and programmatic attributes (`aria-invalid`, error
message) as shown.

## Motion, contrast, and forced colors

- Gate animations with `motion-safe:` and disable/simplify with `motion-reduce:` (for example
  `motion-safe:animate-pulse motion-reduce:animate-none`).
- Use theme tokens for color pairs and verify contrast in every theme; do not hard-code low-contrast utility pairs
  without checking.
- For forced-colors/high contrast, prefer system colors (`border-current`, `text-current`, `CanvasText`) or CSS
  `@media (forced-colors: active)` overrides; test that focus indicators and borders remain visible.
- Avoid placeholder-only labels; `placeholder:` text must meet contrast requirements too.

```html
<div class="motion-safe:animate-pulse motion-reduce:animate-none">Loading results...</div>
```

```css
@media (forced-colors: active) {
  :where(a, button, input, select, textarea):focus-visible {
    outline: 3px solid Highlight;
    outline-offset: 2px;
  }
}
```

## Visually hidden content and target sizing

- Use `sr-only` for text only assistive technology needs (for example a link context label); keep it visible when
  sighted users need it too. Do not use `sr-only` to hide focusable controls without correct focus styling.
- Use sizing utilities for target sizes (for example `min-h-11 min-w-11` for 44px touch targets, `size-6` for 24px)
  while following accessibility's target-size criteria and exceptions.
- Use `hidden` (`display: none`) or the `inert` attribute to remove an interactive subtree from focus order and the
  accessibility tree. Do not use `sr-only` to hide controls: it keeps them focusable and exposed to assistive
  technology.

## Anti-patterns

- `outline-none`/`focus:outline-none` with no visible focus replacement.
- Hover-only styles for essential controls or information.
- Red-border-only error states, or `aria-invalid:` applied without programmatic `aria-invalid`.
- Low-contrast placeholder text as the only label.
- Animations that ignore `prefers-reduced-motion`.
- `sr-only` on focusable elements without proper focus handling.
- Assuming Tailwind utilities make a widget accessible; semantics/keyboard/AT behavior must be implemented and tested
  per the accessibility skill.

## Validation

- Keyboard-tab through controls and verify `focus-visible:` indicators are visible in light/dark/high-contrast themes
  and not obscured.
- Inspect state variants against DOM attributes (`aria-invalid`, `aria-expanded`, `data-state`) after interactions.
- Enable reduced motion and forced colors in the browser and verify styles adapt.
- Check contrast of text, placeholders, borders, and focus rings using tokens/theme colors; defer WCAG conformance
  checks to the `accessibility` skill.
- Compile CSS and confirm custom `@media (forced-colors: active)` and variant rules are emitted.

## Sources

- [Tailwind CSS hover, focus, and other states](https://tailwindcss.com/docs/hover-focus-and-other-states) and
  [`sr-only`](https://tailwindcss.com/docs/display#screen-reader-only) (accessed 2026-12-30).
- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) — criteria owned by the accessibility skill (accessed
  2026-12-30).
- [MDN: prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) and
  [forced-colors](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors) (accessed 2026-12-30).
- [Tailwind CSS 4.3 release](https://tailwindcss.com/blog/tailwindcss-v4-3) (accessed 2026-12-30).
