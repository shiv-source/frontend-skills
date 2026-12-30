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
- Static export (`output: "export"`) cannot support server-only features: Route Handlers, Proxy, Server Actions, image
  optimization (unless configured with a loader), cookies/headers, Cache Components, and dynamic server rendering. Use
  it only for fully static sites.
- Platform adapters and deployment quickstarts are out of scope; verify the platform's support for Cache Components,
  streaming, and cache handlers before relying on Next.js features.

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
- Default `'use cache'` storage is in-memory per instance. For multi-instance deployments use `'use cache: remote'`,
  `cacheHandlers`, or platform-provided durable storage. A custom cache handler must serialize Next.js entry shapes,
  bound memory/eviction, index tags, handle storage errors, and coordinate tag invalidation across instances
  (`refreshTags`).
- Tag invalidation (`updateTag`/`revalidateTag`) is instance-local unless the handler coordinates tags. Call
  `refreshTags`/implement distributed tag coordination as documented for `cacheHandlers`.
- Set a stable shared `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` across instances so encrypted Server Action references and
  closures stay valid during rolling deployments and multi-instance serving.
- Version skew: configure `generateBuildId`/`deploymentId` and ensure HTML, RSC payloads, and client assets come from
  compatible builds; use CDN/cache headers that do not mix old HTML with new chunks.

## `after()`, graceful shutdown, and instrumentation

- `after()` schedules work after a response finishes (logging, analytics, cache warming, side effects). It is supported
  by self-hosted `next start` and is best-effort — not a durable background-job queue. Use a real job queue/durable
  system for critical work.
- Graceful shutdown: handle `SIGINT`/`SIGTERM`, stop accepting new connections, and drain in-flight requests and
  `after()` callbacks before exit.
- `instrumentation.ts` exports `register()` (runs once per server instance) and `onRequestError` (typed as
  `Instrumentation.onRequestError` from `next`) for server error reporting; include the error `digest` and route context
  for correlation. `instrumentation-client.ts` covers client instrumentation. OpenTelemetry integration handles server
  traces/metrics; redact sensitive data and avoid logging tokens, cookies, passwords, or PII.
- Monitor memory usage and cache sizes; bound eviction on in-memory caches to avoid OOM under traffic.
- Prefer production source maps for server error reporting; handle them carefully so they are not publicly served if
  they reveal source.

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

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json()
  after(() => recordAuditEvent(body))
  return Response.json({ accepted: true }, { status: 202 })
}

function recordAuditEvent(event: unknown): void {
  void event
}
```

## CDN, caching, and preview

- Static assets (`.next/static`) are cacheable with long-lived immutable headers. Dynamic App Router responses stream;
  configure CDN caching only for content that is actually static/cached and never cache per-user responses.
- Draft Mode and preview flows must require authenticated server access, set secure cookies, and never bypass
  authorization or expose secrets.
- Log with structured fields (route, release/deployment ID, request ID) and redact secrets; correlate server and client
  errors with `deploymentId`/build ID.

## Anti-patterns

- Buffering streaming responses in a reverse proxy or CDN, breaking Suspense streaming.
- Using in-memory `'use cache'` storage for multi-instance traffic without a durable cache handler.
- Assuming `revalidateTag` invalidation propagates across instances without tag coordination.
- Generating per-instance Server Action encryption keys in multi-instance deployments.
- Relying on `after()` for critical durable jobs or long-running work that survives shutdown.
- Static export for apps that need Server Actions, Route Handlers, Proxy, or Cache Components.
- Serving production source maps publicly or logging secrets/PII.
- Disabling graceful shutdown and dropping in-flight requests on deploy.

## Validation

- Run `next build && next start` and verify streaming with a real HTTP client; confirm proxies are not buffering.
- Test cache handler behavior across two instances: writes visible, tag invalidation propagates (`refreshTags`),
  eviction bounded, storage failures handled.
- Test graceful shutdown: send `SIGTERM` during an in-flight request and confirm completion.
- Verify Server Actions across instances after a rolling restart with a shared encryption key.
- Check `instrumentation.ts` `register()` runs once and `onRequestError` reports sanitized errors.
- Validate `output: "standalone"` image contains required assets and starts successfully.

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
- [Next.js production checklist](https://nextjs.org/docs/app/guides/production-checklist) (accessed 2026-12-30).
