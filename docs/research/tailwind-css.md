---
title: Tailwind CSS 4.3 Research
description: Research evidence for Tailwind CSS 4.3 setup, CSS-first configuration, tokens, variants, and source scanning.
status: research
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - research
  - tailwind
target: Tailwind CSS 4.3.x with matching first-party packages.
owner_of: "Tailwind's build integration, CSS-first configuration, design tokens, utility and variant usage, responsive/container behavior, class composition, and Tailwind-specific performance and accessibility mechanics."
related:
  - docs/research/index.md
  - docs/research/version-matrix.md
---

# Tailwind CSS 4.3 Research

## Version and browser baseline

- Current stable: **Tailwind CSS 4.3.5**; v4.3 released 2026-05-08.
- Install all `@tailwindcss/*` packages at the same version as `tailwindcss`.
- Tailwind v4 targets Safari 16.4+, Chrome 111+, and Firefox 128+.
- Tailwind is build-time and zero-runtime: it scans source files and emits
  static CSS. Generated CSS is the shipped artifact.
- Tailwind CSS v3 configuration patterns are migration material, not the default
  for current projects.

## Setup model

### CSS entry point

```css
@import "tailwindcss";
```

Do not use the v3 `@tailwind base; @tailwind components; @tailwind utilities;`
directives in new v4 projects.

### Build integrations

- **Vite:** install `tailwindcss` and `@tailwindcss/vite`; add the plugin to
  Vite. This is the recommended seamless path for Vite-based frameworks.
- **Next.js 16.5 (App Router, Turbopack default):** install `tailwindcss` and
  `@tailwindcss/turbopack`, then register the loader for `*.css` under
  `turbopack.rules` in `next.config.ts`. `create-next-app` generates this
  Turbopack setup by default. Import Tailwind from the global stylesheet. No
  `tailwind.config.js` step is required.
- **Next.js with webpack/Rspack:** install `tailwindcss`, `@tailwindcss/postcss`,
  and `postcss`; configure `@tailwindcss/postcss` in `postcss.config.mjs` and
  do not add the Turbopack rule. Tailwind's own Next.js guide still shows the
  PostCSS path, while the Next.js 16.5 CSS docs (updated 2026-12-15) document
  the Turbopack loader for the default bundler. Choose based on the project's
  actual bundler; never configure both for the same build.
- **PostCSS:** use `@tailwindcss/postcss`; Autoprefixer is not part of the
  documented v4 install.
- **CLI / webpack / Turbopack:** matching first-party packages exist.
  `@tailwindcss/webpack`, `@tailwindcss/turbopack` (4.3.5), and
  `@tailwindcss/postcss` are separate integrations. Use the one matching the
  project's bundler rather than layering redundant plugins.

### CSS-first configuration

- `@theme` defines design tokens. Theme tokens become CSS variables and
  generate matching utilities (for example, a custom color, font, radius, or
  breakpoint).
- `@source` declares additional source paths, excludes paths with
  `@source not`, or emits known classes with `@source inline(...)`.
- `@utility` defines custom functional or static utilities. `--value()`,
  `--modifier()`, and the 4.3 `--default()` function let one utility accept
  optional values and modifiers.
- `@custom-variant` defines a custom variant. `@variant` applies existing
  variants inside custom CSS; 4.3 supports stacked (`@variant hover:focus`) and
  comma-separated compound variants (`@variant hover, focus`).
- `@config` can load a legacy JavaScript config during migration. It is not the
  default configuration mechanism for new projects.

## Current v4 feature set

### Theme and design tokens

- Default palette uses modern color spaces (OKLCH/P3 where supported).
- v4.2 added neutral palettes: `mauve`, `olive`, `mist`, and `taupe`, each from
  50–950.
- Tokens in `@theme` should represent the design system, not arbitrary values
  repeated across components.
- CSS variables from theme tokens can be consumed by custom CSS and inline
  styles.

### Responsive, container, and state variants

- Built-in responsive breakpoints and container query variants.
- `@container` creates an inline-size container; `@container-size` (4.3) creates
  a size container when block-size units such as `cqb`/`cqh` are required.
- Named containers use `@container/{name}` and `@container-size/{name}`.
- Standard variants include state (`hover`, `focus`, `focus-visible`), group and
  peer relationships, `aria-*`, `data-*`, `supports-*`, motion/media
  preferences where provided, and arbitrary variants.
- Prefer component-level container queries for reusable components; reserve
  viewport breakpoints for page-level layout.
- Logical property utilities (4.2) cover block/inline margins, padding, borders,
  sizing, and positioning for internationalized layouts.
