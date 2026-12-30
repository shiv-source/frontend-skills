# Theme and Tokens

**Version:** Tailwind CSS 4.3.5, CSS custom properties, OKLCH/P3 color spaces.

## Read this when

- Defining design tokens with `@theme`, consuming CSS variables, using palettes, or replacing repeated arbitrary values.
- Configuring font features or dark-mode/custom variants.

## `@theme` tokens

`@theme` defines design tokens. Each token becomes a CSS custom property and generates matching utilities where
applicable (colors, fonts, spacing, radii, shadows, breakpoints, and more).

```css
@import 'tailwindcss';

@theme {
  --color-brand-50: oklch(0.97 0.02 250);
  --color-brand-500: oklch(0.62 0.17 250);
  --color-brand-600: oklch(0.55 0.18 250);
  --color-brand-700: oklch(0.5 0.19 250); /* hover/focus contrast on light surfaces */
  --color-surface: oklch(0.99 0.005 250);
  --color-ink: oklch(0.2 0.02 250);
  --font-display: 'Brand', ui-sans-serif, system-ui, sans-serif;
  --radius-card: 0.75rem;
  --breakpoint-xs: 30rem;
}
```

Tokens generate utilities like `bg-brand-500`, `text-ink`, `bg-surface`, `font-display`, `rounded-card`, `xs:...`, and
are available as CSS variables (`var(--color-brand-500)`) in custom CSS and inline styles. `@theme` must be top-level in
the stylesheet (not nested inside selectors or media queries).

### Emission, `inline`, `static`, and `:root`

- By default Tailwind emits **only theme variables used by generated utilities**; unused tokens do not appear as CSS
  variables. Use `@theme static` to emit every declared variable even when no utility references it (common when
  consuming tokens from JavaScript or an external stylesheet).
- `@theme inline` makes generated utilities emit the **substituted token value** instead of referencing the custom
  property (`font-family: var(--font-inter), ...` rather than `font-family: var(--font-display)`). Use it when a token
  references another CSS variable, such as a `next/font` variable; it is not a runtime theming mechanism.
- Use `@theme` for tokens that should create utilities and theme variables. Use `:root` for ordinary custom properties
  that do not need matching utilities.

| Mechanism       | Generates utilities | Always emitted               | Typical use                                        |
| --------------- | ------------------- | ---------------------------- | -------------------------------------------------- |
| `@theme`        | Yes                 | Only when used by utilities  | Design tokens                                      |
| `@theme static` | Yes                 | Always                       | Tokens read by JS or another stylesheet            |
| `@theme inline` | Yes                 | References substituted value | Tokens derived from another variable (`next/font`) |
| `:root`         | No                  | Always                       | Non-token variables consumed only by custom CSS    |

- Tokens should represent the design system, not arbitrary values copied across components.
- Default palette uses modern color spaces (OKLCH/P3 where supported). v4.2 added neutral palettes `mauve`, `olive`,
  `mist`, and `taupe`, each with 50–950 scales (`bg-mauve-950`, `border-mist-200`, `text-taupe-600`).
- Override default theme values by redefining the same token name inside `@theme`; remove defaults with
  `--color-*: initial` only when intentionally replacing the palette (document the decision).
- Use semantic tokens (`--color-surface`, `--color-danger`) for UI roles when themes/contrast vary; keep raw palette
  scales for building those semantics.

### Namespaces, keyframes, and runtime values

Namespaces include `--color-*`, `--font-*`, `--text-*` (paired `--text-lg--line-height`), `--tracking-*`, `--leading-*`,
`--radius-*`, `--shadow-*`/`--inset-shadow-*`/`--drop-shadow-*`, `--blur-*`, `--ease-*`, `--animate-*`,
`--breakpoint-*`, `--container-*`, `--spacing`, `--tab-size-*`, `--zoom-*`, and `--default-*`. Define `@keyframes`
inside `@theme`; remove defaults with `initial` only intentionally.

```css
@theme {
  --spacing: 0.25rem; /* dynamic spacing scale backs p-*, gap-*, w-*, etc. */
  --text-hero: clamp(2rem, 5vw, 4rem);
  --text-hero--line-height: 1.05;
  --shadow-card: 0 12px 30px oklch(0.2 0.02 250 / 0.18);
  --ease-snappy: cubic-bezier(0.2, 0, 0, 1);
  --animate-fade-in: fade-in 200ms var(--ease-snappy);
  @keyframes fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
}
```

