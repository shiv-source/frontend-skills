# Styling

**Version:** Next.js 16.5.3 (App Router), Tailwind CSS 4.3.5, TypeScript 7.1.2 (strict).

## Read this when

- Setting up global CSS, CSS Modules, external stylesheets, Sass, CSS-in-JS, or Tailwind in a Next.js app.
- Debugging CSS import order, chunking, FOUC, or Turbopack versus PostCSS configuration.

## Styling options

- **Global CSS:** import a global stylesheet (for example `app/globals.css`) in the root layout. Global stylesheets
  persist across client navigation because Next.js uses React's stylesheet support with Suspense; keep them truly global
  and scope component styles with CSS Modules.
- **CSS Modules:** `*.module.css` files scoped to the importing component. Use them for component-specific styles when
  utilities are insufficient; keep a consistent `<name>.module.css` naming convention.
- **External stylesheets:** import stylesheets published by packages anywhere in `app/`, including colocated components.
  Import true global third-party CSS in the root layout.
- **Sass:** install `sass`; use `.scss`/`.module.scss` files with the same component-scoping rules.
- **CSS-in-JS:** use a library that supports React Server Components/streaming and follow its Next.js setup guide;
  prefer CSS Modules or Tailwind for new code. CSS-in-JS that injects during render needs a client boundary and can
  delay styles.

```css
/* app/globals.css */
@import 'tailwindcss';

:root {
  color-scheme: light dark;
}
```

```css
/* app/_components/Card.module.css */
.card {
  border-radius: 0.75rem;
  padding: 1rem;
}
```

```tsx
// app/layout.tsx
import './globals.css'
import type { ReactNode } from 'react'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
```

```tsx
// app/_components/Card.tsx
import type { ReactNode } from 'react'
import styles from './Card.module.css'

export function Card({ children }: { children: ReactNode }) {
  return <div className={styles.card}>{children}</div>
}
```

## Tailwind CSS integration

Next.js 16.5 defaults to **Turbopack**. The Next.js CSS docs configure Tailwind's first-party Turbopack loader through
`turbopack.rules`:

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

- Install `tailwindcss` and `@tailwindcss/turbopack` at the same version (4.3.5 in this baseline), then import Tailwind
  in the global stylesheet with `@import 'tailwindcss';`.
- If the project builds with webpack (`--webpack`) or Rspack, install `@tailwindcss/postcss` instead, omit the
  `turbopack.rules` entry, and configure `postcss.config.mjs`:

```js
// postcss.config.mjs (webpack/Rspack fallback only)
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}
```

- **Official-guide divergence:** the Next.js 16.5 CSS docs configure `@tailwindcss/turbopack` for the default bundler,
  while Tailwind's own Next.js guide still shows the PostCSS path. Choose based on the project's actual bundler — the
  default Turbopack setup uses the loader, webpack/Rspack uses PostCSS — and **never configure both for the same
  build**.
- Tailwind utility syntax, `@theme` tokens, variants, and source scanning belong to the `tailwind-css` skill; this
  reference owns only the Next.js integration.

## Import order, chunking, and production

- Contain CSS imports in a small number of entry files; import global/Tailwind styles at the root.
- Do not auto-sort CSS imports (disable import-sort rules/formatters); ordering can change specificity and cascade.
- `cssChunking` in `next.config.ts` controls how CSS is split. In production, CSS is minified and code-split per route;
  verify the final ordering with `next build`, not only `next dev`.
- CSS loads without JavaScript in production; development requires JavaScript for Fast Refresh, so FOUC and ordering can
  differ between modes. Always verify production builds.
- Prevent FOUC by importing global and font styles in the root layout, using `next/font` for self-hosted fonts (see
  assets), and avoiding late-injected critical styles.
- HTML/CSS and accessibility checks (contrast, focus visibility, reduced motion) follow the `accessibility` and
  `web-performance` skills; this reference covers Next.js integration mechanics.

## Anti-patterns

- Importing the same global stylesheet from many components or routes, creating ordering conflicts.
- Relying on dev-mode CSS order as production order.
- Configuring both `@tailwindcss/turbopack` and `@tailwindcss/postcss` in one build.
- Using a CSS-in-JS library that does not support Server Components or streaming without a documented client boundary.
- Auto-sorting imports with ESLint/Prettier plugins in a Next.js CSS codebase.
- Adding `tailwind.config.js`/`@config` as the default v4 setup; use CSS-first Tailwind configuration (see the
  `tailwind-css` skill).
- Leaving `runtime`/webpack-specific CSS configs when the app uses the default Turbopack bundler.

## Validation

- Run `next build` and inspect emitted CSS chunks and ordering for key routes.
- Confirm Tailwind utilities are generated with the configured loader/plugin; check `@tailwindcss/turbopack` is listed
  under `turbopack.rules` or `@tailwindcss/postcss` under `postcss.config.mjs`, not both.
- Check initial page HTML includes styles before content paints (no FOUC) in production.
- Test client navigation between routes with different CSS Modules for style persistence/conflicts.
- Verify fonts load with `font-display` and no layout shift; coordinate measurement with the `web-performance` skill.

## Sources

- [Next.js CSS](https://nextjs.org/docs/app/getting-started/css) (accessed 2026-12-30).
- [Next.js CSS Modules](https://nextjs.org/docs/app/getting-started/css#css-modules) and
  [Sass guide](https://nextjs.org/docs/app/guides/sass) (accessed 2026-12-30).
- [Next.js CSS-in-JS guide](https://nextjs.org/docs/app/guides/css-in-js) and
  [`cssChunking`](https://nextjs.org/docs/app/api-reference/config/next-config-js/cssChunking) (accessed 2026-12-30).
- [Tailwind CSS + Next.js guide](https://tailwindcss.com/docs/installation/framework-guides/nextjs) and
  [Tailwind CSS 4.3 release](https://tailwindcss.com/blog/tailwindcss-v4-3) (accessed 2026-12-30).
