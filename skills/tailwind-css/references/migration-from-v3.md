# Migration from Tailwind CSS v3

**Version:** Tailwind CSS 4.3.5 (migrating from v3.4), CSS-first configuration.

## Read this when

- Upgrading a Tailwind CSS v3 project to v4.3, moving JS config to CSS-first `@theme`, or diagnosing changed utilities
  and browser support after an upgrade.
- Deciding whether a project must stay on v3.4 because its browser floor is older than Tailwind v4 support.

## Browser floor and scope

Tailwind v4 targets **Safari 16.4+, Chrome 111+, and Firefox 128+** (baseline modern CSS features including cascade
layers, `@property`, and `color-mix()`). Projects that must support older browsers stay on Tailwind v3.4; do not mix v3
and v4 syntax in one build or claim v4 support for an older browser floor. Run the official upgrade tool on a clean
branch, review its diff, and migrate JS config deliberately instead of keeping `@config` forever.

## Upgrade workflow

1. Confirm the browser floor and Node/tooling versions support v4; check the project's actual bundler.
2. Install matching `tailwindcss` and `@tailwindcss/*` 4.3.5 packages; choose the Vite, Next.js Turbopack, PostCSS, or
   CLI integration documented in the setup reference.
3. Run the official codemod from the project root:

   ```sh
   npx @tailwindcss/upgrade
   ```

4. Review every change: directive imports, config conversion, renamed utilities, opacity syntax, and template class
   strings the codemod could not infer.
5. Grep for old directives/config and renamed utilities, compile the CSS, and inspect the output for expected selectors.
6. Remove `@config` and legacy JS config once tokens/plugins are migrated; keep only intentional `@plugin` entries.

## Directives and configuration

- Replace the v3 directives with one CSS entry import. New projects use `@import "tailwindcss";` and do not start with
  `tailwind.config.js` + `content`.
- `@config "./tailwind.config.js";` is a migration-only bridge; move theme tokens into `@theme` and custom variants into
  `@custom-variant`. `@config` does not support every v3 key: `corePlugins`, `safelist`, and `separator` are not
  supported; replace safelist entries with narrowly scoped `@source inline(...)` and remove unsupported keys.
- Load legacy JavaScript plugins with `@plugin`, for example `@plugin "@tailwindcss/forms";` or a local plugin path.
  Prefer CSS-first `@utility`/`@custom-variant` for new customizations.
- Source scanning starts from the build cwd in v4, so remove v3 `content` paths and add `@source`/`source(...)` only
  where automatic detection misses files.
- `@apply`/`@variant` in CSS Modules, Vue, or Svelte `<style>` blocks needs `@reference "../../globals.css";` (or
  `@reference "tailwindcss";` when using only the default theme).

```css migration
/* v3 syntax is migration-only: replace with @import "tailwindcss"; */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

```css
/* v4 entry plus a legacy plugin during migration */
@import 'tailwindcss';
@plugin '@tailwindcss/forms';
```

## Renamed utilities and changed defaults

The upgrade codemod handles most renames, but review every template and custom CSS:

| v3 utility / behavior      | v4 equivalent / change                                                                                         |
| -------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `shadow-sm` / `shadow`     | `shadow-xs` / `shadow-sm`                                                                                      |
| `rounded-sm` / `rounded`   | `rounded-xs` / `rounded-sm`                                                                                    |
| `blur-sm` / `blur`         | `blur-xs` / `blur-sm`                                                                                          |
| `outline-none`             | `outline-hidden` (preserves forced-colors outline); `outline-none` now sets `outline-style: none`              |
| `ring` (3px default)       | `ring-3` for the old 3px look; default `ring` is 1px in v4                                                     |
| default border color       | now `currentColor` instead of gray-200; set an explicit border color or base-layer default                     |
| `space-*` / `divide-*`     | selectors changed to avoid styling hidden/last children; check custom overrides and prefer `gap-*` for layouts |
| `!flex` (prefix important) | `flex!` (trailing important modifier)                                                                          |

- Opacity and color syntax moved to the v4 forms (for example `bg-black/50`); custom CSS should use theme variables
  (`var(--color-...)`) rather than the deprecated `theme()` function, which remains only as a migration aid.
- v3 `start-*`/`end-*` utilities are deprecated in v4; use logical `inset-s-*`/`inset-e-*`.
- `@apply` in component CSS still works, but keep it for small shared bases rather than rebuilding components in CSS.

## Dark mode and custom variants

Migrate v3 `darkMode: 'class'` or selector config to a custom variant:

```css
@import 'tailwindcss';

@custom-variant dark (&:where(.dark, .dark *));
```

Then toggle `.dark` on the root (or use a `[data-theme=dark]` variant) and verify contrast in both themes.

## Verification checklist

- Build with the project's chosen v4 integration; compile representative CSS and assert renamed utilities and custom
  variants appear (for example `shadow-xs`, `ring-3`, `outline-hidden`, `flex!`).
- Grep for `tailwind.config`, `@config`, `content:`, and v3 directives; each remaining occurrence must be an intentional
  migration bridge with an owner and removal date.
- Check border/ring rendering, dark mode, forced-colors, and custom `@theme` tokens in a browser at the project's
  browser floor.
- Confirm `@reference` is present in every CSS Module/Vue/Svelte stylesheet that uses `@apply` or `@variant`.
- Re-run typecheck/format checks after the codemod changes component class strings.

## Anti-patterns

- Starting a new project on v3 directives/config or keeping `@config` as the permanent source of truth.
- Mixing v3 and v4 integrations (for example Turbopack loader plus PostCSS for the same Next.js build).
- Blindly accepting codemod output without checking dynamically constructed class names, custom CSS, and dark mode.
- Forgetting the v4 browser floor or claiming older-browser support without a v3.4 fallback plan.
- Using `theme()` or unsupported `@config` keys (`corePlugins`, `safelist`, `separator`) as permanent v4 configuration.

## Sources

- [Tailwind CSS upgrade guide](https://tailwindcss.com/docs/upgrade-guide) (accessed 2026-12-30).
- [Tailwind CSS compatibility](https://tailwindcss.com/docs/compatibility) (accessed 2026-12-30).
- [Tailwind CSS functions and directives](https://tailwindcss.com/docs/functions-and-directives) (accessed 2026-12-30).
- [Detecting classes in source files](https://tailwindcss.com/docs/detecting-classes-in-source-files) (accessed
  2026-12-30).
- [Tailwind CSS theme variables](https://tailwindcss.com/docs/theme) (accessed 2026-12-30).
- [Tailwind CSS 4.3 release](https://tailwindcss.com/blog/tailwindcss-v4-3) (accessed 2026-12-30).
