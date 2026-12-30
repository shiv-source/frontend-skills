# Metadata and SEO

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Adding static/dynamic metadata, viewport, Open Graph/Twitter images, sitemaps, robots, or JSON-LD.
- Understanding metadata merging, streaming metadata, or `htmlLimitedBots`.

## Metadata exports

`metadata` and `generateMetadata` run only in Server Components. Use static `metadata` for fixed values and
`generateMetadata` for route data. `generateViewport`/`viewport` configures theme color, color-scheme, and viewport
behavior.

- Metadata resolves from the root layout down and merges; child values override matching parent fields, while
  openGraph/twitter objects replace rather than deep-merge. Set `metadataBase` in the root layout so relative URLs
  resolve correctly.
- Keep metadata serializable and safe. Never put private data, tokens, user-specific records, or secrets in titles,
  descriptions, OG images, sitemap, or robots output.
- Use `React.cache` or `'use cache'` so `generateMetadata` and the page share data instead of fetching twice. Metadata
  follows the same Cache Components rules: cache external data inside `generateMetadata` or make its dynamic dependency
  explicit.
- Dynamic pages stream metadata separately from the page for normal browsers. HTML-limited bots/crawlers need metadata
  in the initial HTML and receive fully rendered HTML; `htmlLimitedBots` customizes or disables that behavior.
  Prerendered pages resolve metadata at build time.

```tsx
// app/products/[id]/page.tsx
import type { Metadata } from 'next'
import { cache } from 'react'

interface Product {
  id: string
  name: string
  summary: string
}

const getProduct = cache(async (id: string): Promise<Product | null> => {
  void id
  return null
})

export async function generateMetadata({ params }: PageProps<'/products/[id]'>): Promise<Metadata> {
  const { id } = await params
  const product = await getProduct(id)
  if (!product) return { title: 'Product not found' }
  return {
    title: product.name,
    description: product.summary,
    alternates: { canonical: `/products/${product.id}` },
    openGraph: {
      title: product.name,
      description: product.summary,
    },
    twitter: { card: 'summary_large_image' },
  }
}

export default async function ProductPage({ params }: PageProps<'/products/[id]'>) {
  const { id } = await params
  const product = await getProduct(id)
  return product ? <h1>{product.name}</h1> : <p>Not found</p>
}
```

Leave page-level `openGraph.images`/`twitter.images` unset when the segment has
`opengraph-image.tsx`/`twitter-image.tsx`: page metadata overrides the file and drops auto alt/type/size tags
(`images: []`, `null`, or `undefined` still overrides). A page image replaces layout images only when the page omits
`images`.

```ts
import type { Viewport } from 'next'

export const viewport: Viewport = {
  themeColor: '#0f172a',
  colorScheme: 'light dark',
  width: 'device-width',
  initialScale: 1,
}
```

## Metadata files and generated images

File conventions colocate metadata assets in route folders:

| File                                                             | Purpose                                  |
| ---------------------------------------------------------------- | ---------------------------------------- |
| `favicon.ico`, `icon.(ico\|jpg\|png\|svg)`, `apple-icon.*`       | Site/app icons                           |
| `opengraph-image.(png\|jpg\|gif\|webp)` or `opengraph-image.tsx` | Open Graph image and `og:image` metadata |
| `twitter-image.*`                                                | Twitter card image                       |
| `robots.txt` / `robots.ts`                                       | Crawler rules and sitemap URL            |
| `sitemap.xml` / `sitemap.ts`                                     | Sitemap entries                          |

Use `ImageResponse` from `next/og` for data-dependent OG images. Keep image generation small and cacheable; do not
include private user data in alt text or image content. Prefer static files when the image is fixed.

```tsx
// app/products/[id]/opengraph-image.tsx
import { ImageResponse } from 'next/og'

export const alt = 'Product preview'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function OpenGraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const title = await getPublicProductTitle(id)
  return new ImageResponse(
    <div style={{ display: 'flex', fontSize: 64, color: 'white', background: '#0f172a' }}>{title}</div>,
    { ...size },
  )
}

async function getPublicProductTitle(id: string): Promise<string> {
  void id
  return 'Product'
}
```

```ts
// app/sitemap.ts
import { cacheLife } from 'next/cache'
import type { MetadataRoute } from 'next'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  'use cache'
  cacheLife('days')
  const products = await getPublicProductSlugs()
  return [
    { url: 'https://example.com/', lastModified: new Date(), changeFrequency: 'daily', priority: 1 },
    ...products.map((slug) => ({
      url: `https://example.com/products/${slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ]
}

async function getPublicProductSlugs(): Promise<readonly string[]> {
  return []
}
```

Under Cache Components, a sitemap reading `new Date()` must use `'use cache'` + `cacheLife('days')` or it regenerates
every request with no build error; confirm the `○` static indicator in `next build` output.

```ts
// app/robots.ts
import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/account/', '/api/'] },
    sitemap: 'https://example.com/sitemap.xml',
  }
}
```

## JSON-LD

Render JSON-LD as a script with `type="application/ld+json"` from a Server Component. Serialize with `JSON.stringify`
and escape `<` characters (`\u003c`) when embedding user-provided values to prevent script injection; prefer schema
values from trusted data.

```tsx
export function ProductJsonLd({ product }: { product: { name: string; price: string } }) {
  const json = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    offers: { '@type': 'Offer', price: product.price, priceCurrency: 'USD' },
  }).replace(/</g, '\\u003c')
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
```

## Anti-patterns

- Exporting `metadata` from a Client Component.
- Fetching the same product twice for `generateMetadata` and the page without `React.cache`/`'use cache'`.
- Putting private or user-specific data into metadata, OG images, sitemap, or robots output.
- Forgetting `metadataBase`, producing broken relative canonical/OG URLs.
- Missing or duplicate `alt`/size/contentType exports on generated image routes.
- Building large uncached OG images on every request.
- Injecting unescaped user data into JSON-LD.
- Expecting streaming metadata behavior for HTML-limited bots without checking `htmlLimitedBots`.

## Validation

- Inspect rendered HTML `<head>` for title, description, canonical, OG/Twitter tags, viewport, favicon, and robots on
  static and dynamic routes.
- Validate generated `opengraph-image`, `sitemap.xml`, and `robots.txt` responses and status codes.
- Run `npx tsc --noEmit`; confirm `Metadata`, `Viewport`, `MetadataRoute`, and `PageProps` types.
- Check client bundles and metadata for secrets/PII; review `htmlLimitedBots` behavior with a crawler user agent if
  configured.
- Test JSON-LD output for injection when values contain `<` or quotes.

## Sources

- [Next.js metadata and OG images](https://nextjs.org/docs/app/getting-started/metadata-and-og-images) (accessed
  2026-12-30).
- [`generateMetadata`](https://nextjs.org/docs/app/api-reference/functions/generate-metadata),
  [metadata file conventions](https://nextjs.org/docs/app/api-reference/file-conventions/metadata), and
  [opengraph-image precedence](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/opengraph-image)
  (accessed 2026-12-30).
- [`ImageResponse`](https://nextjs.org/docs/app/api-reference/functions/image-response) and
  [`htmlLimitedBots`](https://nextjs.org/docs/app/api-reference/config/next-config-js/htmlLimitedBots) (accessed
  2026-12-30).
- [Next.js sitemap and robots](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap) and
  [`cacheLife`](https://nextjs.org/docs/app/api-reference/functions/cacheLife) (accessed 2026-12-30).
- [Migrating to Cache Components](https://nextjs.org/docs/app/guides/migrating-to-cache-components) (accessed
  2026-12-30).
