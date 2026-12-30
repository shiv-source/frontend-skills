# Cache Storage, Handlers, and Migration

**Version:** Next.js 16.5.3 (App Router), `cacheComponents` + `partialPrefetching`, TypeScript 7.1.2 (strict).

## Read this when

- Choosing durable vs per-request cache storage, configuring `cacheHandlers`, or coordinating tags across instances.
- Migrating an app from the previous caching model to Cache Components.

## Storage backends

- `'use cache: remote'` stores entries in a durable shared cache via `cacheHandlers` (network round trip and platform
  cost), reusable across deployments when code, dependencies, and env inputs are unchanged.
- `'use cache: private'` shares per-request work across cache scopes without persisting across requests.
- Plain `'use cache'` defaults to in-memory storage that disappears with a serverless instance. Durable storage needs
  `'use cache: remote'`, a configured cache handler, or platform storage.
- The `fetch` Data Cache persists across deployments and serverless instances, unlike default `'use cache'` storage.
- Configure `cacheHandlers` when multiple instances must share entries or coordinate invalidation.

## `use cache` constraints

- Arguments and return values must be serializable; class instances, functions, and pass-through `children`/Server
  Actions cannot cross the cache boundary. Thrown errors cross a serialization boundary and lose custom properties.
- `'use cache: remote'` and `'use cache: private'` cannot nest inside each other (remote-in-private and
  private-in-remote are invalid). Keep a single storage mode per call chain.
- Short-lived cache profiles are excluded from prerendering: `revalidate: 0` or `expire < 5m`, and `stale < 30s` follow
  different runtime rules—verify with `cacheLife` docs before relying on them for static shells.
- Cache keys include the function identity, closure/arguments, build ID (webpack always includes it), and referenced
  environment inputs; changing captured env values invalidates entries. Import `io` from `next/cache` for request-time
  signal checks; `'use cache'` cannot be applied to a Route Handler `GET` export itself (call a cached helper instead).

## Cache handler contract

`cacheHandlers` configures backends for Cache Functions. A custom handler implements five methods: `get`, `set`,
`refreshTags`, `getExpiration`, and `updateTags`. `CacheEntry.value` is a single-use `ReadableStream<Uint8Array>` tied
to the request: consume it exactly once in `set()`, never retain the stream or its promise, handle partial
writes/errors, and return a fresh stream wrapping stored bytes from every `get()`. Next.js calls
`refreshTags`/`updateTags` for coordination; do not call them yourself. Bound in-memory entries/eviction with TTL/LRU
and tune `cacheMaxMemorySize` for self-hosted server memory limits. Tag invalidation is instance-local unless the
handler stores and queries tag timestamps across instances. See the production reference for deployment details.

## Previous-model migration

Apps without `cacheComponents` still run the previous caching model. Detect the flag and give migration-only guidance
from the official guide; never present the old model as default for new work. Do not mix `dynamic`/`revalidate`/
`fetchCache` route configs or `fetch` cache options into Cache Components apps.

## Anti-patterns

- Using default in-memory `'use cache'` storage for multi-instance traffic without a durable handler.
- Treating `React.cache` or `'use cache: private'` as a persistent cross-request cache.
- Assuming tag invalidation propagates across instances without handler coordination.

## Validation

- Test a cache handler across two instances: writes visible, tag invalidation propagates, eviction bounded, storage
  errors handled.
- Confirm `'use cache: remote'` entries survive instance restarts and `'use cache: private'` entries do not persist
  across requests.
- Verify the configured handler implements all five methods, drains each stream once, never retains streams, creates a
  fresh stream per `get()`, bounds memory/TTL, and coordinates `refreshTags`/`updateTags`.

## Sources

- [`cacheHandlers`](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers),
  [Next.js 16.4 release notes](https://nextjs.org/blog/next-16-4), and
  [`io`](https://nextjs.org/docs/app/api-reference/functions/io) (accessed 2026-12-30).
- [`use cache: remote`](https://nextjs.org/docs/app/api-reference/directives/use-cache-remote) and
  [`use cache: private`](https://nextjs.org/docs/app/api-reference/directives/use-cache-private) (accessed 2026-12-30).
- [Migrating to Cache Components](https://nextjs.org/docs/app/guides/migrating-to-cache-components),
  [`io`](https://nextjs.org/docs/app/api-reference/functions/io), and
  [`cacheMaxMemorySize`](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheMaxMemorySize) (accessed
  2026-12-30).
