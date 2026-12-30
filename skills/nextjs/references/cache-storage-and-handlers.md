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

## Multi-instance caches and handlers

`cacheHandlers` configures backends for Cache Functions. A custom handler must store entries where every instance can
reach them, serialize Next.js entry shapes, bound memory/eviction, index tags, handle storage errors, and coordinate tag
invalidation across instances (`refreshTags`). Tag invalidation is instance-local unless the handler coordinates tags.
Prefer durable external storage and bounded eviction; see the production reference for deployment details.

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
- Verify the configured handler serializes Next.js entry shapes and coordinates `refreshTags`.

## Sources

- [`cacheHandlers`](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers) (accessed
  2026-12-30).
- [`use cache: remote`](https://nextjs.org/docs/app/api-reference/directives/use-cache-remote) and
  [`use cache: private`](https://nextjs.org/docs/app/api-reference/directives/use-cache-private) (accessed 2026-12-30).
- [Migrating to Cache Components](https://nextjs.org/docs/app/guides/migrating-to-cache-components) (accessed
  2026-12-30).
