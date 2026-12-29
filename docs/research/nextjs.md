# Next.js 16.5 Research

**Verified:** 2026-12-30  
**Target:** Next.js 16.5.x App Router with TypeScript.  
**Owner of:** App Router conventions, Server/Client Component boundaries,
Cache Components, Next.js navigation and prefetching, Server Actions and Route
Handlers integration, Proxy, metadata, and Next.js build/runtime behavior.

Pages Router recipes are out of scope for current guidance. They remain useful
only as upgrade notes.

## Version and platform requirements

- Current stable: **Next.js 16.5.3**; 16.5 released 2026-12-02.
- Node.js **20.9.0 or newer**.
- TypeScript 5.1 or newer; TypeScript 7.1 is current and can be used for
  `next build` checking in 16.3+.
- Modern browsers only: Chrome/Edge/Firefox 111+ and Safari 16.4+.
- App Router uses React canary features built into Next.js and tracks the
  current React 19 line. Next.js 16.4 shipped React 19.3 features.
- Turbopack is the default bundler and is used for development and production.
  Webpack is deprecated; Next.js 17 is announced to remove webpack in early
  2027. Next.js 16 LTS support is extended through late 2028.

## Architecture the skill must teach

### Server first, client at the leaf

- Layouts and pages are Server Components by default.
- Server Components render to the RSC Payload; Client Components and the RSC
  Payload are used to prerender HTML. On navigation, the client uses the RSC
  Payload and renders Client Components without server-rendered HTML.
- Add `'use client'` only at the smallest interactive boundary. Once a module
  is a Client Component, its imports and directly rendered components join the
  client module graph.
- Props passed from Server to Client Components must be serializable and should
  contain only the fields the client needs.
- Server Components can be passed into Client Components as `children` or props
  to interleave server-rendered UI.
- Context providers must be Client Components. Render providers as deep as
  possible so static Server Component subtrees remain optimizable.
- Enforce environment boundaries with `server-only` and `client-only`. Only
  `NEXT_PUBLIC_` variables are exposed to the browser; treat all client props
  as public.
- A third-party component that uses client-only features needs a local
  `'use client'` wrapper when imported from a Server Component.

### Async request data

- `params`, `searchParams`, `cookies()`, `headers()`, and `draftMode()` are
  asynchronous. Await them; synchronous access was removed in Next.js 16.
- With Cache Components, request-time access (`cookies`, `headers`, `params`,
  `searchParams`) outside a cache scope must be isolated in a component wrapped
  in `<Suspense>`. This keeps the route shell static while dynamic data streams.
- Awaiting request data at the top of a layout or page blocks the shell. Push
  the dynamic read into a leaf component under Suspense.
- `generateStaticParams` must return at least one real param when Cache
  Components is enabled; returning `[]` errors.
- `params` for dynamic routes are Promises. For unlisted paths, await them in a
  Suspense boundary so a shell can be prerendered.
- Client hooks such as `usePathname`, `useParams`, and `useSelectedLayoutSegment`
  may suspend when the route pathname is not known; `useSearchParams` always
  needs a Suspense boundary under Cache Components.

## Cache Components

**Status:** recommended for every Next.js app since 16.4; enabled by default for
new apps created with `create-next-app`. It becomes the default model in
Next.js 17. Existing apps without the flag can keep the previous model, but new
work should use Cache Components.

Enable with:

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
}

