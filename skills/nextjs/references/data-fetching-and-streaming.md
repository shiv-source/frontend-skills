# Data Fetching and Streaming

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Fetching data in Server Components, deduplicating with `React.cache`, or preloading requests.
- Adding `loading.tsx`/Suspense streaming, client data fetching, or understanding bot/crawler rendering.

## Server Component fetching

Fetch in async Server Components with `fetch`, an ORM/database client, or other async I/O. Secrets and database access
stay server-side; authorization still applies to every request. Do not call a Route Handler from a Server Component for
the same app's data — call the data source directly to avoid an extra server request.

- `fetch` is **not cached by default** under Cache Components. Identical `fetch` requests are memoized within one React
  render tree only.
- Use `'use cache'` for persistent caching (see the cache reference) or wrap uncached work in `<Suspense>` so it
  streams.
- `React.cache` deduplicates function calls **within one request/render pass only**. It is not a cross-request cache.
- Start independent requests in parallel (`Promise.all`/`Promise.allSettled`) and avoid waterfalls; start a request
  early to preload it and let the consuming component reuse the memoized promise.

```ts
// app/lib/products.ts
import { cache } from 'react'

export interface Product {
  id: string
  name: string
}

interface ProductsStore {
  findById(id: string): Promise<Product | null>
}

declare const db: { products: ProductsStore }

export const getProduct = cache(async (id: string): Promise<Product | null> => {
  return db.products.findById(id)
})
```

```tsx
// app/dashboard/page.tsx
export default async function Dashboard() {
  const [profileResult, ordersResult] = await Promise.allSettled([loadProfile(), loadOrders()])
  const profile = profileResult.status === 'fulfilled' ? profileResult.value : null
  const orders = ordersResult.status === 'fulfilled' ? ordersResult.value : []
  return (
    <main>
      <h1>{profile ? profile.name : 'Profile unavailable'}</h1>
      <p>{orders.length} orders</p>
    </main>
  )
}

async function loadProfile(): Promise<{ name: string }> {
  return { name: 'Ada' }
}
async function loadOrders(): Promise<readonly string[]> {
  return []
}
```

## Preloading

Start a request before slower work and let the consuming Server Component read the same memoized result via `fetch`
memoization, `React.cache`, or a Cache Function (`'use cache'`; uses a private cache when request APIs are read). Call
the shared loader without awaiting it to warm the request (handle rejection with `.catch`), then await the same loader
where the data is needed.

```tsx
// app/posts/[id]/page.tsx
import { getProduct } from '../../lib/products'
import { ProductDetails } from './_components/ProductDetails'

export default async function PostDetailPage({ params }: PageProps<'/posts/[id]'>) {
  const { id } = await params
  void getProduct(id).catch(() => undefined)
  return (
    <main>
      <h1>Post</h1>
      <ProductDetails id={id} />
    </main>
  )
}
```

```tsx
// app/posts/[id]/_components/ProductDetails.tsx
import { getProduct } from '../../../lib/products'

export async function ProductDetails({ id }: { id: string }) {
  const product = await getProduct(id)
  return <p>{product ? product.name : 'Not found'}</p>
}
```

## Streaming with Suspense and `loading.tsx`

- `loading.tsx` wraps an entire page segment in a Suspense boundary. A component-level `<Suspense>` gives finer control
  and is preferred near uncached or request-time data.
- Layouts that await request data block their segment's `loading.tsx`; push dynamic reads into child components under
  Suspense.
- In Server Components, wrap slow subtrees in `<Suspense fallback={...}>`. In Client Components, read a promise passed
  from a Server Component with React's `use()` under Suspense.

```tsx
// app/products/[id]/_components/Recommendations.tsx
'use client'

import { use } from 'react'

interface RecommendationsProps {
  recommendations: Promise<readonly string[]>
}

export function Recommendations({ recommendations }: RecommendationsProps) {
  const items = use(recommendations)
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}
```

```tsx
// app/products/[id]/page.tsx
import { Suspense } from 'react'
import { Recommendations } from './_components/Recommendations'

export default async function ProductPage({ params }: PageProps<'/products/[id]'>) {
  const { id } = await params
  const recommendations = loadRecommendations(id)
  return (
    <section>
      <h1>Product</h1>
      <Suspense fallback={<p>Loading recommendations...</p>}>
        <Recommendations recommendations={recommendations} />
      </Suspense>
    </section>
  )
}

async function loadRecommendations(id: string): Promise<readonly string[]> {
  void id
  return []
}
```

`loading.tsx` example:

```tsx
// app/dashboard/loading.tsx
export default function Loading() {
  return <p role="status">Loading...</p>
}
```

## Client data fetching

Client Components fetch with React `use()` on a server-passed promise or a client data library (SWR, TanStack Query, RTK
Query). For RTK Query, defer to the `rtk-query` skill. Keep server and client caches separate: Next.js server caches do
not hydrate client libraries automatically. After a Server Action mutation, revalidate the relevant server tags
(`updateTag` or `revalidateTag`) and invalidate any mirrored client cache explicitly.

- Do not start `useEffect` fetch loops for data that a Server Component can load.
- Treat client responses as untrusted input when rendering; validate or narrow before use.
- Render loading and error states for client queries with accessible status/alert roles.

## Bots and crawlers

HTML-limited bots and crawlers (for example social link previewers) need metadata in the initial HTML and receive fully
rendered HTML instead of streamed metadata; DOM-capable crawlers can receive streaming metadata. Under Cache Components,
HTML-limited bots may skip the prerendered shell but still stream the remaining page content after metadata resolves.
`htmlLimitedBots` in `next.config.ts` customizes or disables this behavior. Do not design user-facing loading UX around
bot behavior.

## Anti-patterns

- Assuming `fetch` is cached by default under Cache Components.
- Using `React.cache` as a cross-request/persistent cache.
- Sequential `await` waterfalls for independent data; use `Promise.all`/`Promise.allSettled`.
- Awaiting request data (`params`, `cookies`, `headers`) in a layout so the shell cannot prerender.
- Calling the same app's Route Handler from a Server Component.
- Wrapping every subtree in `<Suspense>` without a meaningful fallback or accessibility role.
- Fetching sensitive data in Client Components or passing secrets as props.

## Validation

- Run `next build` and confirm dynamic routes stream with a static shell rather than blocking.
- Test loading, error, empty, and success states with Suspense boundaries and `loading.tsx`.
- Verify `React.cache` deduplicates within one request and does not persist across requests.
- Check logs/dev overlay for Cache Components blocking-prerender insights and fix them at the source.
- Confirm server secrets and raw database records never appear in the client payload.

## Sources

- [Next.js fetching data](https://nextjs.org/docs/app/getting-started/fetching-data) and
  [caching](https://nextjs.org/docs/app/getting-started/caching) (accessed 2026-12-30).
- [React cache](https://react.dev/reference/react/cache) and [use](https://react.dev/reference/react/use) (accessed
  2026-12-30).
- [Next.js route segment config](https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config) and
  [htmlLimitedBots](https://nextjs.org/docs/app/api-reference/config/next-config-js/htmlLimitedBots) (accessed
  2026-12-30).
- [Next.js 16.5 release notes](https://nextjs.org/blog/next-16-5) (accessed 2026-12-30).