- `start-*` and `end-*` are deprecated in favor of `inset-s-*` and `inset-e-*`.

### Newer utilities

- **4.3 scrollbar utilities:** `scrollbar-auto`, `scrollbar-thin`,
  `scrollbar-none`, `scrollbar-thumb-*`, `scrollbar-track-*`, and
  `scrollbar-gutter-*`. These style CSS scrollbar properties; verify browser
  support and do not make scrollability depend on visible scrollbar styling.
- **4.3 zoom utilities:** `zoom-*`.
- **4.3 tab-size utilities:** `tab-*`.
- **4.2 `font-features-*`** for font feature settings; prefer semantic
  utilities such as `tabular-nums` when one exists.
- Arbitrary values and CSS-variable syntax are supported, but recurring values
  should become theme tokens or utilities.

### Dynamic values and custom utilities

- v4 supports dynamic utility values and modifiers, and custom functional
  utilities can expose typed-looking value APIs through `--value()`.
- Prefer a small `@utility` API for repeated custom patterns instead of
  scattering arbitrary-value classes.
- `--default()` supports optional values in custom utilities; document the
  generated forms.

## Source detection and build performance

- Tailwind detects source files automatically, but monorepos and package
  boundaries may require explicit `@source` declarations.
- Class names must be statically discoverable. Avoid constructing them with
  template strings (`bg-${color}-500`); map props to complete class strings or
  emit known classes with a narrowly scoped `@source inline(...)`.
- Use `@source inline(...)` sparingly. A large blanket safelist defeats the
  build-time scanner and grows CSS.
- Exclude legacy/generated trees with `@source not` when they contain irrelevant
  strings that inflate output.
- Prefer the native bundler integration for the build tool in use; Tailwind's
  4.3 documentation reports faster builds with direct integrations than with a
  PostCSS detour. In Next.js 16.5, use the Turbopack loader with the default
  bundler and the PostCSS plugin only for webpack/Rspack builds.
- Keep an eye on generated CSS size and route-level CSS splitting in production
  builds; this connects to the web-performance skill but Tailwind owns the
  configuration mechanics.

## Accessibility relationship

Tailwind can express state and media variants (for example, focus-visible
styling, reduced-motion guards, and ARIA/data-driven state), but utilities do
not create semantics or keyboard behavior. Component accessibility,
focus management, contrast, and target size belong to the accessibility skill;
Tailwind guidance should show how to express those decisions without duplicating
the criteria.

## Scope boundaries

- **Tailwind owns:** CSS-first configuration, theme tokens, utilities, variants,
  responsive/container behavior, source scanning, and class composition.
- **React / Next.js own:** component boundaries, rendering, and framework build
  integration beyond Tailwind's documented setup.
- **Accessibility owns:** WCAG conformance, semantics, keyboard, focus, and
  assistive-technology behavior.
- **Web performance owns:** measurement and budgets; Tailwind owns the CSS
  generation mechanics that affect them.
- **Debugging owns:** troubleshooting scans, builds, and runtime style issues.

## Anti-patterns to call out

- Using `tailwind.config.js` plus a `content` array as the default in a new v4
  project.
- Using v3 `@tailwind` directives instead of `@import "tailwindcss"`.
- Building class names dynamically from fragments.
- Using `@source inline(...)` as a global safe list for every possible class.
- Repeating arbitrary values instead of defining semantic theme tokens.
- Long `@apply` chains that recreate component CSS and lose utility
  maintainability; prefer component composition or focused `@utility`
  definitions.
- Marking everything responsive with viewport breakpoints when a component
  should respond to its container.
- Removing focus outlines or conveying error state only through color.
- Copying deprecated `start-*`/`end-*` positioning into new code when logical
  inset utilities are intended.
- Assuming Tailwind runs at runtime or can resolve server-only class names.

## Sources

- [Tailwind CSS installation](https://tailwindcss.com/docs/installation)
  (accessed 2026-12-30).
- [Tailwind CSS + Next.js guide](https://tailwindcss.com/docs/installation/framework-guides/nextjs)
  (accessed 2026-12-30).
- [Next.js CSS documentation](https://nextjs.org/docs/app/getting-started/css)
  (last updated 2026-12-15; accessed 2026-12-30).
- [Tailwind CSS 4.3 release](https://tailwindcss.com/blog/tailwindcss-v4-3)
  (accessed 2026-12-30).
- npm registry metadata for `tailwindcss`, `@tailwindcss/postcss`,
  `@tailwindcss/webpack`, `@tailwindcss/turbopack`, and `@tailwindcss/vite`
  (accessed 2026-12-30).
