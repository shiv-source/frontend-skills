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

For builds on webpack/Rspack (or standalone PostCSS), install `tailwindcss`, `@tailwindcss/postcss`, and `postcss`, and
configure `postcss.config.mjs`:

```js
// postcss.config.mjs
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}
```

Omit the `turbopack.rules` entry in this path. Autoprefixer is not part of the documented v4 install.

**Official-guide divergence:** Next.js 16.5 CSS docs configure `@tailwindcss/turbopack` for the default bundler, while
Tailwind's own Next.js installation guide still shows the PostCSS path. Choose based on the project's actual bundler —
Turbopack loader for the default Next.js build, PostCSS for webpack/Rspack — and never configure both for the same
build. Next.js framework integration details live in the `nextjs` skill; this reference owns Tailwind's setup side of
the contract.

### Dedicated webpack loader and CLI

- `@tailwindcss/webpack` is a first-party loader that avoids the PostCSS detour for webpack builds (reported faster in
  large projects); use it only when webpack is the actual bundler and don't combine it with `@tailwindcss/postcss`.
- For non-bundled CSS builds, use Tailwind's first-party CLI package (`@tailwindcss/cli` 4.3.5) with the same
  `@import "tailwindcss";` entry; do not hand-roll PostCSS when the CLI integration fits.

## Source detection and `@source`

Tailwind scans project source files automatically based on the CSS entry location. Monorepos, packages outside the CSS
file's root, and generated/ignored locations may need explicit declarations:

- `@source "../packages/ui";` adds a source path when files are outside automatic detection.
- `@source not "../legacy";` excludes a path whose strings would otherwise inflate generated CSS.
- `@source inline("...")` emits known classes explicitly; use it narrowly (for example classes stored in data passed
  between server/client), never as a blanket safelist for every possible class.

```css
@import 'tailwindcss';
@source '../../packages/ui/src';
@source not '../../legacy';
```

### Class names must be statically discoverable

Tailwind scans text for complete class names; it cannot evaluate template strings. Build dynamic class names by mapping
values to complete class strings (or CSS variables/utilities) instead of string concatenation.

```tsx
// Good: complete class names are statically discoverable.
const toneClasses = {
  success: 'bg-emerald-600 text-white',
  danger: 'bg-red-700 text-white',
  neutral: 'bg-slate-700 text-white',
} as const

export function Badge({ tone, children }: { tone: keyof typeof toneClasses; children: string }) {
  return <span className={`rounded px-2 py-1 text-sm ${toneClasses[tone]}`}>{children}</span>
}
```

```tsx
// Avoid: Tailwind cannot see bg-success-500 or bg-danger-500.
const classes = `bg-${tone}-500`
```

For values that truly vary at runtime, bind CSS custom properties to static utilities (for example
`style={{ '--accent': color }}` with `bg-(--accent)`/`text-(--accent)`) rather than constructing class fragments.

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
- [Tailwind CSS 4.3 release](https://tailwindcss.com/blog/tailwindcss-v4-3) and
  [detecting classes in source files](https://tailwindcss.com/docs/detecting-classes-in-source-files) (accessed
  2026-12-30).
- npm metadata for `tailwindcss`, `@tailwindcss/postcss`, `@tailwindcss/turbopack`, `@tailwindcss/webpack`,
  `@tailwindcss/vite` 4.3.5 (accessed 2026-12-30).
