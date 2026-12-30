# SSR and Next.js Integration

**Version:** Redux Toolkit 2.17.0, React Redux 9.3.3, React 19.3.1, Next.js 16.5.3, TypeScript 7.1.2 (strict).

## Read this when

- Rendering Redux state on the server, hydrating preloaded state, or integrating Redux with Next.js App Router.
- Debugging cross-request state leaks, hydration mismatches, or route-state persistence.

## Per-request stores (standalone SSR)

**Never create a store at module scope** in server-rendered code. A module-scope store is shared by every request and
leaks one user's state to another. Create a store per request with a factory such as `makeStore(preloadedState?)`.

- Redux's server job is to provide the initial state. Render HTML, serialize `store.getState()`, and pass that state to
  the client store.
- Create listener middleware per store inside `makeStore` too. Module-scope listener middleware shares active task
  controllers across stores, so `cancelActiveListeners()` in one request can abort another request's in-flight effect;
  scope module-scope listeners to client-only stores and add a concurrent-request isolation test.
- Await data before HTML, not after hydration. On the client, pass `window.__PRELOADED_STATE__` directly to `makeStore`
  then `delete` it; declare the `Window` property and validate shape across trust boundaries.
- Serialize only safe minimal state (`<` → `\u003c`) and never secrets/PII; prefer framework serialization. Examples use
  `renderToString`; production streaming should use Node Streams per the `react` skill.

```tsx
// App.tsx
export function App() {
  return <main>App</main>
}
```

```ts
// store/store.ts
import { configureStore, createSlice } from '@reduxjs/toolkit'

const appSlice = createSlice({ name: 'app', initialState: { ready: true }, reducers: {} })

export function makeStore(_preloadedState?: unknown) {
  return configureStore({ reducer: { app: appSlice.reducer } })
}

export type RootState = ReturnType<ReturnType<typeof makeStore>['getState']>
```

```tsx
// server.tsx — per-request store and hydration markup
import { renderToString } from 'react-dom/server'
import { Provider } from 'react-redux'
import { makeStore, type RootState } from './store/store'
import { App } from './App'

export function renderPage(): string {
  const store = makeStore()
  const html = renderToString(
    <Provider store={store}>
      <App />
    </Provider>,
  )
  const preloadedState: RootState = store.getState()
  const serialized = JSON.stringify(preloadedState).replace(/</g, '\\u003c')
  return `<div id="root">${html}</div><script>window.__PRELOADED_STATE__=${serialized}</script>`
}
```

```tsx
// client.tsx — hydrate with the same state shape
import { hydrateRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { makeStore, type RootState } from './store/store'
import { App } from './App'

declare global {
  interface Window {
    __PRELOADED_STATE__?: RootState
  }
}

const store = makeStore(window.__PRELOADED_STATE__)
delete window.__PRELOADED_STATE__

const container = document.getElementById('root')
if (!container) throw new Error('Missing #root')
hydrateRoot(
  container,
  <Provider store={store}>
    <App />
  </Provider>,
)
```

The serialized state must be JSON-serializable and must not contain tokens, cookies, passwords, or raw personal data.
Validate the shape on the client if the payload crosses a trust boundary.

## Next.js App Router

Current Redux guidance for Next.js App Router differs from standalone SSR:

- **Only Client Components create, provide, read, or write the store.** Server Components cannot use hooks or Context
  and must not read/write Redux. Do not implement Redux's Next.js guide verbatim — its
  `export const dynamic = 'force-dynamic'` example conflicts with Next.js 16 Cache Components and errors under that
  model. Follow the `nextjs` skill's Cache Components and authentication guidance instead.
- Use a store factory (`makeStore`) and create it in a `'use client'` provider with a lazy `useState` initializer (or
  `useRef` guard) so it is created once per client instance, synchronously on first render.
- Place the provider only as high as needed; a root layout provider persists the store across client-side navigation.
- Pass server-fetched data from Server Components as serializable props. Seed the client store synchronously during
  store creation, not in `useEffect` — Effects run only on the client and cause hydration mismatch.
- Route-scoped state persists across navigation when the store lives in a layout. Initialize from route data on first
  render and key the component by route identifier so each resource gets a fresh instance.
- Use Redux sparingly in Next.js: global mutable client state such as a cart, theme, or session UI state. Use
  route/search params, form state, and Server Components for server-owned data. Server data fetching belongs in async
  Server Components or a data-access layer; RTK Query is for client-side fetching.

```tsx
// components/store-provider/StoreProvider.tsx
'use client'

import { useState, type ReactNode } from 'react'
import { Provider } from 'react-redux'
import { makeStore, type AppStore, type RootState } from '../../app/store/store'

export function StoreProvider({
  children,
  preloadedState,
}: {
  children: ReactNode
  preloadedState?: Partial<RootState>
}) {
  const [store] = useState<AppStore>(() => makeStore(preloadedState))
  return <Provider store={store}>{children}</Provider>
}
```

```tsx
// app/cart/_components/CartClient.tsx
export function CartClient() {
  return <section aria-label="Cart">Cart</section>
}
```

```tsx
// app/cart/page.tsx — Server Component passes serializable seed data
import { StoreProvider } from '../../components/store-provider/StoreProvider'
import { CartClient } from './_components/CartClient'

export default async function CartPage() {
  const items = await loadItemsForUser()
  return (
    <StoreProvider preloadedState={{ cart: { items, status: 'idle', error: null } }}>
      <CartClient />
    </StoreProvider>
  )
}

async function loadItemsForUser(): Promise<{ id: string; name: string; quantity: number }[]> {
  return []
}
```

Use a plain prop for server data when only one Client Component needs it; use the store provider for data shared across
multiple Client Components. Key route-scoped client components by resource ID (`<StoreProvider key={resourceId} ...>`)
when state should reset between records.

## Metadata, secret, and conflict rules

- Never pass secrets/session objects into preloaded state/props or duplicate server data in slices (RTK Query/Next own
  caches; invalidate each). With Cache Components keep request reads under Suspense; Redux is not a server cache.

## Anti-patterns

- Module-scope store or Server Component store access; creating the Next.js store in `useEffect`.
- Copying `dynamic = 'force-dynamic'` into Cache Components apps; duplicating server data; serializing secrets/PII.

## Validation

- Verify two concurrent requests get separate stores and states; no cross-request leakage, including listener
  cancellation across stores.
- Test serialization/deserialization round-trip; confirm HTML escaping (`\u003c`), unsafe fields are excluded, and the
  global is deleted after store creation.
- In Next.js, confirm Server Components never use hooks/store, hydration has no mismatch, store is created once per
  client, and keyed resource navigation resets state as intended; `npx tsc --noEmit` passes without `any`.

## Sources

- [Redux server rendering](https://redux.js.org/usage/server-rendering) (accessed 2026-12-30).
- [Redux Toolkit setup with Next.js](https://redux.js.org/usage/nextjs) (accessed 2026-12-30).
- [Next.js server and client components](https://nextjs.org/docs/app/getting-started/server-and-client-components) and
  [Cache Components](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents) (accessed
  2026-12-30).
- [React Redux quick start](https://react-redux.js.org/tutorials/quick-start) (accessed 2026-12-30).
