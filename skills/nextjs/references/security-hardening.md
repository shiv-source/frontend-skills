# Security Hardening

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Hardening Server Actions, Route Handlers, Proxy, CSP, env boundaries, redirects, sanitization, or rate limits.
- Reviewing cookie-authenticated APIs for CSRF, IDOR, or open-redirect risk.

## Core rules

- Treat every Server Action, Route Handler, Proxy route, and page prop as a public entry point; authenticate and
  authorize near the data on every request.
- Check ownership (IDOR) with session-derived identity and owner-scoped lookups; client-supplied IDs are untrusted.
- Return DTOs with only client-needed fields; never expose raw records, secrets, or internal errors.
- Mark server-only modules with `import 'server-only'`; only `NEXT_PUBLIC_` env values are inlined into the client
  bundle. Validate required env variables at startup.

## Server Action hardening

- Server Actions are public POST endpoints; authenticate, authorize, validate, and constrain return values inside every
  action.
- Closed-over variables are encrypted into the action reference, but secrets must still not be placed in closures.
  Multi-instance self-hosting needs a shared `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`.
- Action body size defaults to 1MB; raise `experimental.serverActions.bodySizeLimit` only deliberately.
- Next.js compares the `Origin` host with `x-forwarded-host` (or `host`) for Server Actions and rejects mismatches;
  requests without `Origin` bypass the comparison. Configure `experimental.serverActions.allowedOrigins` only for
  trusted proxy/CDN hosts and match hosts exactly (including ports; `*.` covers one label, `**.` one or more). Never
  disable the check.
- Destructive actions (delete, role change, payment) warrant elevated session checks/re-authentication and loud failure
  when checks miss.
- `experimental` auth interrupts (`forbidden`/`unauthorized`) are 16.5 experimental features, not baseline guidance.

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: ['my-proxy.com', '*.my-proxy.com'],
    },
  },
}

export default nextConfig
```

## Route Handler CSRF, Origin, and open redirects

- Cookie-authenticated mutation Route Handlers need their own CSRF protection: reject missing or mismatched `Origin`/
  `Host`, use `SameSite` cookies, and consider CSRF tokens for high-risk actions. CORS wildcards must not be combined
  with credentials.
- `<Link>` may prefetch `GET` Route Handlers: keep `GET` side-effect-free and cache-safe. Per-user responses set
  `Cache-Control: private, no-store` (see the Route Handlers reference).
- Validate redirect targets with same-origin URL parsing; reject protocol-relative (`//evil.example`) and absolute
  external URLs.

```ts
// app/api/posts/[id]/route.ts
import { NextResponse } from 'next/server'

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

export async function DELETE(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const session = await getSession(request)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return new Response(null, { status: 204 })
}

async function getSession(request: Request): Promise<{ userId: string } | null> {
  void request
  return null
}
```

```ts
// app/lib/safeRedirectPath.ts
export function safeRedirectPath(next: string | null, origin: string): string {
  if (!next) return '/'
  try {
    const target = new URL(next, origin)
    return target.origin === origin ? `${target.pathname}${target.search}${target.hash}` : '/'
  } catch {
    return '/'
  }
}
```

## Rate limiting

Rate-limit sensitive actions and Route Handlers per session or IP using a shared durable store (not a per-instance
module `Map`). Return `429` with `Retry-After` when the limit is exceeded, and apply stricter limits to login,
password-reset, expensive, and mutation endpoints.

```ts
// app/lib/rateLimit.ts
export interface RateLimitResult {
  allowed: boolean
  retryAfterSeconds: number
}

export interface RateLimiter {
  consume(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult>
}

export function rateLimitResponse(result: RateLimitResult): Response {
  if (result.allowed) return Response.json({ ok: true })
  return Response.json(
    { error: 'Too many requests' },
    { status: 429, headers: { 'Retry-After': String(result.retryAfterSeconds) } },
  )
}
```

## CSP, Proxy, and sanitization

- Build a nonce-based Content Security Policy in Proxy: generate a per-request nonce, forward it through a request
  header for Server Components, and set the CSP response header. Verify Next.js scripts/styles receive the nonce and
  test the policy in production without breaking static optimization.
- Proxy runs on the Node.js runtime before routes. Use it only for optimistic checks, redirects, rewrites, headers, or
  nonce CSP — not slow data fetching or full authorization. Proxy does not transform `'use cache'` or `'use server'`,
  and `fetch` cache options do not cache responses there.
- Never pass unsanitized input to `dangerouslySetInnerHTML`; render text by default and sanitize HTML server-side with a
  maintained sanitizer (for example `sanitize-html` or DOMPurify) when rich HTML is required. React 19.3 passes
  `TrustedHTML`/`TrustedScript`/`TrustedScriptURL` through for Trusted Types policies.
- Never perform mutations or cookie writes during render. Avoid passing Server Action references or sensitive server
  data through client props. Experimental taint APIs (`experimental_taint*`) are defense-in-depth, not a substitute for
  DTO filtering, `server-only`, and authorization.

```ts
// proxy.ts
import { NextResponse, type NextRequest } from 'next/server'

export function proxy(request: NextRequest): NextResponse {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' data: https:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', csp)
  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set('Content-Security-Policy', csp)
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
```

```tsx
// components/rich-text/RichText.tsx
export function RichText({ html, sanitize }: { html: string; sanitize: (dirty: string) => string }) {
  return <div dangerouslySetInnerHTML={{ __html: sanitize(html) }} />
}
```

## Anti-patterns

- Trusting hidden form fields, client-supplied prices, roles, or owner IDs.
- Disabling Server Action origin checks or using wildcard CORS with credentials.
- Serving public source maps, logging tokens/cookies/PII, or exposing `process.env` secrets to clients.
- Building CSP only with `unsafe-inline`/wildcards instead of nonces or hashes.
- Passing unsanitized HTML to `dangerouslySetInnerHTML` or echo-ing internal errors.
- Treating Proxy as authorization or doing slow fetches in Proxy.

## Validation

- Test unauthenticated, unauthorized/IDOR, expired-session, invalid-input, and valid paths for every action and Route
  Handler.
- Confirm `server-only` imports fail client builds and client payloads contain no secrets or raw records.
- Test CSRF/Origin rejection, open-redirect rejection, rate-limit `429`/`Retry-After`, and sanitizer behavior.
- Test CSP in production; verify nonce propagation, blocked-resource reporting, and Proxy matcher coverage.
- Confirm authenticated UI streams under Suspense and is never stored in a shared cache.

## Sources

- [Next.js Server Actions](https://nextjs.org/docs/app/guides/server-actions) and
  [`serverActions` config](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions) (accessed
  2026-12-30).
- [Next.js data security](https://nextjs.org/docs/app/guides/data-security) and
  [authentication](https://nextjs.org/docs/app/guides/authentication) (accessed 2026-12-30).
- [Next.js Proxy](https://nextjs.org/docs/app/getting-started/proxy) and
  [Content Security Policy](https://nextjs.org/docs/app/guides/content-security-policy) (accessed 2026-12-30).
