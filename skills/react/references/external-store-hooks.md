# External Store Subscription Hooks

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Subscribing a component to browser APIs, third-party stores, or event sources with `useSyncExternalStore`.
- Preventing tearing, unnecessary re-renders, and listener leaks in subscription hooks.

## Subscription contract

`useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)` is the supported hook for external stores. The store
must return a cached, immutable snapshot: creating a new object/array in `getSnapshot` causes infinite render loops and
allocation churn. `subscribe` must return an unsubscribe function; provide `getServerSnapshot` for SSR/hydration so
server and initial client output agree.

```ts
// hooks/useOnlineStatus.ts
import { useSyncExternalStore } from 'react'

function subscribe(onStoreChange: () => void): () => void {
  window.addEventListener('online', onStoreChange)
  window.addEventListener('offline', onStoreChange)
  // Return unsubscribe with the same handler references.
  return () => {
    window.removeEventListener('online', onStoreChange)
    window.removeEventListener('offline', onStoreChange)
  }
}

function getSnapshot(): boolean {
  return navigator.onLine
}

function getServerSnapshot(): boolean {
  // Server/initial render default; avoid reading window on the server.
  return true
}

export function useOnlineStatus(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
```

For object snapshots, cache the value in the store and only replace it when data changes. Keep the subscription function
stable (module scope or `useCallback` with stable inputs) so React does not resubscribe on every render. Clean up
listeners/observers/sockets inside the returned unsubscribe; never leave them running after unmount.

```ts
// hooks/useMediaQuery.ts
import { useSyncExternalStore } from 'react'

export function useMediaQuery(query: string): boolean {
  const subscribe = (onStoreChange: () => void): (() => void) => {
    const media = window.matchMedia(query)
    media.addEventListener('change', onStoreChange)
    return () => media.removeEventListener('change', onStoreChange)
  }
  const getSnapshot = (): boolean => window.matchMedia(query).matches
  const getServerSnapshot = (): boolean => false
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
```

## Testing and validation

- Render under Strict Mode; assert the subscribed value updates on store/event changes and listeners unsubscribe on
  unmount. Use `act` around external updates.
- Verify `getSnapshot` returns the same reference for unchanged data; mock `window.matchMedia`/`navigator.onLine` in
  tests and restore after each test.
- Confirm SSR uses `getServerSnapshot` and hydration produces no mismatch; keep browser-only hooks in Client Components.

## Anti-patterns

- Returning a fresh object/array from `getSnapshot`; omitting `getServerSnapshot`; subscribing without cleanup.
- Reading `window` during render on the server; hiding listeners or stores in module-level arrays of instances.
- Replacing `useSyncExternalStore` with ad-hoc `useEffect` + `useState` for external stores (tearing/Strict Mode bugs).

## Validation

- Run `tsc --noEmit` with explicit return types and no `any`; run `eslint-plugin-react-hooks` and fix dependency rules.
- Test subscription updates, unmount cleanup, and server snapshot behavior under Strict Mode.

## Sources

- [useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore) (accessed 2026-12-30).
- [React 18/19 `useSyncExternalStore` release notes](https://react.dev/blog/2024/12/05/react-19) (accessed 2026-12-30).