Use `--spacing(4)`/`--alpha(var(--color-brand-500) / 50%)` in custom CSS; `--default()` supplies bare-value fallbacks.

## Consuming tokens

```css
.card {
  background: var(--color-surface);
  color: var(--color-ink);
  border-radius: var(--radius-card);
  border: 1px solid color-mix(in oklch, var(--color-ink) 15%, transparent);
}
```

```tsx
// components/price/Price.tsx
export function Price({ cents }: { cents: number }) {
  // tabular-nums keeps currency digits aligned in lists.
  return <span className="tabular-nums text-ink">${(cents / 100).toFixed(2)}</span>
}
```

- `font-features-*` (v4.2) sets `font-feature-settings`; prefer semantic utilities such as `tabular-nums` when one
  exists, and use the arbitrary `font-features-['tnum']` form for features without a dedicated utility.
- Dynamic values work through CSS variables: `bg-(--accent)`/`text-(--accent)` paired with a static custom property on
  the element or theme; do not build class fragments from runtime values.
- Prefer theme tokens or a small `@utility` over repeating arbitrary values (`p-[13px]`, `text-[#0b1220]`) across
  components.

## Dark mode and custom variants

Define a custom variant for class-based dark mode when the project toggles themes via a class; Tailwind's default
`dark:` follows `prefers-color-scheme`.

```css
@import 'tailwindcss';

@custom-variant dark (&:where(.dark, .dark *));
```

Then add `dark` to the root element and use `dark:bg-slate-900` etc. For `[data-theme]`/multi-theme apps use
`@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));` or `:root`/`.dark` token overrides for runtime
theming: define semantic tokens with `@theme inline` when they reference variables (for example `next/font` CSS
variables) and override `--color-surface`/`--color-ink` on theme roots. Set `color-scheme: light dark` or
`color-scheme-*` utilities so native controls match. Verify contrast and token resolution in every theme; accessibility
criteria belong to the `accessibility` skill.

## Theme organization and maintainability

- Keep token definitions in one entry stylesheet (or imported token files) near the app root so utilities and CSS
  variables are generated consistently.
- Name tokens by role/scale (`--color-brand-500`, `--color-danger`, `--spacing-gutter`) and document breakpoints.
- Do not create one-off tokens for every component; prefer shared scales + component-level CSS variables when a value is
  genuinely local.
- Migrate v3 `@config` tokens to `@theme`; do not keep both as permanent sources.

## Anti-patterns

- Repeating arbitrary values instead of semantic theme tokens.
- Defining tokens in random component files so utilities are incomplete or duplicated.
- Assuming Tailwind resolves tokens at runtime; theme values are compiled into static CSS.
- Using `@config`/v3 JS config as the default token source in new projects.
- Overriding the entire default palette (`--color-*: initial`) unintentionally, breaking utilities.
- Styling with `font-features-*` when a semantic utility such as `tabular-nums` already exists.
- Relying on token names that don't exist; Tailwind silently generates no class for unknown tokens.

## Validation

- Build CSS and confirm token utilities (`bg-brand-500`, `font-display`, `rounded-card`) and CSS variables appear in
  output; unknown token classes produce no CSS.
- Inspect computed styles in the browser for light/dark themes and verify token values resolve as expected.
- Search for repeated arbitrary values in templates and replace recurring ones with tokens.
- Verify custom variants (`dark:`, stacked/compound variants) compile and apply to expected selectors.
- Check contrast and theme behavior with the `accessibility` skill for user-facing themes.

## Sources

- [Tailwind CSS theme variables](https://tailwindcss.com/docs/theme) and
  [`@theme` reference](https://tailwindcss.com/docs/theme#theme-variable-namespaces) (accessed 2026-12-30).
- [Tailwind CSS 4.3 release](https://tailwindcss.com/blog/tailwindcss-v4-3) for neutral palettes, `font-features-*`, and
  v4.2 additions (accessed 2026-12-30).
- [Tailwind CSS colors](https://tailwindcss.com/docs/colors),
  [functions and directives](https://tailwindcss.com/docs/functions-and-directives), and
  [custom variants](https://tailwindcss.com/docs/adding-custom-styles#adding-custom-variants) (accessed 2026-12-30).
