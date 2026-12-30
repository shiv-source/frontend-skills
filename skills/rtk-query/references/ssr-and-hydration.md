# SSR and Hydration Limits

**Version:** RTK Query (Redux Toolkit 2.17.0), React 19.3.1, React Redux 9.3.3, Next.js 16.5.3, TypeScript 7.1.2.

## Read this when

- Considering server-side RTK Query rendering, SSR cache seeding, or Next.js App Router hydration.
- Migrating old Pages Router/next-redux-wrapper guidance.

## Current limits (read first)

This is the most outdated and misunderstood part of RTK Query guidance.

- **Pages Router `next-redux-wrapper` recipe does not apply to the App Router.** The official RTK Query SSR page still
  documents a Pages Router setup using `next-redux-wrapper`, `getStaticProps`/`getServerSideProps`, endpoint `initiate`
  dispatches, `getRunningQueriesThunk`, and `extractRehydrationInfo` for the wrapper's `HYDRATE` action. Those
  data-fetching APIs are Pages Router-only and do not model Server Components, streaming, Suspense, or Cache Components.
- **Generic SSR support is unstable.** The generic SSR escape hatch constructs a custom `createApi` with
  `reactHooksModule({ unstable__sideEffectsInRender: true })` so queries can run during render. The API is explicitly
  marked unstable; verify it with the project's React/framework versions.
- **Do not use RTK Query on the server in Next.js App Router.** Redux's current Next.js guidance limits RTK Query to the
  client. Fetch server data in async Server Components or a server data-access layer; RTK Query is the client cache.
- **Do not serialize auth tokens, secrets, or unfiltered PII into client cache/preloaded state.** SSR state is visible
  to the browser.
- **SSR/test `fetchBaseQuery` needs an absolute URL.** `new Request()` in Node rejects a relative `'/api/'` base URL.
  Derive an absolute URL from the environment or inject a server-safe base query; SSR code must never read browser-only
  globals.

## Next.js App Router (supported architecture)

1. Fetch on the server in RSC/DAL and pass safe serializable props to Client Components.
2. Fetch client-only data with RTK Query in Client Components below a `'use client'` store provider.
3. Seed a client cache entry only with serializable data during client store creation (`upsertQueryData` accepts a
   Promise in 2.17; `upsertQueryEntries` handles batches); never serialize RTK Query's entire internal cache.
4. Invalidate each cache explicitly after mutations: Next.js cache tags (`updateTag`/`revalidateTag`) and client RTK
   Query tags/client cache are separate layers with separate lifetimes.

Store factory, provider placement, route-state reset, and SSR state transfer/hydration are owned by the `redux-toolkit`
skill. After a server render, serialize only safe Redux state with HTML-sensitive characters escaped (`<` → `\u003c`)
before embedding it in the document, then create a fresh client store with that preloaded state. This reference covers
only RTK Query cache seeding, `getRunningQueriesThunk`, and `resetApiState`; keep seeding types explicit and safe:

```ts
// app/providers/seedCache.ts
import type { AppStore } from '../store/store'
import { productsApi, type Product } from '../services/productsApi'

export function seedProductCache(store: AppStore, product: Product): void {
  store.dispatch(productsApi.util.upsertQueryData('getProduct', product.id, product))
}

export function seedProductEntries(store: AppStore, products: readonly Product[]): void {
  store.dispatch(
    productsApi.util.upsertQueryEntries(
      products.map((product) => ({ endpointName: 'getProduct', arg: product.id, value: product })),
    ),
  )
}
```

## Standalone React SSR

The stable contract is less complete than Redux's own store SSR contract. If using RTK Query with standalone React SSR,
treat the generic SSR integration as unstable and verify with the project's React version:

- Create a per-request store (never module scope) using the `redux-toolkit` skill's store factory.
- Dispatch needed queries before rendering, e.g. `store.dispatch(productsApi.endpoints.getProduct.initiate(id))`, then
  await `store.dispatch(productsApi.util.getRunningQueriesThunk())` before `renderToString`/streaming. The
  store/provider render and `hydrateRoot` DOM transfer belong to `redux-toolkit`'s SSR guidance.
- Serialize only safe state (Redux Toolkit's store SSR contract plus explicitly seeded client cache via
  `upsertQueryData`); never serialize internal cache shapes blindly if they may contain sensitive data.
- Reset API state (`store.dispatch(productsApi.util.resetApiState())`) when the request store is discarded to stop
  lingering timers/subscriptions.
- `renderToString` is not enough for production Suspense/streaming; use `renderToPipeableStream` or
  `prerenderToNodeStream` with the framework/store integration from `redux-toolkit`.

```ts
// app/services/ssrQueries.ts
import type { AppStore } from '../store/store'
import { productsApi } from './productsApi'

export async function preloadProducts(store: AppStore, ids: readonly string[]): Promise<void> {
  await Promise.all(ids.map((id) => store.dispatch(productsApi.endpoints.getProduct.initiate(id))))
  await Promise.all(store.dispatch(productsApi.util.getRunningQueriesThunk()))
}

export function disposeRequestStore(store: AppStore): void {
  store.dispatch(productsApi.util.resetApiState())
}
```

Cache-seeding types: seed only endpoint result types (`Product`) or Promises of them via `upsertQueryData`; do not
construct ad-hoc cache entry objects that depend on undocumented internal shapes.

## Testing SSR behavior

- Run a Node/SSR smoke test that dispatches `initiate` with an absolute base URL/fetch mock and asserts success.
- Assert two concurrent requests get isolated stores/caches (no cross-request leakage); RTK 2.15+ per-store runtime
  helps but store-per-request is still required.
- Confirm serialized/preloaded state contains no secrets/PII and uses only safe endpoint data.
- Verify timers/subscriptions are disposed/reset after rendering.
- In Next.js, assert Server Components never import RTK Query hooks and client cache seeding causes no hydration
  mismatch.

## Anti-patterns

- Copying the Pages Router `next-redux-wrapper` SSR recipe into App Router.
- Using `unstable__sideEffectsInRender: true` in production without version-locked verification.
- Creating a module-scope store or shared API runtime across server requests.
- Using a relative `'/api/'` base URL in Node SSR/tests or reading `window` on the server.
- Serializing the entire RTK Query internal cache or secrets/PII into HTML.
- Relying on RTK 2.15 per-store runtime to make RSC support work; it does not change component boundaries.
- Forgetting `resetApiState`/disposal for disposable server stores, leaking timers/subscriptions.

## Validation

- Verify SSR integration against current RTK Query SSR docs and the installed React/Redux versions; record limitations
  honestly.
- Test request isolation with concurrent users and different cache contents.
- Check serialized HTML/network payloads for tokens/secrets/PII and HTML-escaping of preloaded state.
- Confirm client hydration matches server markup and cache entries are populated as expected.
- Run `npx tsc --noEmit` with typed SSR/seed helpers; no `any`.

## Sources

- [RTK Query server-side rendering](https://redux.js.org/toolkit/rtk-query/usage/server-side-rendering) (accessed
  2026-12-30).
- [Redux server rendering](https://redux.js.org/usage/server-rendering) and
  [Redux Toolkit setup with Next.js](https://redux.js.org/usage/nextjs) (accessed 2026-12-30).
- [Next.js Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
  (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) for 2.15 per-store runtime and 2.17
  upsertQueryData Promise support (accessed 2026-12-30).
