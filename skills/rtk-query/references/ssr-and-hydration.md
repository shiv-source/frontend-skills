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
- RTK 2.15's per-store runtime reduces cross-request timer/subscriber leakage but does not make React Server Components
  support automatic; client-only boundaries and data-loading rules still apply.

## Next.js App Router (supported architecture)

1. Fetch on the server in RSC/DAL and pass safe serializable props to Client Components.
2. Fetch client-only data with RTK Query in Client Components below a `'use client'` store provider.
3. Seed a client cache entry only with serializable data during client store creation (`upsertQueryData` accepts a
   Promise in 2.17; `upsertQueryEntries` handles batches) — never serialize RTK Query's entire internal cache.
4. Invalidate each cache explicitly after mutations: Next.js cache tags (`updateTag`/`revalidateTag`) and client RTK
   Query tags/client cache are separate layers with separate lifetimes.

Store factory, provider placement, and route-state reset are owned by the `redux-toolkit` skill; this reference covers
only RTK Query cache seeding/SSR limits. Keep seeding types explicit and safe:

```ts
// app/providers/seedCache.ts
import type { AppStore } from '../../store/store'
import { productsApi, type Product } from '../../services/productsApi'

export function seedProductCache(store: AppStore, product: Product): void {
  void store.dispatch(productsApi.util.upsertQueryData('getProduct', product.id, Promise.resolve(product)))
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

- Create a per-request store (never module scope).
- Dispatch the queries needed for the initial render before `renderToString`/streaming, e.g. via
  `store.dispatch(productsApi.endpoints.getProduct.initiate(id))`.
- Await running queries with `store.dispatch(productsApi.util.getRunningQueriesThunk())` where the chosen SSR
  integration is supported.
- Serialize only safe state (Redux Toolkit's store SSR contract plus any explicitly seeded client cache via
  `upsertQueryData`); never serialize internal cache shapes blindly if they may contain sensitive data.
- Hydrate a new client store with the preloaded state (same store shape) and render the app.
- Reset API state (`store.dispatch(productsApi.util.resetApiState())`) when the request store is discarded to avoid
  lingering timers.
- `renderToString` keeps this store-transfer example minimal; production apps with Suspense/streaming should use
  `renderToPipeableStream` or `prerenderToNodeStream`.

```tsx
// server-ssr.tsx (illustrative; generic RTK Query SSR support is unstable)
import { renderToString } from 'react-dom/server'
import { Provider } from 'react-redux'
import { productsApi } from './services/productsApi'
import { makeStore } from './store/store'
import { ProductList } from './ProductList'

export async function renderProductList(ids: readonly string[]): Promise<string> {
  const store = makeStore()
  await Promise.all(ids.map((id) => store.dispatch(productsApi.endpoints.getProduct.initiate(id))))
  await Promise.all(store.dispatch(productsApi.util.getRunningQueriesThunk()))
  const html = renderToString(
    <Provider store={store}>
      <ProductList ids={ids} />
    </Provider>,
  )
  store.dispatch(productsApi.util.resetApiState())
  return html
}
```

Cache-seeding types: seed only endpoint result types (`Product`) or Promises of them via `upsertQueryData`; do not
construct ad-hoc cache entry objects that depend on undocumented internal shapes.

## Testing SSR behavior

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
- Serializing the entire RTK Query internal cache or secrets/PII into HTML.
- Relying on RTK 2.15 per-store runtime to make RSC support work; it does not change component boundaries.
- Forgetting `resetApiState`/disposal for disposable server stores, leaking timers/subscriptions.

## Validation

- Verify SSR integration against current RTK Query SSR docs and the installed React/Redux versions; record limitations
  honestly.
- Test request isolation with concurrent users and different cache contents.
- Check serialized HTML/network payloads for tokens/secrets/PII.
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
