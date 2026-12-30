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
- Load required data before rendering (await the fetch/thunk/`initiate` before HTML), not after hydration.
- On the client, pass `window.__PRELOADED_STATE__` directly to `makeStore`, then `delete window.__PRELOADED_STATE__` so
  the state can be garbage collected. Declare the `Window` property; validate the shape if the payload crosses a trust
  boundary. Do not keep extra references.
- Serialize only safe, minimal state. Escape `<` as `\u003c` when embedding JSON in a `<script>` context and never
  include secrets, tokens, or unfiltered user data. Prefer framework-provided serialization.
- This minimal example uses `renderToString` to focus on store transfer. Production streaming apps should use Node
  Streams (`renderToPipeableStream`/`prerenderToNodeStream`); follow the `react` skill for SSR APIs.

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
// app/providers/StoreProvider.tsx
'use client'

import { useRef, type ReactNode } from 'react'
import { Provider } from 'react-redux'
import { makeStore, type AppStore, type RootState } from '../store/store'

export function StoreProvider({
  children,
  preloadedState,
}: {
  children: ReactNode
  preloadedState?: Partial<RootState>
}) {
  const storeRef = useRef<AppStore | null>(null)
  if (!storeRef.current) {
    storeRef.current = makeStore(preloadedState)
  }
  return <Provider store={storeRef.current}>{children}</Provider>
}
```

```tsx
// app/cart/page.tsx — Server Component passes serializable seed data
import { StoreProvider } from '../providers/StoreProvider'
import { CartClient } from './_components/CartClient'

export default async function CartPage() {
  const items = await loadItemsForUser()
  return (
    <StoreProvider preloadedState={{ cart: { items, status: 'idle' } }}>
      <CartClient />
    </StoreProvider>
  )
}

async function loadItemsForUser(): Promise<{ id: string; name: string; quantity: number }[]> {
  return []
}
```

Use a plain prop for server data when only one Client Component needs it; use the store provider for data shared across
multiple Client Components. Key route-scoped client components by resource ID when state should reset between records.

## Metadata, secret, and conflict rules

- Never pass secrets or full session/user objects into preloaded state or props.
- Do not duplicate server data in Redux slices; RTK Query (if used) owns client API cache, while Next.js owns server
  caches. Invalidate each layer explicitly after mutations.
- With Cache Components, request-specific data reads must be isolated under Suspense; Redux client state does not cache
  server data.
- React Router framework mode/TanStack Start use route loaders; do not transfer Next.js patterns to them or vice versa.

## Anti-patterns

- Module-scope store in server/Next.js code.
- Reading/writing the store from a Server Component or passing the store instance into a Server Component.
- Creating the Next.js store in `useEffect` or seeding state after mount.
- Copying `export const dynamic = 'force-dynamic'` from Redux's Next.js guide into Cache Components apps.
- Storing server responses in both Redux slices and RTK Query cache.
- Serializing tokens, cookies, passwords, or unfiltered user data into preloaded state.
- Placing a provider in a layout when only one route needs it, or expecting per-route state to reset without a key.

## Validation

- Verify two concurrent requests get separate stores and states; no cross-request leakage, including listener
  cancellation across stores.
- Test serialization/deserialization round-trip; confirm HTML escaping (`\u003c`), unsafe fields are excluded, and the
  global is deleted after store creation.
- In Next.js, confirm Server Components compile without `useSelector`/`Provider`; Client Component hydration shows no
  mismatch warnings; store is created once per client instance.
- Test route-state reset behavior by navigating between resource IDs and checking state initialization.
- Run `npx tsc --noEmit` with provider/preloaded-state types and no `any`.

## Sources

- [Redux server rendering](https://redux.js.org/usage/server-rendering) (accessed 2026-12-30).
- [Redux Toolkit setup with Next.js](https://redux.js.org/usage/nextjs) (accessed 2026-12-30).
- [Next.js server and client components](https://nextjs.org/docs/app/getting-started/server-and-client-components) and
  [Cache Components](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents) (accessed
  2026-12-30).
- [React Redux quick start](https://react-redux.js.org/tutorials/quick-start) (accessed 2026-12-30).
