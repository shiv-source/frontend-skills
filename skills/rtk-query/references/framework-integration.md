# Framework Integration

**Version:** RTK Query (Redux Toolkit 2.17.0), React Redux 9.3.3, React 19.3.1, Next.js 16.5.3, TypeScript 7.1.2.

## Read this when

- Wiring the API reducer/middleware into a Redux store, using `<ApiProvider>`, or integrating RTK Query with React or
  Next.js App Router.
- Avoiding duplication with the Redux Toolkit skill's store/provider/SSR guidance.

## Redux store wiring

Apps with a Redux store add the API reducer and middleware to `configureStore`. Apps without a store can use
`<ApiProvider api={api}>` from `@reduxjs/toolkit/query/react` (self-contained floor, limited to enabling RTK Query).
Call `setupListeners(store.dispatch)` once in the client entry to enable `refetchOnFocus` and `refetchOnReconnect`.

```ts
// app/store/store.ts (minimal standalone setup floor)
import { configureStore } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'
import { productsApi } from '../services/productsApi'

export const store = configureStore({
  reducer: {
    [productsApi.reducerPath]: productsApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(productsApi.middleware),
})

setupListeners(store.dispatch)

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
```

For apps with slices/selectors, compose with `redux-toolkit`'s `makeStore` factory and per-request/Next.js store
pattern; do not create a module-scope store in server code. Typed hooks should include the API state in `RootState` so
endpoint selectors typecheck.

```ts
// app/store/hooks.ts
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from './store'

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()
```

DevTools: RTK 2.14 ships `createApiActionSanitizer(api)`. Configure it in `devTools.actionSanitizer` if actions contain
large payloads or sensitive data to redact in DevTools.

```ts
import { configureStore } from '@reduxjs/toolkit'
import { createApiActionSanitizer } from '@reduxjs/toolkit/query'
import { productsApi } from '../services/productsApi'

export const store = configureStore({
  reducer: { [productsApi.reducerPath]: productsApi.reducer },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(productsApi.middleware),
  devTools: { actionSanitizer: createApiActionSanitizer(productsApi) },
})
```

## React

- Wrap the app in `<Provider store={store}>` for a shared store, or `<ApiProvider api={api}>` when no separate store
  exists. Generated hooks read cache state from that store.
- Use generated `useQuery`/`useMutation` hooks; use `initiate` only when imperative control is needed.
- In React 18/19 Strict Mode, cleanup/subscription mount cycles can subscribe/unsubscribe twice in development. RTK
  Query manages this; do not add bespoke request deduplication without evidence.
- Select only the fields the UI needs (`selectFromResult` or typed hook selectors) to reduce re-renders.
- Treat client API data as untrusted input when rendering or transforming it.
- For optimistic/error flows, follow the mutations reference; do not duplicate hook state in slices.

```tsx
// app/main.tsx
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { StrictMode } from 'react'
import { store } from './store/store'
import { App } from './App'

const container = document.getElementById('root')
if (!container) throw new Error('Missing #root')

createRoot(container).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)
```

Without a Redux store, wrap the app in `<ApiProvider api={productsApi}>` from `@reduxjs/toolkit/query/react`;
`ApiProvider` manages its own store, so do not also call `setupListeners` for it.

## Next.js App Router

Current Redux guidance for Next.js is explicit: **RTK Query is for client-side fetching only.**

- Server Components must not call RTK Query hooks or access the Redux store. Fetch server data in async Server
  Components or a server data-access layer and pass only serializable, safe fields to Client Components.
- Client state and RTK Query live below a `'use client'` provider that creates a per-request/per-client store with a
  factory. Do not use a module-scope store. Store factory, provider placement, route-state reset, and SSR store transfer
  are owned by the `redux-toolkit` skill — do not duplicate them here.
- RTK 2.15's per-store runtime isolates cache/subscriptions/timers per store; per-client stores prevent
  cross-request/cross-test cache leakage.
- To warm a client cache entry, seed it during client store creation with serializable data (for example
  `upsertQueryData`, which accepts a Promise in 2.17) rather than serializing RTK Query's entire internal cache.