export default nextConfig
```

Partial Prefetching is part of the model and uses the `partialPrefetching`
configuration where enabled separately.

### Core semantics

- Nothing is implicitly cached. Fetch and database work run at request time
  unless placed inside an explicit cache scope.
- `'use cache'` marks a function, component, or page scope as cacheable. Its
  cache key is derived from the function and arguments.
- `cacheLife(...)` sets the lifetime; `cacheTag(...)` adds invalidation tags.
- `'use cache: remote'` uses durable remote storage. In 16.5 it can reuse cache
  entries across deployments when the function, its dependencies, and the
  environment values it reads are unchanged.
- `'use cache: private'` is for per-request data that must still share work
  across cache scopes; its results are not stored across production requests.
- Plain `'use cache'` defaults to in-memory storage, which disappears when a
  serverless instance is destroyed. Durable storage requires remote cache or a
  cache handler.
- The `fetch` Data Cache persists across deployments and serverless instances.
  This differs from default in-memory `'use cache'` storage.
- `generateMetadata` and `generateViewport` follow the same cache rules. Cache
  external data inside them, or make the page's dynamic dependency explicit.

### Removing old route-level caching controls

When Cache Components is enabled, these route segment configs error or are
unsupported:

- `dynamic`
- `revalidate`
- `fetchCache`
- `dynamicParams`
- `runtime`
- `experimental_ppr`

`fetch` options such as `cache`, `next.revalidate`, and `next.tags` are not the
Cache Components control surface. Move caching into a `'use cache'` function and
use `cacheLife`/`cacheTag`. `unstable_cache` and `React.cache` still work; migrate
them only when convenient. `React.cache` is render-pass deduplication, not a
server cache, and cache function scopes have separate React cache scopes.

### Invalidation and refresh

| API | Contract |
| --- | --- |
| `updateTag(tag)` | Server Action only; expires the tag and reads fresh data immediately for read-your-writes. |
| `revalidateTag(tag, profile)` | Stale-while-revalidate. The cacheLife profile argument is required; use in Server Actions and Route Handlers. |
| `revalidatePath(path)` | Invalidates by path; unchanged semantics. |
| `refresh()` | Server Action only; refreshes uncached data without touching cache. |
| `router.refresh()` | Client-side refresh of the current route. |

### Static guarantees and incremental adoption

- `ensureStatic = 'navigation' | 'prefetch' | 'shell'` fails the build if
  request-time work enters a route region expected to be static.
- During migration, `instant = false` marks a segment allowed to block, letting
  the app build while routes are converted one at a time.
- `instant = false` does not opt out of synchronous I/O errors for `Date.now()`,
  `Math.random()`, or crypto APIs. Wrap them in Suspense and await `io()`, or
  cache the value.
- Cache Components requires the Node.js runtime and does not support the edge
  runtime segment config.

## Navigation, prefetching, and preserved UI

- Next.js 16's prefetch cache is incremental: shared layouts are deduplicated,
  requests are cancelled when links leave the viewport, and invalidation
  triggers re-prefetching.
- Partial Prefetching lets Next.js extract reusable loading shells from routes
  and prefetch as much or as little content as a link requests.
- `navigation()` defers runtime work until an actual navigation; it excludes
  data from a prefetch. `prefetch()` excludes content until an explicit prefetch
  or navigation.
- `<Link prefetch="navigation">` (16.5) prefetches all cached content for an
  important link, including content normally deferred by `navigation()`.
- Cache Components preserve component state across navigations using React's
  `<Activity>`. Effects clean up and re-run, but `useState`, form values, and
  scroll position can persist. Close menus/dialogs and reset forms explicitly
  when old unmount behavior was relied on.
- Instant Insights and the Navigation Inspector surface navigations that are
  not instant. `@next/playwright`'s `instant()` helper asserts what must be
  visible without waiting for network.
- Prefetching is disabled in development, so use the Navigation Inspector or
  instant test helper rather than judging production prefetch behavior from
  dev clicks.

## Mutations, route handlers, Proxy, and security

- Server Actions are public entry points. Validate and authorize every action
  inside the action, near the data. Client-side hiding is not authorization.
- Route Handlers are public HTTP endpoints. Authenticate and authorize each
  handler and return correct status codes.
- Recommended authorization architecture: a server-only Data Access Layer
  (DAL) that verifies the session and centralizes data access, plus DTOs that
  return only safe fields. Use `React.cache` for per-render deduplication.
- Do not rely on layouts for authorization. Layouts do not re-render on every
  navigation and do not prevent nested segments or parallel slots from
  rendering.
- `proxy.ts` (formerly `middleware.ts`) runs before a request is completed and
  runs on the Node.js runtime. It is useful for redirects, rewrites, and header
  changes. It is not a full authorization or session-management layer; perform
  only optimistic checks there and enforce real authorization near the data.
- `use cache` and `use server` have no effect inside Proxy. Fetch cache options
  do not cache responses there.
- Auth libraries are preferable to custom session cryptography. If sessions
  are hand-built, cookies must be server-set with `HttpOnly`, `Secure`,
  `SameSite`, expiry, and path; payloads should contain minimal identifiers,
  not PII.
- Cache Components introduces specific auth patterns: reading a session makes
  the subtree request-bound and requires Suspense; see the dedicated Next.js
  authentication-with-Cache-Components guide when authoring examples.

## Build, tooling, and current APIs

- Turbopack is the default. Use `next build --analyze` (16.5) to generate a
  bundle report from the production build. `next analyze` and the Turbopack
  Bundle Analyzer support route-level analysis and diffs.
- Request Insights (`experimental.requestInsights`) shows where App Router
  requests spend time: compilation, module loading, data fetching, and
  rendering.
- `catchError` from `next/error` creates a custom error boundary that preserves
  `notFound`/`redirect` behavior and exposes `retry()` to re-render Server
  Components (16.3).
- `next/root-params` gives Server Components access to root dynamic params
  (16.3).
- Next.js 16.3+ writes a version-matched `AGENTS.md` block pointing to bundled
  docs in `node_modules/next/dist/docs/`. Prefer those docs for installed-version
  specifics.
- Next.js 16+ exposes a dev MCP endpoint at `/_next/mcp`. `next-devtools-mcp`
  exposes error, log, route, metadata, compile, and request-insight tools to
  coding agents. See [debugging.md](debugging.md).
- `next/image` defaults changed in 16: `qualities` defaults to `[75]`,
  `minimumCacheTTL` to 4 hours, `imageSizes` drops 16, local query-string images
  require `images.localPatterns`, local IP optimization is blocked by default,
  and redirects are capped at 3. `images.remotePatterns` replaces
  `images.domains`.
- Experimental in 16.5 and not baseline: Go Route Handlers (`route.go`),
  Go Proxy (`proxy.go`), `experimental.useOffline`, and
  `experimental.imgOptSafeMode`.

## Scope boundaries and traps

- **Do not teach:** Pages Router `getServerSideProps` patterns, `middleware.ts`
  as the default, synchronous request APIs, `dynamic = 'force-dynamic'` as a
  caching switch, or `next lint`.
- **Do not copy Redux's Next.js guide verbatim.** Its `dynamic = 'force-dynamic'`
  example errors under Cache Components.
- **Do not use RTK Query on the server.** Redux's current Next.js guidance uses
  Server Components for server data and RTK Query for client data only.
- **React fundamentals stay in React.** This skill covers framework integration
  (boundaries, async request APIs, caching, routing), not hooks or component
  design from scratch.
- **Do not read secrets in Client Components.** Anything passed to a Client
  Component is serialized into the RSC Payload and is public.

## Sources

- [Next.js docs](https://nextjs.org/docs),
  [Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components),
  and [Proxy](https://nextjs.org/docs/app/getting-started/proxy) (accessed
  2026-12-30).
- [Migrating to Cache Components](https://nextjs.org/docs/app/guides/migrating-to-cache-components)
  (accessed 2026-12-30).
- [Next.js 16](https://nextjs.org/blog/next-16),
  [Next.js 16.3](https://nextjs.org/blog/next-16-3),
  [Next.js 16.4](https://nextjs.org/blog/next-16-4), and
  [Next.js 16.5](https://nextjs.org/blog/next-16-5) (accessed 2026-12-30).
- [Authentication](https://nextjs.org/docs/app/guides/authentication) and
  [Connecting coding agents to the Next.js MCP server](https://nextjs.org/docs/app/guides/mcp)
  (accessed 2026-12-30).
- [Deprecating webpack support](https://nextjs.org/blog/deprecating-webpack-support-as-nextjs-moves-to-turbopack)
  (accessed 2026-12-30).
