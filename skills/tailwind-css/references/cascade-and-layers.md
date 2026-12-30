# Cascade, Layers, and Preflight

**Version:** Tailwind CSS 4.3.5, CSS cascade layers.

## Read this when

- Understanding Tailwind's layer order, preflight/base styles, subpath imports, specificity, trailing `!`, or
  `@layer base`.
- Integrating Tailwind with CSS Modules, `@apply`, or third-party styles without specificity fights.

## Layer order and subpath imports

Tailwind v4 emits layers in the order `theme, base, components, utilities` (CSS cascade layers; later layers win at
equal specificity). Preflight is in `base`, component classes in `components`, utilities in `utilities`. Import only the
parts you need with subpath imports (for example `@import "tailwindcss/theme.css" layer(theme);`,
`@import "tailwindcss/preflight.css" layer(base);`, `@import "tailwindcss/utilities.css" layer(utilities);`) or import
`tailwindcss` for all parts. Avoid mixing partial imports with full `@import "tailwindcss"` in one build.

- Preflight resets margins, headings, lists, images (`display: block`), form controls, etc. Customize additions in
  `@layer base` with element selectors; do not fight preflight with excessive `!important`.
- Put component abstractions in `@layer components` (or `@utility`) so utilities can still override them. Unlayered CSS
  outranks layered CSS—keep third-party/global overrides in appropriate layers or scope selectors.
- Specificity: utilities are single-class mostly; combine variants carefully. Use the trailing important modifier
  (`flex!`, v4 syntax; v3 `!flex` is migration-only) sparingly for third-party overrides, not as a default.
- `@apply` inlines utilities into CSS; in CSS Modules/Vue/Svelte use `@reference` and prefer `@layer components`/small
  `@utility` over long `@apply` chains. CSS Modules local class names still need explicit selectors/layers.

```css
@import 'tailwindcss';

@layer base {
  body {
    background: var(--color-surface);
    color: var(--color-ink);
  }
  :focus-visible {
    outline: 2px solid var(--color-brand-600);
    outline-offset: 2px;
  }
}

@layer components {
  .card {
    border-radius: var(--radius-card);
  }
}
```

## Preflight customization and overrides

- Prefer theme tokens/custom properties and `@layer base` element rules over global resets.
- For embedded/third-party content use scoped selectors or `@layer components`; avoid unlayered resets that override
  Tailwind utilities.
- Verify forced-colors/high-contrast and RTL behavior after base-layer changes; accessibility criteria belong to
  `accessibility`.

## Anti-patterns

- Unlayered global CSS accidentally overriding layered utilities; mixing full and subpath Tailwind imports.
- Leading `!important` syntax from v3; excessive `!` modifiers; long `@apply` chains in components.
- Editing preflight internals instead of adding base-layer/utility overrides.

## Validation

- Compile and inspect layer order/cascade in browser DevTools; confirm utilities override component/base styles as
  intended and third-party overrides are scoped.
- Test focus-visible, forced colors, RTL, and form controls after base-layer changes.

## Sources

- [Tailwind CSS functions and directives](https://tailwindcss.com/docs/functions-and-directives) (accessed 2026-12-30).
- [Tailwind CSS preflight](https://tailwindcss.com/docs/preflight) and
  [adding custom styles](https://tailwindcss.com/docs/adding-custom-styles) (accessed 2026-12-30).
- [Tailwind CSS upgrade guide](https://tailwindcss.com/docs/upgrade-guide) for trailing `!`/layers (accessed
  2026-12-30).