- After a Server Action mutation, invalidate the relevant Next.js cache tags (`updateTag` for read-your-writes or
  `revalidateTag` with a profile) **and** update/invalidate the client RTK Query cache that mirrors the affected data.
  Treat these as two cache layers with separate lifetimes.
- RTK Query's cache does not replace Next.js Cache Components, Server Component caching, or Server Actions, and Next.js
  server caches do not hydrate client RTK Query state automatically.

```tsx
// app/providers/ClientStoreProvider.tsx
'use client'

import { useRef, type ReactNode } from 'react'
import { Provider } from 'react-redux'
import { makeStore, type AppStore } from '../../store/store'
import { productsApi, type Product } from '../../services/productsApi'

export function ClientStoreProvider({ children, initialProduct }: { children: ReactNode; initialProduct: Product }) {
  const storeRef = useRef<AppStore | null>(null)
  if (!storeRef.current) {
    const store = makeStore()
    void store.dispatch(
      productsApi.util.upsertQueryData('getProduct', initialProduct.id, Promise.resolve(initialProduct)),
    )
    storeRef.current = store
  }
  return <Provider store={storeRef.current}>{children}</Provider>
}
```

```tsx
// app/products/[id]/page.tsx (Server Component)
import { ClientStoreProvider } from '../../providers/ClientStoreProvider'
import { ProductDetails } from './ProductDetails'

export default async function ProductPage({ params }: PageProps<'/products/[id]'>) {
  const { id } = await params
  const product = await loadProductForUser(id)
  if (!product) return <p>Not found.</p>
  return (
    <ClientStoreProvider
      initialProduct={{
        id: product.id,
        name: product.name,
        priceCents: product.priceCents,
        category: product.category,
      }}
    >
      <ProductDetails productId={product.id} />
    </ClientStoreProvider>
  )
}

async function loadProductForUser(id: string): Promise<{
  id: string
  name: string
  priceCents: number
  category: string
} | null> {
  void id
  return null
}
```

```ts
'use server'

import { revalidateTag, updateTag } from 'next/cache'

export async function renameProduct(id: string, name: string): Promise<void> {
  await saveProductName(id, name)
  updateTag('products')
  revalidateTag(`product:${id}`, 'max')
}

async function saveProductName(id: string, name: string): Promise<void> {
  void id
  void name
}
```

## TanStack Start/React Router and other frameworks

Route loaders differ per framework; do not transfer Next.js App Router patterns (Server Components, Server Actions) to
standalone React SSR or vice versa. For standalone React SSR, see the SSR and hydration reference.

## Anti-patterns

- Using RTK Query on the server in Next.js App Router or calling hooks in Server Components.
- Copying the Pages Router `next-redux-wrapper` SSR recipe into App Router.
- Creating a module-scope store or a module-scope API runtime shared across requests.
- Duplicating cached server data into slices or adding bespoke request deduplication around RTK Query.
- Treating the RTK Query cache as a security boundary or storing secrets in cache/preloaded state.
- Seeding state in `useEffect` or serializing the full internal RTK Query cache shape.
- Forgetting to invalidate either Next.js server cache or client RTK Query cache after a Server Action mutation.

## Validation

- Extend Redux Toolkit's validation for store wiring: `tsc --noEmit`, `setupListeners` called once, reducer and
  middleware registered exactly once.
- In Next.js, confirm Server Components have no RTK Query imports/hooks, the client provider creates one store per
  client, and seeded cache entries hydrate without mismatch.
- Test a Server Action mutation end to end: verify Next.js cache tag invalidation and client cache invalidation/refetch
  both happen.

## Sources

- [RTK Query React hooks](https://redux.js.org/toolkit/rtk-query/usage/queries) and
  [`ApiProvider`](https://redux.js.org/rtk-query/api/ApiProvider) (accessed 2026-12-30).
- [Redux Toolkit setup with Next.js](https://redux.js.org/usage/nextjs) and
  [Redux server rendering](https://redux.js.org/usage/server-rendering) (accessed 2026-12-30).
- [Next.js Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components) and
  [revalidating](https://nextjs.org/docs/app/getting-started/revalidating) (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) for 2.14 action sanitizer and 2.15
  per-store runtime (accessed 2026-12-30).
