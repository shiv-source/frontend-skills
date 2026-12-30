# Framework Integration

**Version:** RTK Query (Redux Toolkit 2.17.0), React Redux 9.3.3, React 19.3.1, Next.js 16.5.3, TypeScript 7.1.2.

## Read this when

- Wiring the API reducer/middleware into a Redux store, using `<ApiProvider>`, or integrating RTK Query with React or
  Next.js App Router.
- Avoiding duplication with the Redux Toolkit skill's store/provider/SSR guidance.

## Redux store wiring

Apps with a Redux store add the API reducer and middleware to `configureStore`. Apps without a store can use
`<ApiProvider api={api}>` from `@reduxjs/toolkit/query/react` (self-contained floor). Call
`setupListeners(store.dispatch)` in the client entry and keep its returned `unsubscribe` for teardown/tests; never call
it at module scope in a server-rendered app.

```ts
// src/store/store.ts
import { configureStore } from '@reduxjs/toolkit'
import { productsApi } from '../../app/services/productsApi'

export function makeStore() {
  return configureStore({
    reducer: { [productsApi.reducerPath]: productsApi.reducer },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(productsApi.middleware),
    devTools: process.env.NODE_ENV !== 'production',
  })
}

export const store = makeStore()
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
```

For apps with slices/selectors, compose with `redux-toolkit`'s `makeStore` factory and per-request/Next.js store
pattern; do not create a module-scope store in server code. Typed hooks include API state in `RootState`.

```ts
// src/store/hooks.ts
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from './store'

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()
```

DevTools: gate with `devTools: process.env.NODE_ENV !== 'production'`. RTK 2.14's `createApiActionSanitizer(api)` only
appends `(endpointName)` to displayed action types and leaves payload/meta unchanged; it does not redact data. See the
cache and request lifecycle reference for a custom redaction sanitizer.

## React

- Wrap a shared-store app in `<Provider store={store}>`; generated hooks read cache state from that store.
- Without a Redux store, wrap the app in `<ApiProvider api={productsApi}>`; it manages its own store. Its
  `setupListeners` prop defaults to the standard handler; pass `false` to disable or a handler to customize. Do not also
  call `setupListeners` manually for `ApiProvider`.
- Use generated hooks by default; use `initiate` only for imperative control. In Strict Mode, RTK Query manages doubled
  dev mount subscriptions; do not add bespoke deduplication without evidence.
- Select only needed fields (`selectFromResult`/typed selectors) to reduce re-renders; treat client API data as
  untrusted input. For optimistic/error flows follow the mutations reference.

```tsx
// src/App.tsx
export function App() {
  return <main>Products</main>
}
```

```tsx
// src/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { setupListeners } from '@reduxjs/toolkit/query'
import { App } from './App'
import { store } from './store/store'

const container = document.getElementById('root')
if (!container) throw new Error('Missing #root')
const unsubscribe = setupListeners(store.dispatch)
const root = createRoot(container)
root.render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)

export function teardown(): void {
  unsubscribe()
  root.unmount()
}
```

## Next.js App Router

Current Redux guidance for Next.js is explicit: **RTK Query is for client-side fetching only.**

- Server Components must not call RTK Query hooks or access the Redux store. Fetch server data in async Server
  Components or a server data-access layer and pass only serializable, safe fields to Client Components.
- Client state and RTK Query live below a `'use client'` provider that creates a per-request/per-client store with a
  factory. Do not use a module-scope store. Store factory, provider placement, route-state reset, and SSR store transfer
  are owned by the `redux-toolkit` skill.
- RTK 2.15's per-store runtime isolates cache/subscriptions/timers per store; per-client stores prevent cross-request
  cache leakage. Seed client cache during store creation with serializable data instead of serializing the full internal
  cache.

```ts
// app/store/store.ts
import { makeStore } from '../../src/store/store'

export type { AppDispatch, RootState } from '../../src/store/store'
export type AppStore = ReturnType<typeof makeStore>
```

```ts
// app/providers/seedClientCache.ts
import type { AppStore } from '../store/store'
import { productsApi, type Product } from '../services/productsApi'

// Call once while the client store is created inside your 'use client' store provider.
export function seedClientCache(store: AppStore, initialProduct: Product): void {
  void store.dispatch(
    productsApi.util.upsertQueryData('getProduct', initialProduct.id, Promise.resolve(initialProduct)),
  )
}
```

After a Server Action mutation, invalidate the affected Next.js cache tags on the server **and** the client RTK Query
cache that mirrors the same data. `updateTag`/`revalidateTag` affect Next's caches, not RTK Query's in-memory cache. The
provider/store factory itself is owned by the `redux-toolkit` skill.

```ts
// app/actions/renameProduct.ts
'use server'

import { revalidateTag, updateTag } from 'next/cache'

export async function renameProduct(id: string, name: string): Promise<void> {
  const response = await fetch(`${process.env.API_URL}/products/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  })
  if (!response.ok) throw new Error(`Failed to rename product (${response.status})`)
  updateTag('products')
  revalidateTag(`product:${id}`, 'max')
}
```

```ts
// app/features/products/hooks/useRenameProduct.ts
'use client'

import { useDispatch } from 'react-redux'
import { renameProduct } from '../../../actions/renameProduct'
import { productsApi } from '../../../services/productsApi'

export function useRenameProduct(): (id: string, name: string) => Promise<void> {
  const dispatch = useDispatch()
  return async (id, name) => {
    await renameProduct(id, name)
    dispatch(productsApi.util.invalidateTags([{ type: 'Product', id }, 'Product']))
  }
}
```

## Other frameworks

Route loaders differ per framework; do not transfer Next.js App Router patterns to standalone React SSR or vice versa.
For standalone SSR, see the SSR and hydration reference.

## Anti-patterns

- Using RTK Query on the server in Next.js App Router or calling hooks in Server Components.
- Copying the Pages Router `next-redux-wrapper` SSR recipe into App Router.
- Module-scope store/API runtime shared across server requests; forgetting `setupListeners` teardown.
- Duplicating cached server data into slices or adding bespoke request deduplication.
- Treating the RTK Query cache as a security boundary or storing secrets in cache/preloaded state.
- Forgetting to invalidate either Next.js server cache or client RTK Query cache after a Server Action mutation.

## Validation

- Extend Redux Toolkit's validation: `tsc --noEmit`, `setupListeners` called once per client and cleaned up, reducer and
  middleware registered exactly once.
- In Next.js, confirm Server Components have no RTK Query imports/hooks, the client provider creates one store per
  client, and seeded cache entries hydrate without mismatch.
- Test a Server Action mutation end to end: verify Next.js tag invalidation and client cache invalidation/refetch both
  happen.

## Sources

- [RTK Query React hooks](https://redux.js.org/toolkit/rtk-query/usage/queries) and
  [`ApiProvider`](https://redux.js.org/toolkit/rtk-query/api/ApiProvider) (accessed 2026-12-30).
- [RTK Query `setupListeners`](https://redux.js.org/toolkit/rtk-query/api/setupListeners) and
  [Redux Toolkit setup with Next.js](https://redux.js.org/usage/nextjs) (accessed 2026-12-30).
- [Next.js Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components) and
  [revalidating](https://nextjs.org/docs/app/getting-started/revalidating) (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) for 2.14 selectors/sanitizer and 2.15
  per-store runtime (accessed 2026-12-30).
- [`createApiActionSanitizer`](https://redux.js.org/toolkit/rtk-query/api/createApiActionSanitizer) and
  [`configureStore`](https://redux.js.org/toolkit/api/configureStore) (accessed 2026-12-30).
