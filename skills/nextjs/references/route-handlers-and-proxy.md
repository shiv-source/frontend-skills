# Route Handlers and Proxy

**Version:** Next.js 16.5.3 (App Router), TypeScript 7.1.2 (strict).

## Read this when

- Creating HTTP endpoints with `route.ts`, webhooks, streaming responses, or CORS handling.
- Using `proxy.ts` for redirects, rewrites, headers, or optimistic auth checks.

## Route Handlers

`route.ts` files under `app/` create public HTTP endpoints using the Web `Request` and `Response` APIs. A `route.ts`
cannot share a route segment with `page.tsx`. Supported methods are `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, and
`OPTIONS`; unsupported methods return `405`.

- Treat every handler as a public endpoint: authenticate and authorize each method, validate input as `unknown`, and
  constrain responses to safe fields.
- Do not call a Route Handler from a Server Component to fetch the same app's data; call the data source directly.
- Not cached by default. Without Cache Components, opt in for `GET` only with `export const dynamic = 'force-static'`.
  With Cache Components, the `dynamic` export is unsupported: `GET` handlers are request-time by default and prerendered
  when they use no uncached/runtime data, or when the handler calls a `'use cache'` helper — the directive cannot be
  applied to the `GET` export itself.
- Per-user or cookie-authenticated responses set `Cache-Control: private, no-store` (plus `Vary` where needed). `<Link>`
  can prefetch `GET` handlers, so `GET` must be side-effect-free and cache-safe.
- Use async `params` and `cookies()`/`headers()`; `RouteContext<'/path'>` types the context. Return correct status codes
  and `Content-Type`; use `NextResponse.json`/`Response.json` for JSON.

```ts
// app/api/items/route.ts
import { cacheLife } from 'next/cache'

declare const db: { items: { list(): Promise<readonly { id: string }[]> } }

async function listItems(): Promise<readonly { id: string }[]> {
  'use cache'
  cacheLife('hours')
  return db.items.list()
}

export async function GET(): Promise<Response> {
  return Response.json({ items: await listItems() })
}
```

- Streaming: return a `ReadableStream` response with `Cache-Control: no-store` for sensitive/per-request streams; abort
  work on `request.signal` and clear timers/listeners in abort and `cancel()`.
- Webhooks: verify signatures/secrets before parsing payloads, read raw bodies when signature checks require them, and
  respond idempotently.
- CORS: handle `OPTIONS` preflight and set explicit `Access-Control-Allow-*` headers; avoid wildcard origins with
  credentials.
- Redirects: use `NextResponse.redirect` or `redirect()` from `next/navigation` where appropriate; set `Location` for
  3xx.

```ts
// app/api/items/[id]/route.ts
import { NextResponse } from 'next/server'

export async function GET(request: Request, context: RouteContext<'/api/items/[id]'>): Promise<Response> {
  const session = await getSession(request)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await context.params
  const item = await findItemForOwner(id, session.userId)
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ item }, { status: 200, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function DELETE(request: Request, context: RouteContext<'/api/items/[id]'>): Promise<Response> {
  const session = await getSession(request)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await context.params
  const deleted = await deleteItemForOwner(id, session.userId)
  if (!deleted) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } })
}

async function getSession(request: Request): Promise<{ userId: string } | null> {
  void request
  return null
}
async function findItemForOwner(id: string, userId: string): Promise<{ id: string } | null> {
  void id
  void userId
  return null
}
async function deleteItemForOwner(id: string, userId: string): Promise<boolean> {
  void id
  void userId
  return false
}
```

```ts
// app/api/webhooks/payments/route.ts
import { createHmac, timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'

const secret = process.env.PAYMENT_WEBHOOK_SECRET

export async function POST(request: Request): Promise<Response> {
  if (!secret) return NextResponse.json({ error: 'Webhook not configured' }, { status: 500 })
  const signature = request.headers.get('x-signature') ?? ''
  const rawBody = await request.text()
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex')
  // Compare equal-length buffers in constant time; reject missing/invalid signatures.
  const valid = signature.length === expected.length && timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  if (!valid) return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })

  let payload: unknown
  try {
    payload = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }
  const id = typeof payload === 'object' && payload !== null && 'id' in payload ? payload.id : undefined
  if (typeof id !== 'string' || id.length === 0) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  }
  // Deduplicate by provider event id before applying side effects.
  return NextResponse.json({ received: true }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
}
```

## Proxy

`proxy.ts` (formerly `middleware.ts`) runs before a request completes on the **Node.js runtime** by default. `runtime`
cannot be configured in Proxy and throws if set. Only one Proxy file is supported per project.

```ts
// proxy.ts
import { NextResponse, type NextRequest } from 'next/server'

export function proxy(request: NextRequest): NextResponse {
  const token = request.cookies.get('session')?.value
  if (!token && request.nextUrl.pathname.startsWith('/account')) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  const response = NextResponse.next()
  response.headers.set('x-request-id', crypto.randomUUID())
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
```

- Matcher: without it, Proxy runs on every request (including static/image/public assets); use constant matcher values
  that exclude them (dynamic matcher values are ignored).
- Order: config headers → redirects → Proxy → `beforeFiles` rewrites → filesystem routes → `afterFiles` → dynamic routes
  → fallback rewrites.
- Proxy is not for slow data/session authorization: use optimistic checks only and authorize near the data.
  `'use cache'` and `'use server'` have no effect there; fetch cache options do not cache in Proxy. CSP/security headers
  work, but verify caching/static behavior (see security hardening reference).

## Anti-patterns

- Using `middleware.ts` as current, running Proxy without `matcher`, or expecting edge runtime by default.
- Treating Proxy as authorization, doing slow fetches there, or using `export const dynamic` with Cache Components.
- Returning raw rows/errors, calling `redirect()` then returning, or skipping auth/webhook signature checks.

## Validation

- Test handlers with real `Request` objects (valid/unauth/IDOR/invalid body/missing) and assert status/shape; test
  streaming abort cleanup and webhook signature/idempotency paths.
- Verify `matcher` for static/public paths; confirm Proxy does no blocking data fetching.
- Typecheck with `RouteContext<'/route'>` and `npx tsc --noEmit`.

## Sources

- [Next.js Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers) and
  [`route.ts`](https://nextjs.org/docs/app/api-reference/file-conventions/route) (accessed 2026-12-30).
- [Next.js Proxy](https://nextjs.org/docs/app/getting-started/proxy) and
  [Proxy file convention](https://nextjs.org/docs/app/api-reference/file-conventions/proxy) (accessed 2026-12-30).
- [NextResponse](https://nextjs.org/docs/app/api-reference/functions/next-response) and
  [NextRequest](https://nextjs.org/docs/app/api-reference/functions/next-request) (accessed 2026-12-30).
- [`use cache`](https://nextjs.org/docs/app/api-reference/directives/use-cache) (accessed 2026-12-30).
- [Next.js 16 release notes](https://nextjs.org/blog/next-16) (accessed 2026-12-30).
