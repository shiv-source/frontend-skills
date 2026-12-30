# Production and Deployment

**Version:** Next.js 16.5.3 (App Router), Node.js ≥ 20.9.0, TypeScript 7.1.2 (strict).

## Read this when

- Deploying or self-hosting Next.js 16.5, configuring cache handlers, `after()`, instrumentation, or CDN behavior.
- Reviewing static export limits, multi-instance invalidation, or version-skew protection.

## Build and runtime model

- `next build` uses Turbopack by default for production builds; webpack is deprecated and planned for removal in
  Next.js 17.
- `next start` runs the Node.js server. `output: "standalone"` produces a minimal self-contained server bundle for
  Docker/smaller images; trace required files and keep `public/` and `.next/static` available.
- Static export (`output: "export"`) cannot support Route Handlers, Proxy, Server Actions, image optimization (unless
  configured with a loader), cookies/headers, Cache Components, or dynamic server rendering; use it only for fully
  static sites.
- Platform adapters and deployment quickstarts are out of scope; verify platform support for Cache Components,
  streaming, and cache handlers first.

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  cacheComponents: true,
  partialPrefetching: true,
  deploymentId: process.env.DEPLOYMENT_ID,
}

export default nextConfig
```

## Self-hosting and cache handlers

- Put your Node server behind a reverse proxy/CDN and rate limiting. Never buffer streamed responses in a proxy;
  streaming and Suspense rely on incremental delivery.
- Configure environment variables on the server; only `NEXT_PUBLIC_` values are inlined at build time. Validate required
  env vars at startup.
- Default `'use cache'` is in-memory per instance; for multi-instance traffic use `'use cache: remote'`,
  `cacheHandlers`, or platform durable storage (see the cache storage reference). Tag invalidation is instance-local
  unless the handler coordinates tags.
- Set a stable shared `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` across instances so encrypted Server Action references and
  closures stay valid during rolling deployments and multi-instance serving.
- Version skew: configure `generateBuildId`/`deploymentId` and ensure HTML, RSC payloads, and client assets come from
  compatible builds; use CDN/cache headers that do not mix old HTML with new chunks.

## `after()`, graceful shutdown, and instrumentation

- `after()` schedules work after a response finishes (logging, analytics, cache warming) on self-hosted `next start`; it
  is best-effort, not a durable job queue — use a real queue for critical work.
- Graceful shutdown: handle `SIGINT`/`SIGTERM`, stop accepting connections, and drain in-flight requests and `after()`
  callbacks before exit.
- `instrumentation.ts` exports `register()` (once per server instance) and `onRequestError` (typed as
  `Instrumentation.onRequestError` from `next`); log `digest` and route context. `instrumentation-client.ts` covers
  client register/monitoring; redact data from traces/metrics and never log tokens, cookies, or PII.
- Inside Server Components, `after()` callbacks cannot read `cookies()`/`headers()`; read them before scheduling and
  close over safe values. On serverless hosts, Next.js maps `after()` to the platform's `waitUntil` contract—verify the
  platform supports it before relying on post-response work.
- Self-hosted `next start --keepAliveTimeout <ms>` tunes idle connections behind proxies; align it with proxy timeouts.
  Server Action IDs rotate across deployments: stale clients can receive "Failed to find Server Action"; deploy
  compatibly and show a reload/retry UX. Bound self-hosted in-memory caches with `cacheMaxMemorySize` and monitor
  memory/eviction; keep production source maps private or uploaded to the error monitor.

```ts
// lib/telemetry.ts
export function setupTelemetry(): void {}
```

```ts
// instrumentation.ts
import type { Instrumentation } from 'next'

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { setupTelemetry } = await import('./lib/telemetry')
    setupTelemetry()
  }
}

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const message = error instanceof Error ? error.message : 'Unknown error'
  const digest =
    typeof error === 'object' && error !== null && 'digest' in error && typeof error.digest === 'string'
      ? error.digest
      : undefined
  console.error('[request-error]', {
    message,
    digest,
    path: request.path,
    method: request.method,
    routerKind: context.routerKind,
    routePath: context.routePath,
    routeType: context.routeType,
  })
}
```

```ts
// app/api/audit/route.ts
import { after } from 'next/server'

interface AuditEvent {
  action: string
  resourceId: string
}

declare function getSession(request: Request): Promise<{ userId: string } | null>
declare function checkRateLimit(key: string): Promise<{ allowed: boolean; retryAfterSeconds: number }>
declare function recordAuditEvent(event: AuditEvent & { userId: string }): void

function parseAuditEvent(value: unknown): AuditEvent | null {
  if (typeof value !== 'object' || value === null) return null
  const record = value as Record<string, unknown>
  return typeof record.action === 'string' && typeof record.resourceId === 'string'
    ? { action: record.action, resourceId: record.resourceId }
    : null
}

export async function POST(request: Request): Promise<Response> {
  const session = await getSession(request)
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }
  const event = parseAuditEvent(raw)
  if (!event) return Response.json({ error: 'Invalid payload' }, { status: 400 })

  const limit = await checkRateLimit(`audit:${session.userId}`)
  if (!limit.allowed) {
    return Response.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    )
  }

  after(() => recordAuditEvent({ ...event, userId: session.userId }))
  return Response.json({ accepted: true }, { status: 202 })
}
```

Validate `request.json()` as `unknown` with a schema, return `400` on malformed input, authenticate/rate-limit the
endpoint, and type the `after()` payload.

## CDN, caching, and preview

- Static assets (`.next/static`) are cacheable with long-lived immutable headers; dynamic responses stream — cache only
  static/cached content and never per-user responses.
- Draft Mode and preview flows require authenticated server access, secure cookies, and no authorization bypass.
- Log structured fields (route, release/deployment ID, request ID), redact secrets, and correlate client/server errors
  with `deploymentId`/build ID.

## Anti-patterns

- Buffering streams in proxies/CDNs; in-memory `'use cache'` for multi-instance without durable handlers; assuming tag
  invalidation propagates across instances; per-instance Server Action encryption keys.
- Critical work in `after()`; static export with server features; public source maps or secrets/PII in logs; dropping
  in-flight requests on deploy.

## Validation

- Run `next build && next start`; verify streaming behind the proxy, cache handler cross-instance behavior, graceful
  shutdown on `SIGTERM`, Server Actions across restarts with the shared key, sanitized `onRequestError`/`register()`,
  and the standalone image contents/startup.

## Sources

- [Next.js deploying](https://nextjs.org/docs/app/getting-started/deploying) and
  [self-hosting guide](https://nextjs.org/docs/app/guides/self-hosting) (accessed 2026-12-30).
- [`output`](https://nextjs.org/docs/app/api-reference/config/next-config-js/output),
  [`cacheHandlers`](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers), and
  [`deploymentId`](https://nextjs.org/docs/app/api-reference/config/next-config-js/deploymentId) (accessed 2026-12-30).
- [`after`](https://nextjs.org/docs/app/api-reference/functions/after) and
  [instrumentation](https://nextjs.org/docs/app/guides/instrumentation) (accessed 2026-12-30).
- [Next.js static exports](https://nextjs.org/docs/app/guides/static-exports) and
  [Next.js 16 release notes](https://nextjs.org/blog/next-16) (accessed 2026-12-30).
- [Next.js production checklist](https://nextjs.org/docs/app/guides/production-checklist),
  [`cacheMaxMemorySize`](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheMaxMemorySize), and
  [Next.js CLI `--keepAliveTimeout`](https://nextjs.org/docs/app/api-reference/cli/next) (accessed 2026-12-30).
