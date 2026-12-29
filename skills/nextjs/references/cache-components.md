# Cache Components

**Version:** Next.js 16.5.3 (App Router), `cacheComponents` + `partialPrefetching`, TypeScript 7.1.2 (strict).

## Read this when

- Enabling Cache Components, writing `'use cache'` scopes, choosing `cacheLife`/`cacheTag`, or invalidating data.
- Isolating request-time data under Suspense, configuring cache handlers, or migrating from the previous model.

## Enablement

Cache Components is the recommended model for current Next.js 16.5 apps and is enabled by default in new
`create-next-app` projects. Enable it explicitly with **both** flags:

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
}

export default nextConfig
```

- Leaving `partialPrefetching` unset logs a warning (the first Cache Components release predated Partial Prefetching).
  Set it explicitly. `partialPrefetching: false` is **only** for migrating an app that adopted Cache Components before
  Partial Prefetching; both options will be enabled everywhere and removed in the next major release.
- Cache Components requires the Node.js runtime and does not support the `runtime` segment config. With it enabled,
  `dynamic`, `revalidate`, `fetchCache`, `dynamicParams`, `runtime`, and `experimental_ppr` error or are unsupported —
  do not mix them in.
- Apps without `cacheComponents` still run the previous caching model. Detect the flag and give migration-only guidance
  from the official guide; never present the old model as default for new work.

## Core semantics

Nothing is implicitly cached. Fetch and database work run at request time unless inside an explicit cache scope.

- `'use cache'` marks a file, component, or function cacheable; it must be async. Its cache key derives from the
  function and arguments.
- `cacheLife(profile)` sets the lifetime and `cacheTag('tag', ...)` adds invalidation tags. Put `cacheLife` in the same
  function where caching is defined, in every `'use cache'` scope.
- `'use cache: remote'` stores entries in a durable shared cache via `cacheHandlers` (network round trip and platform
  cost), reusable across deployments when code, dependencies, and env inputs are unchanged. `'use cache: private'`
  shares per-request work across cache scopes without persisting across requests.
- Plain `'use cache'` defaults to in-memory storage that disappears with a serverless instance. Durable storage needs
  `'use cache: remote'`, a configured cache handler, or platform storage. The `fetch` Data Cache persists across
  deployments and serverless instances, unlike default `'use cache'` storage.
- `fetch` options `cache`, `next.revalidate`, and `next.tags` are not the Cache Components control surface — move
  caching into `'use cache'` with `cacheLife`/`cacheTag`.

```ts
import { cacheLife, cacheTag } from 'next/cache'

