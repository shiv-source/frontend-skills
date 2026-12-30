# Assets and Optimization

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Using `next/image`, `next/font`, `next/script`, `public/` assets, or lazy loading/dynamic imports.
- Reviewing image/font/script defaults or third-party asset integration.

## `next/image`

- Local static imports (`import hero from './hero.jpg'`) provide width, height, and blur metadata automatically. Import
  dynamically in Server Components when metadata must be resolved at render time.
- Remote images require `images.remotePatterns` in `next.config.ts` (never `images.domains`, which is deprecated). Local
  query-string images require `images.localPatterns`. Local IP optimization is blocked by default
  (`dangerouslyAllowLocalIP` is a deliberate opt-out).
- Always provide `alt`; use `alt=""` for decorative images. Provide `width`/`height` or use `fill` inside a positioned
  container with `sizes`. Give accurate `sizes` to avoid oversized downloads.
- Next.js 16 changes: `priority` is deprecated — use `preload` (with optional `fetchPriority="high"`) to preload the
  likely LCP image, or `loading="eager"` to only disable lazy loading. `qualities` defaults to `[75]`; `minimumCacheTTL`
  defaults to 4 hours; `imageSizes` drops `16`; redirects are capped at 3.
- Remote image optimization happens on demand, not statically at build time. Set `images.remotePatterns` narrowly; never
  allow arbitrary hosts. Use `placeholder="blur"` with `blurDataURL` for local/static imports or when a stable
  placeholder is available.
- Defer Core Web Vitals metrics/budgets to the `web-performance` skill; Next.js owns component defaults.

```tsx
// components/hero/Hero.tsx
import Image from 'next/image'

export function Hero() {
  return (
    <section>
      <Image src="/hero.jpg" alt="Team working at a whiteboard" preload fetchPriority="high" sizes="100vw" />
      <Image src="https://images.example.com/avatar.png" alt="Member avatar" width={64} height={64} sizes="64px" />
    </section>
  )
}
```

```ts
// next.config.ts (images configuration)
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.example.com',
        pathname: '/uploads/**',
      },
    ],
    qualities: [60, 75],
    minimumCacheTTL: 3600,
  },
}

export default nextConfig
```

## `next/font`

- Use `next/font/google` or `next/font/local` to self-host fonts, inline font CSS, and eliminate render-blocking font
  requests. Support variable fonts with the `variable` option and apply the CSS variable in the root layout.
- Configure `subsets`, `weight` (required for non-variable Google fonts), `display` (`swap`/`optional`, not
  `auto`/`block`), and `preload` deliberately. Use `optional` plus fallback metric adjustments when font-swap shift is a
  problem.
- Fonts are scoped to the module that loads them; apply variables on `<html>` or `<body>` in the root layout.

```tsx
// app/layout.tsx
import { Inter } from 'next/font/google'
import localFont from 'next/font/local'

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' })
const brand = localFont({
  src: './fonts/Brand-Variable.woff2',
  display: 'swap',
  variable: '--font-brand',
})

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${brand.variable}`}>
      <body>{children}</body>
    </html>
  )
}
```

## `next/script` and third parties

- Use `next/script` strategies deliberately: `beforeInteractive` only for critical consent/analytics-free bootstrap
  code, `afterInteractive` for most third-party scripts, `lazyOnload` for non-critical widgets.
- `onLoad`/`onReady`/`onError` handlers only work in Client Components (`'use client'`); add `'use client'` and a path
  comment when a script needs callbacks. `onLoad` cannot be combined with `strategy="beforeInteractive"`.
- `worker` is experimental and not default guidance. `@next/third-parties` provides supported integrations for common
  analytics/embeds; it does not replace privacy review or consent.
- Load third-party scripts after the page can paint and accept input; do not block hydration. Audit third-party impact
  with the `web-performance` skill and debugging methods from the `debugging` skill.

```tsx
// components/analytics-script/AnalyticsScript.tsx
'use client'

import Script from 'next/script'

export function AnalyticsScript() {
  return (
    <Script
      src="https://cdn.example.com/analytics.js"
      strategy="afterInteractive"
      onLoad={() => {
        performance.mark('analytics-loaded')
      }}
    />
  )
}
```

## Static assets and lazy loading

- Files in `public/` are served at the root and can be referenced by URL. Use immutable hashed imports for bundled
  assets where possible; configure `assetPrefix`/CDN for multi-origin static hosting.
- Use `next/dynamic` or `React.lazy` for heavy Client Components and third-party libraries that are not needed for
  initial render. Provide a loading fallback and avoid dynamically importing Server Components.
- Preload only the likely LCP image and critical fonts; do not blanket-preload assets or lazy-load the LCP image.
- For remote images, validate `remotePatterns`/`localPatterns` security settings; do not enable `dangerouslyAllowSVG`
  without sanitization.
- Dynamic imports inside Client Components still count toward the client graph once loaded; verify bundle impact with
  `next build --analyze` or `next analyze`.

```tsx
// components/chart-panel/ChartPanel.tsx
'use client'

import dynamic from 'next/dynamic'

const HeavyChart = dynamic(() => import('./HeavyChart').then((module) => module.HeavyChart), {
  loading: () => <p role="status">Loading chart...</p>,
  ssr: false,
})

export function ChartPanel() {
  return <HeavyChart />
}
```

```tsx
// components/chart-panel/HeavyChart.tsx
export function HeavyChart() {
  return <canvas />
}
```

## Anti-patterns

- Using `images.domains` or `next/legacy/image`.
- Using deprecated `priority` on `next/image`; use `preload` or `loading="eager"`.
- Missing `sizes`/dimensions on responsive images, or `fill` without a positioned container.
- Allowing broad wildcard `remotePatterns` or enabling unsafe SVG optimization.
- Multiple competing font loaders or blocking font requests via external stylesheets.
- Loading analytics/chat widgets before interactivity with `beforeInteractive`.
- Blanket lazy loading or blanket preloading of all assets.
- Heavy client libraries imported at the top level of a page that does not need them immediately.

## Validation

- Run `next build` and inspect image/font output and route bundles with the bundle analyzer.
- Check the rendered HTML for image `width`/`height`, `srcset`, `sizes`, `alt`, and preload hints.
- Verify remote image requests are allowed by `remotePatterns` and optimized responses have expected cache headers/TTL.
- Measure LCP/CLS in production with the `web-performance` skill; confirm images/fonts do not regress them.
- Test script loading order and that third-party failures do not block page interactivity.

## Sources

- [`next/image`](https://nextjs.org/docs/app/api-reference/components/image) and
  [Next.js images](https://nextjs.org/docs/app/getting-started/images) (accessed 2026-12-30).
- [`next/font`](https://nextjs.org/docs/app/api-reference/components/font) and
  [Next.js fonts](https://nextjs.org/docs/app/getting-started/fonts) (accessed 2026-12-30).
- [`next/script`](https://nextjs.org/docs/app/api-reference/components/script) and
  [lazy loading](https://nextjs.org/docs/app/guides/lazy-loading) (accessed 2026-12-30).
- [Next.js 16 release notes](https://nextjs.org/blog/next-16) (accessed 2026-12-30).
