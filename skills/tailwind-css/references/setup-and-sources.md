# Setup and Sources

**Version:** Tailwind CSS 4.3.5 with matching `@tailwindcss/*` 4.3.5 packages.

## Read this when

- Installing Tailwind v4, choosing a build integration, configuring source scanning, or fixing missing utilities.
- Migrating from v3 directives/config or avoiding mixed Turbopack/PostCSS setups.

## CSS entry point

Start with one CSS entry file imported by the app:

```css
/* app/globals.css */
@import 'tailwindcss';
```

Do not use v3 directives (`@tailwind base;`, `@tailwind components;`, `@tailwind utilities;`) or a
`tailwind.config.js` + `content` array as the default in new v4 projects. `@config` is a migration-only bridge for
existing JavaScript configs.

## Build integrations

Install all `@tailwindcss/*` packages at the same version as `tailwindcss` (4.3.5). Pick the integration that matches
the project's actual bundler; do not layer redundant plugins or configure two integrations for one build.

### Vite

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [tailwindcss()],
})
```

Use `tailwindcss` and `@tailwindcss/vite`; this is the recommended path for Vite-based frameworks.

### Next.js 16.5 (Turbopack default)

Install `tailwindcss` and `@tailwindcss/turbopack`, then register the loader for `*.css` in `next.config.ts`:

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
      },
    },
  },
}

export default nextConfig
```

`create-next-app` generates this Turbopack setup by default. Import Tailwind from the global stylesheet in the root
layout; no `tailwind.config.js` step is required.

### Next.js with webpack/Rspack and PostCSS fallback

For Next.js builds using `--webpack` or Rspack, follow the Next.js-documented PostCSS path: install `tailwindcss`,
`@tailwindcss/postcss`, and `postcss`, and configure `postcss.config.mjs`:

```js
// postcss.config.mjs
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}
```

Omit the `turbopack.rules` entry in this path. Autoprefixer is not part of the documented v4 install.

**Official-guide divergence:** Next.js 16.5 CSS docs configure `@tailwindcss/turbopack` by default and prescribe
`@tailwindcss/postcss` for `--webpack`/Rspack, while Tailwind's Next.js guide shows PostCSS. Follow Next.js's path for
either Next.js bundler, never configure both, and reserve `@tailwindcss/webpack` for standalone `webpack.config.js`
projects. Framework details live in the `nextjs` skill.

### Dedicated webpack loader and CLI

- `@tailwindcss/webpack` is a first-party loader for standalone webpack configs (`webpack.config.js`); it avoids the
  PostCSS detour and should not be combined with `@tailwindcss/postcss` or used in Next.js `--webpack` builds.
- For non-bundled CSS builds, use Tailwind's first-party CLI package (`@tailwindcss/cli` 4.3.5) with the same
  `@import "tailwindcss";` entry; do not hand-roll PostCSS when the CLI integration fits.

### `@reference` for CSS Modules, Vue, and Svelte styles

When CSS Modules or Vue/Svelte `<style>` blocks use `@apply`, `@variant`, or `theme()`, add `@reference` pointing at the
project's Tailwind entry (paths resolve relative to that stylesheet), or `@reference "tailwindcss";` for the default
theme alone.

```css
/* app/components/card/Card.module.css */
@reference '../../globals.css';

.card {
  @apply rounded-card bg-surface p-4 text-ink;
}
```

Apply the same line at the top of Vue/Svelte `<style>` blocks; do not copy the full Tailwind import into every
stylesheet. See the composition reference for `@apply` discipline.

## Source detection and `@source`

Automatic source detection starts from the **current working directory (cwd)** of the build, not the CSS file's
directory. It ignores `.gitignore` paths, `node_modules`, binary files, CSS files, and lockfiles, and does not scan
arbitrary packages inside `node_modules`. Monorepos, files outside cwd, and generated/ignored locations need explicit
declarations:

- `@import "tailwindcss" source("../src");` changes the auto-scan base directory (relative to the stylesheet);
  `source(none)` disables auto-scanning so only explicit `@source` paths are scanned.
