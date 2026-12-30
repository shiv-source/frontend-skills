# Streaming and Suspense Patterns

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Deciding between a route-level `loading.tsx` and component-level `<Suspense>` boundaries.
- Passing promises to `use()`, handling URL-hook Suspense, keeping fallbacks accessible, or streaming through proxies.

## Route vs component boundaries

- `loading.tsx` wraps the route segment in a Suspense boundary and streams an instant loading UI for the whole segment;
  it is convenient for initial route loads but does not let sibling content render earlier inside the same segment.
- Prefer component-level `<Suspense>` boundaries around independent slow widgets so fast shell content streams first and
  each region has its own fallback/error boundary. Use `loading.tsx` for the route-level baseline and compose nested
  boundaries inside it.
- Put data access as low as possible in the tree (push async/dynamic work down) so the static shell is not blocked by a
  single slow fetch. Keep layouts static and avoid awaiting request data at the top of a shared layout.
- With Cache Components, request-time data must sit inside `<Suspense>`; an uncached `cookies()`/`headers()`/`io()` read
  outside Suspense blocks the shell or fails validation. `loading.tsx` alone does not satisfy an arbitrary nested
  component's suspense requirement.
- Status codes: streaming can start a `200` shell before a later `notFound()`/error renders; do not rely on post-shell
  errors to change status codes. Validate route params/access before streaming when the HTTP status must be
  authoritative.

```tsx
// app/products/[id]/_components/ProductReviews.tsx
import { Suspense, use } from 'react'

interface Review {
  id: string
  text: string
}

async function loadReviews(id: string): Promise<readonly Review[]> {
  void id
  return []
}

function Reviews({ reviews }: { reviews: Promise<readonly Review[]> }) {
  const items = use(reviews)
  return (
    <ul>
      {items.map((review) => (
        <li key={review.id}>{review.text}</li>
      ))}
    </ul>
  )
}

export function ProductReviews({ id }: { id: string }) {
  // Start the promise during render once; pass it to a use() consumer inside Suspense.
  const reviews = loadReviews(id)
  return (
    <Suspense fallback={<p role="status">Loading reviews...</p>}>
      <Reviews reviews={reviews} />
    </Suspense>
  )
}
```

## Passing promises to `use()`

- Create and cache promises outside render (or in a Server Component/loader) and pass stable promises to Client
  Components that call `use()` inside Suspense. Do not create a new promise during every render; that replays Suspense.
- Wrap the `use()` consumer in an error boundary for rejected promises; validate untrusted JSON before resolving.
- URL hooks (`useSearchParams`, `usePathname`, `useParams`, `useSelectedLayoutSegment(s)`) can suspend under Cache
  Components, especially in shared layouts; wrap those consumers in `<Suspense>` (see the navigation traps reference).

## Route Handler streaming example

```ts
// app/api/events/route.ts
export async function GET(request: Request): Promise<Response> {
  const encoder = new TextEncoder()
  const listener = new AbortController()
  let timer: ReturnType<typeof setInterval> | undefined
  let closed = false

  function stop(): void {
    if (closed) return
    closed = true
    if (timer !== undefined) clearInterval(timer)
    listener.abort()
  }

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      timer = setInterval(() => {
        if (!closed) controller.enqueue(encoder.encode(`data: ${Date.now()}\n\n`))
      }, 1000)
      request.signal.addEventListener(
        'abort',
        () => {
          if (closed) return
          stop()
          controller.close()
        },
        { once: true, signal: listener.signal },
      )
    },
    cancel() {
      stop()
    },
  })
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no',
    },
  })
}
```

## Accessible fallbacks and proxy streaming

- Fallbacks should be meaningful, stable in size, and announced appropriately (`role="status"` for loading progress);
  avoid flashing spinners that hide layout or keyboard focus. Keep layout dimensions stable to prevent CLS.
- Do not put focusable controls inside a fallback that disappears on reveal; focus should stay on meaningful content.
- Reverse proxies/CDNs must not buffer streamed responses; flush chunks and avoid compression buffering. Route Handler
  streams should set `Cache-Control: no-store`/`X-Accel-Buffering: no` and clean up timers on abort/cancel.
- Test streaming with a real HTTP client behind the proxy and use `@next/playwright` `instant()` to assert what appears
  immediately before dynamic content settles.

## Anti-patterns

- Blocking the entire route with one top-level await when independent widgets could stream separately.
- Creating promises inside render without caching; omitting error boundaries around `use()` consumers.
- Reading URL hooks in shared layouts without Suspense, or putting interactive controls in short-lived fallbacks.
- Assuming a post-shell `notFound()` changes the already-sent `200` status or that proxies stream by default.

## Validation

- Test the initial shell and each Suspense region with network throttling; confirm fallback accessibility and no layout
  shift/replay warnings.
- Build with Cache Components and confirm no blocking-prerender validation errors remain; verify status codes for
  missing resources.
- Run `tsc --noEmit` and Playwright `instant()` tests against a production build with real proxy behavior.

## Sources

- [Next.js loading UI and streaming](https://nextjs.org/docs/app/getting-started/linking-and-navigating) and
  [Loading file convention](https://nextjs.org/docs/app/api-reference/file-conventions/loading) (accessed 2026-12-30).
- [React Suspense](https://react.dev/reference/react/Suspense) and [`use`](https://react.dev/reference/react/use)
  (accessed 2026-12-30).
- [Migrating to Cache Components](https://nextjs.org/docs/app/guides/migrating-to-cache-components) (accessed
  2026-12-30).
- [Next.js Route Handlers streaming](https://nextjs.org/docs/app/api-reference/file-conventions/route) (accessed
  2026-12-30).
