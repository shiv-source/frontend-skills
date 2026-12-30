---
name: tailwind-css
description:
  Use when setting up, configuring, or reviewing Tailwind CSS 4.3 — CSS-first setup, build integrations, @theme tokens,
  dark mode/runtime theming, source scanning, utilities, responsive/container queries, variants/states, class
  composition, cascade/layers, forms/controls, v3 migration, or accessible-state and output mechanics.
---

# Tailwind CSS Engineering

**Version:** Tailwind CSS 4.3.5 with matching first-party `@tailwindcss/*` 4.3.5 packages; build-time, zero-runtime CSS.

Tailwind 4 is **CSS-first**: start from `@import "tailwindcss";`, define design tokens with `@theme`, scan sources
automatically, and use the integration for the project's actual bundler. Generated CSS is the shipped artifact —
Tailwind does not resolve classes at runtime. This skill owns Tailwind configuration, tokens, utilities, variants,
source scanning, and build integrations; WCAG criteria belong to `accessibility`, Core Web Vitals measurement to
`web-performance`, and framework internals to `nextjs`/`react`.

## Project check

Inspect before applying guidance:

- **Version:** `tailwindcss` 4.3.x and all `@tailwindcss/*` packages installed at the same version. v3 projects need
  migration first (`@config`/v3 directives are migration material, not defaults). Tailwind v4 requires **Safari 16.4+,
  Chrome 111+, and Firefox 128+**; projects with an older browser floor must stay on v3.4 instead of using v4.
- **Bundler/build integration:** identify Vite, Next.js 16.5 (Turbopack default), webpack/Rspack (PostCSS or dedicated
  loader), or standalone PostCSS. Confirm exactly one integration is configured for the build; never mix Turbopack
  loader and PostCSS for one build.
- **CSS entry:** check for `@import "tailwindcss";` (not v3 `@tailwind base/components/utilities`). Find `@theme`,
  `@source`, `@utility`, and any migration-only `@config`.
- **Source scanning:** check monorepos/package boundaries for explicit `@source`, and scan components for dynamically
  constructed class names.
- **Official-guide divergence:** Next.js 16.5 CSS docs configure `@tailwindcss/turbopack` under `turbopack.rules` for
  the default bundler, while Tailwind's Next.js guide still shows PostCSS. Follow the project's actual bundler and never
  configure both.

## Route the task

| Task                                                                                                                                                                                  | Reference                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Installation, CSS entry, Vite/Next.js Turbopack/PostCSS/webpack integrations, cwd source detection, `@source`/`sources`, `@reference` for CSS Modules/Vue/Svelte, dynamic class names | [setup-and-sources.md](references/setup-and-sources.md)                             |
| `@theme` tokens/namespaces/keyframes, `@theme inline`/`static`/`:root`, palettes, dark mode/runtime theming, `color-scheme`, token usage in custom CSS                                | [theme-and-tokens.md](references/theme-and-tokens.md)                               |
| Upgrading from v3: browser floor, official upgrade tool, directives/config mapping, renamed utilities/defaults, `@plugin`, browser-floor fallback to v3.4                             | [migration-from-v3.md](references/migration-from-v3.md)                             |
| Responsive min/max/range/arbitrary breakpoints, container queries (size/named/range), logical properties                                                                              | [responsive-and-containers.md](references/responsive-and-containers.md)             |
| Full variant catalog: state/group/peer/has/not/in/structural/aria/data/supports/media/print/forced-colors, `@variant` stacking and comma alternatives                                 | [variants-and-states.md](references/variants-and-states.md)                         |
| Cascade layers/order, subpath imports, preflight/base customization, specificity/trailing `!`, `@apply` in CSS Modules                                                                | [cascade-and-layers.md](references/cascade-and-layers.md)                           |
| Forms/controls variants: `user-invalid`/`autofill`/`placeholder-shown`/`file:`/`accent-*`/`field-sizing-content`/`color-scheme`                                                       | [forms-and-controls.md](references/forms-and-controls.md)                           |
| Class composition, `@utility`/`--value()`/`--default()`, avoiding `@apply` chains, merging classes, maintainability, deprecated `start-*`/`end-*`                                     | [composition-and-maintainability.md](references/composition-and-maintainability.md) |
| Tailwind syntax/variants for focus-visible, reduced motion, forced colors, error/state styling; deferred WCAG criteria                                                                | [accessible-styling.md](references/accessible-styling.md)                           |
| Scanning/output mechanics, CSS size, `@source inline(...)` discipline, 4.2/4.3 utility additions (scrollbar/zoom/tab), minification/build output; deferred performance budgets        | [build-and-output.md](references/build-and-output.md)                               |

Route one or two references per task.

## Scope and fallback

**Owns:** Tailwind v4.3 installation/build integrations, CSS-first configuration (`@theme`, `@source`, `@utility`,
`@custom-variant`, `@variant`), tokens, utilities, responsive/container variants, class composition, source scanning,
and Tailwind-specific accessible-state/build-output mechanics.

**Excludes:** WCAG conformance criteria and semantics (`accessibility`), Core Web Vitals measurement and budgets
(`web-performance`), React/Next.js component/framework behavior (`react`, `nextjs`), debugging workflow (`debugging`).

**Optional companions (named, not required):** `accessibility` for WCAG criteria, `web-performance` for
measurement/budgets, `debugging` for build/style troubleshooting, `nextjs`/`react` for framework integration. Fallback
floor when a companion is unavailable: use native semantic HTML with visible focus styles, CSS variables/tokens, and
compile CSS in the project build to verify emitted utilities; do not invent WCAG or performance guarantees here.

## Validation

- Compile representative CSS with the project's integration (`tailwindcss` 4.3.5 + `@tailwindcss/postcss` 4.3.5, Vite
  plugin, or Next.js Turbopack loader) and confirm expected utilities are emitted in the output CSS.
- Confirm the CSS entry uses `@import "tailwindcss";` and that only one build integration is configured.
- Search primary class usage for dynamic string construction and blanket `@source inline(...)`; replace with complete
  class strings or narrowly scoped safelists.
- Search for deprecated `start-*`/`end-*` utilities (use `inset-s-*`/`inset-e-*`) and v3 directives/config as defaults.
- Check generated CSS size/route splitting where relevant; hand measurement/budgets to `web-performance` and WCAG checks
  to `accessibility`.
- Verify feature claims against Tailwind 4.3 docs/release notes, Next.js 16.5 CSS docs, and installed package versions;
  record the verified date in sources.
