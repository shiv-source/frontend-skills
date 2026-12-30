# Persistence and State Versioning

**Version:** Redux Toolkit 2.17.0, React Redux 9.3.3, TypeScript 7.1.2 (strict); browser storage APIs.

## Read this when

- Rehydrating Redux state from localStorage/sessionStorage/indexedDB or `preloadedState`.
- Versioning persisted state, validating untrusted storage, or avoiding secrets/PII in storage.

## Rehydration contract

Treat storage as untrusted external input (`unknown`), parse/validate it against a versioned shape, and migrate old
versions before passing `preloadedState` to `makeStore`. Handle quota/security errors without breaking startup; never
persist tokens, passwords, sessions, or unfiltered personal data. Gate persistence to client-only stores (never run
storage reads/writes during SSR).

```ts
// lib/persistCart.ts
export interface PersistedCart {
  version: 1
  items: { id: string; quantity: number }[]
}

export function readPersistedCart(storage: Pick<Storage, 'getItem'>): PersistedCart | null {
  let raw: string | null
  try {
    raw = storage.getItem('cart')
  } catch {
    return null
  }
  if (!raw) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
  const record = parsed as Record<string, unknown>
  if (record.version !== 1 || !Array.isArray(record.items)) return null
  const items = record.items.flatMap((item) => {
    if (typeof item !== 'object' || item === null) return []
    const entry = item as Record<string, unknown>
    return typeof entry.id === 'string' && typeof entry.quantity === 'number'
      ? [{ id: entry.id, quantity: entry.quantity }]
      : []
  })
  return { version: 1, items }
}
```

- For version changes, write `migrate(parsed, fromVersion)` with explicit branches and discard shapes you cannot
  validate; keep the persisted version alongside data. Use `preloadedState` during client store creation; do not call
  `setState` in an Effect just to hydrate.
- Use a listener middleware per store for debounced writes (`cancelActiveListeners()` + `delay`), guard
  `typeof localStorage !== 'undefined'`, wrap `setItem` in `try/catch` (quota/security), and clean up timers on
  cancellation/unmount. Keep storage keys/tenant scoping explicit and clear on logout.
- IndexedDB/async storage needs cancellation/stale guards and cleanup; validate the parsed value after retrieval.

## Anti-patterns

- Passing unvalidated `JSON.parse(localStorage...)` directly as `preloadedState`; storing secrets/PII.
- Module-scope persistence writes during SSR; ignoring quota/private-mode errors; unbounded writes on every action.
- Breaking reducers by persisting a shape without version/migration handling.

## Validation

- Test valid, malformed, wrong-version, and storage-throwing cases; confirm startup falls back safely.
- Test debounced writes with fake timers, cleanup/cancellation, and no writes for secrets/PII.
- Verify hydration produces no mismatch and persisted state is client-only.

## Sources

- [Redux server rendering](https://redux.js.org/usage/server-rendering) and
  [Redux Toolkit setup with Next.js](https://redux.js.org/usage/nextjs) (accessed 2026-12-30).
- [Redux Toolkit `createListenerMiddleware`](https://redux.js.org/toolkit/api/createListenerMiddleware) (accessed
  2026-12-30).
- [React `useState`](https://react.dev/reference/react/useState) and
  [MDN: Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API) (accessed 2026-12-30).