- `@source "../packages/ui";` adds a source path relative to the stylesheet; `@source not "../legacy";` excludes one.
- Point `@source` at a `node_modules` package path explicitly to scan it (for example
  `@source "../node_modules/@acme/ui/dist";`).
- `@source inline("...")` emits known classes explicitly; use it narrowly (for example data passed between
  server/client), never as a blanket safelist.

```css
@import 'tailwindcss' source('../src');
@source '../../packages/ui/src';
@source not '../../legacy';
```

### Class names must be statically discoverable

Tailwind scans text for complete class names; it cannot evaluate template strings. Build dynamic class names by mapping
values to complete class strings (or CSS variables/utilities) instead of string concatenation.

```tsx
// components/badge/Badge.tsx
import type { ReactNode } from 'react'

const toneClasses = {
  success: 'bg-emerald-600 text-white',
  danger: 'bg-red-700 text-white',
  neutral: 'bg-slate-700 text-white',
} as const

export function Badge({ tone, children }: { tone: keyof typeof toneClasses; children: ReactNode }) {
  return <span className={`rounded px-2 py-1 text-sm ${toneClasses[tone]}`}>{children}</span>
}
```

```tsx anti-pattern
// Avoid: Tailwind cannot see bg-success-500 or bg-danger-500.
const classes = `bg-${tone}-500`
```

For values that truly vary at runtime, bind CSS custom properties to static utilities
(`bg-(--accent)`/`text-(--accent)`) rather than constructing class fragments. Under strict `@types/react`, a custom
property in `style` needs an assertion or typed helper because `CSSProperties` has no index signature:

```tsx
// components/accent-badge/AccentBadge.tsx
import type { CSSProperties } from 'react'

export function AccentBadge({ color }: { color: string }) {
  // Assert only the custom-property key; values stay typed strings.
  return <span className="bg-(--accent) text-white" style={{ '--accent': color } as CSSProperties} />
}
```

## Anti-patterns

- Using v3 `@tailwind` directives or `tailwind.config.js` + `content` as the default setup in new v4 projects.
- Configuring both `@tailwindcss/turbopack` and `@tailwindcss/postcss` for one build, or layering redundant
  plugins/loaders.
- Mixing `@tailwindcss/*` package versions.
- Dynamic class construction (`bg-${color}-500`, `text-${size}`) that the scanner cannot detect.
- Blanket `@source inline(...)` safe lists or scanning generated/legacy trees without `@source not`.
- Adding Autoprefixer to a v4 PostCSS setup without a documented need (v4 handles vendor prefixing via Lightning CSS).

## Validation

- Build the app with the chosen integration and confirm utility classes used in components appear in emitted CSS; search
  the output for expected selectors.
- Check `next.config.ts`/`vite.config.ts`/`postcss.config.mjs`: exactly one Tailwind integration is active.
- Verify `@import "tailwindcss";` in the CSS entry and no v3 directives or `@config` default.
- Grep source for template-string class construction and report any dynamic fragments; replace with full class strings
  or CSS variables.
- Check monorepo/package source paths are covered by `@source` and legacy trees excluded with `@source not`.
- Re-verify integration config against Tailwind 4.3 docs and Next.js 16.5 CSS docs (which may diverge).

## Sources

- [Tailwind CSS installation](https://tailwindcss.com/docs/installation) and
  [Tailwind CSS + Next.js guide](https://tailwindcss.com/docs/installation/framework-guides/nextjs) (accessed
  2026-12-30).
- [Next.js CSS documentation](https://nextjs.org/docs/app/getting-started/css) (accessed 2026-12-30).
- [Tailwind CSS 4.3 release](https://tailwindcss.com/blog/tailwindcss-v4-3),
  [detecting classes in source files](https://tailwindcss.com/docs/detecting-classes-in-source-files), and
  [functions and directives](https://tailwindcss.com/docs/functions-and-directives) (accessed 2026-12-30).
- npm metadata for `tailwindcss`, `@tailwindcss/postcss`, `@tailwindcss/turbopack`, `@tailwindcss/webpack`,
  `@tailwindcss/vite` 4.3.5 (accessed 2026-12-30).