export async function getCategories(): Promise<readonly string[]> {
  'use cache'
  cacheLife('hours')
  cacheTag('categories')
  return db.categories.list()
}
```

## Request-time data and Suspense

Request-time APIs (`cookies()`, `headers()`, `params`, `searchParams`) and `connection()` make the consuming subtree
request-bound. Isolate them under `<Suspense>` so the static shell can prerender; awaiting them at the top of a layout
or page blocks the shell.

- `await connection()` marks the render request-time and suspends during prerendering.
- `io()` is the Suspense-friendly boundary for time, randomness, crypto, or synchronous drivers: `await io()` in a
  Suspense-wrapped component before `new Date()`, `Math.random()`, or `crypto.randomUUID()`. Inside `'use cache'` the
  value is captured in the cached result instead.
- `generateMetadata` and `generateViewport` follow the same cache rules: cache external data inside them or make their
  dynamic dependency explicit.
- `draftMode()` is async and bypasses caching for authenticated preview flows; never expose it as a public toggle.
- Authentication: reading a session makes the subtree request-bound and requires Suspense. Never cache user-specific
  data in a shared cache; keep authenticated UI inside Suspense and use `'use cache: private'` where per-request sharing
  is needed.

## Invalidation and refresh

| API                           | Contract                                                                                                                                                                            |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `updateTag(tag)`              | Server Action only; expires immediately and reads fresh data for read-your-writes.                                                                                                  |
| `revalidateTag(tag, profile)` | Stale-while-revalidate; profile argument is required (`"max"` recommended, or `{ expire: seconds }`). Use in Server Actions and Route Handlers. Single-argument form is deprecated. |
| `revalidatePath(path)`        | Invalidates cached data by page/layout path.                                                                                                                                        |
| `refresh()`                   | Server Action only; refreshes uncached data and re-renders without touching cached data.                                                                                            |
| `router.refresh()`            | Client-side refresh of the current route.                                                                                                                                           |

Tags are case-sensitive strings up to 256 characters and must be assigned before invalidation. `updateTag` in a Server
Action expires the tag and re-renders the current route in the action response; `revalidateTag(tag, 'max')` marks data
stale and serves stale content while revalidating.

Call `updateTag`/`revalidateTag`/`revalidatePath` after a mutation (before `redirect`, which throws), e.g.
`updateTag('categories')` then `revalidatePath('/catalog')` in a typed Server Action.

## Static guarantees and incremental adoption

- `ensureStatic = 'shell' | 'prefetch' | 'navigation'` (or `'auto'`/`false`) exported from a page/layout fails the build
  when request-time work enters a navigation stage that must stay static. Each stricter level includes earlier stages;
  it works only with Cache Components and not from Client Components.
- During migration, `instant = false` marks a segment allowed to block navigation so routes convert one at a time. It
  does not opt out of synchronous I/O errors for `Date.now()`, `Math.random()`, or crypto APIs — use `await io()` or
  cache the value.
- `generateStaticParams` must return at least one real param when Cache Components is enabled; `[]` errors.

## Storage, multi-instance caches, and handlers

`cacheHandlers` configures backends for Cache Functions. A custom handler must store entries where every instance can
reach them, serialize Next.js entry shapes, bound memory/eviction, index tags, handle storage errors, and coordinate tag
invalidation across instances (`refreshTags`). Tag invalidation is instance-local unless the handler coordinates tags.
Prefer durable external storage and bounded eviction; see the production reference for deployment details.

## Anti-patterns

- Relying on implicit caching, leaving `partialPrefetching` unset, or setting it to `false` in new work.
- Mixing `dynamic`/`revalidate`/`fetchCache` route configs or `fetch` cache options into Cache Components.
- Caching user-specific or secret data in a shared cache, or reading cookies/headers outside Suspense.
- Using `React.cache` as a persistent cache or expecting `'use cache: private'` to persist across requests.
- Calling `updateTag`/`refresh` outside Server Actions or using deprecated single-argument `revalidateTag`.

## Validation

- `next build` passes with both flags and no blocking-prerender errors or warnings in the dev overlay, logs, or build
  output.
- Verify `updateTag` shows fresh data in the action response; `revalidateTag` marks stale and revalidates on next visit.
- Confirm user-specific UI sits under Suspense and never in a shared cache response.
- Test `ensureStatic` levels by adding uncached work and confirming validation failure; check multi-instance tag
  behavior against the configured cache handler.

## Sources

- [Next.js caching](https://nextjs.org/docs/app/getting-started/caching) and
  [revalidating](https://nextjs.org/docs/app/getting-started/revalidating) (accessed 2026-12-30).
- [`cacheComponents`](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents),
  [`partialPrefetching`](https://nextjs.org/docs/app/api-reference/config/next-config-js/partialPrefetching), and
  [`cacheHandlers`](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers) (accessed
  2026-12-30).
- [`use cache`](https://nextjs.org/docs/app/api-reference/directives/use-cache),
  [`cacheLife`](https://nextjs.org/docs/app/api-reference/functions/cacheLife),
  [`cacheTag`](https://nextjs.org/docs/app/api-reference/functions/cacheTag),
  [`updateTag`](https://nextjs.org/docs/app/api-reference/functions/updateTag), and
  [`revalidateTag`](https://nextjs.org/docs/app/api-reference/functions/revalidateTag) (accessed 2026-12-30).
