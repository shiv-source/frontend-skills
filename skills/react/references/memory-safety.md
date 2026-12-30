# Memory Safety and Resource Cleanup

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict), current browser APIs.

## Read this when

- Writing components or hooks that create listeners, timers, requests, observers, sockets, workers, object URLs, or
  subscriptions.
- Preventing retained DOM nodes, stale async updates, and unbounded caches in a React app.

## Ownership rule

Whoever creates a resource owns its cleanup. Every Effect that acquires a resource returns a cleanup function that
releases it; every one-shot helper releases temporary resources in a `finally` block. Cleanup must be idempotent because
Strict Mode runs setup, cleanup, and setup again in development, and React may unmount while work is in flight.

```tsx
useEffect(() => {
  const controller = new AbortController()
  void load(controller.signal)
  return () => controller.abort()
}, [])
```

## Cleanup by resource type

| Resource                                  | Required release                                                                                  |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `fetch` / async task                      | `AbortController.abort()`; ignore `AbortError`; guard state updates against stale results         |
| `addEventListener`                        | `removeEventListener` with the same handler reference, or register with `{ signal }` and abort    |
| `setTimeout` / `setInterval`              | `clearTimeout` / `clearInterval` in cleanup                                                       |
| `requestAnimationFrame`                   | `cancelAnimationFrame`                                                                            |
| `ResizeObserver` / `IntersectionObserver` | `disconnect()`                                                                                    |
| `MutationObserver`                        | `disconnect()`                                                                                    |
| `WebSocket` / `EventSource`               | `close()` and remove handlers                                                                     |
| `Worker`                                  | `terminate()`; close any `MessagePort` it owns                                                    |
| `MessagePort` / `BroadcastChannel`        | `close()`                                                                                         |
| `URL.createObjectURL`                     | `URL.revokeObjectURL(url)` in cleanup or `finally`                                                |
| Store/event subscription                  | call the returned `unsubscribe()` function                                                        |
| Ref or closure holding a DOM node         | clear the ref when the resource outlives the node; do not store nodes in module-level collections |

Releasing the object URL after a download:

```ts
// lib/downloadBlob.ts
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  try {
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
  } finally {
    URL.revokeObjectURL(url)
  }
}
```

## Async work and stale updates

- Abort the previous request when arguments change or the component unmounts; do not rely on a boolean alone.
- After every `await`, check `controller.signal.aborted` before calling state setters. Ignore `AbortError` separately
  from real failures.
- Use `useEffectEvent` for the latest callback read by a long-lived Effect or subscription so callback identity changes
  do not re-subscribe or retain stale closures.
- Do not start requests during render. Create promises in a Server Component, loader, event handler, or Effect and pass
  stable promises into `use()`.
- Clear timers and animation frames before updating state; a queued callback must not revive unmounted work.

## React-specific retention

- Refs/Context/providers live for the component's lifetime; do not retain large arrays, blobs, detached DOM subtrees, or
  large context values longer than needed.
- `<Activity>` preserves state while hidden and unmounts Effects; hidden content still consumes memory—not an unbounded
  route cache.
- `useSyncExternalStore` snapshots must be cached/immutable; React Compiler does not clean up resources.

## Caches and module-level state

Module-level state is process-wide and lives until the module is unloaded. Never use it for per-request data on the
server, and never let a client cache grow without a bound.

- Use a `WeakMap` for metadata keyed by objects that should be collectible with their keys (for example DOM nodes or
  parsed records). `WeakMap` does not prevent garbage collection, but it cannot be iterated and entries disappear when
  the key is unreachable.
- Use a bounded `Map` (LRU by insertion order, TTL, or maximum size) when keys are strings or ids. Cap entries and evict
  explicitly.
- Clear user/tenant-scoped caches on logout, account switch, or permission change.
- Do not keep module-level arrays of component instances, listeners, or DOM nodes.

```ts
// lib/cache.ts
const MAX_ENTRIES = 100
const cache = new Map<string, string>()

// Client-only module cache with explicit get/clear and bounded eviction.
export function getCached(key: string): string | undefined {
  return cache.get(key)
}

export function clearCache(): void {
  cache.clear()
}

export function setCached(key: string, value: string): void {
  cache.delete(key)
  cache.set(key, value)
  if (cache.size > MAX_ENTRIES) {
    const oldest = cache.keys().next().value
    if (oldest !== undefined) cache.delete(oldest)
  }
}
```

## Framework and library boundaries

Ownership of library/framework resources stays with the owning skill: follow `redux-toolkit`/`rtk-query` for store and
cache lifecycle, `nextjs` for request/Route Handler streams and server caches, and framework data libraries for
fetching. The generic rule here still applies: never store per-request data in module scope on the server; create
stores, caches, and clients per request, and abort or close them when the request or consumer ends. Mark browser-only
module caches as client-only (`'use client'` in RSC apps) and never share tenant/user data across sessions.

## Anti-patterns

- Cleaning up only the happy path (for example, closing a modal on click but not on unmount/route change).
- Calling `removeEventListener` with a new inline function; use the same reference or an `AbortSignal`.
- Aborting a fetch but leaving an `EventSource`, `WebSocket`, worker, timer, or object URL alive.
- Caching every route/user/response in an unbounded module `Map`.
- Storing DOM nodes, blobs, or large response bodies in state, refs, or module constants longer than needed.
- Using `performance.memory` as a portable precision metric; use heap snapshots and allocation profiles instead.

## Validation

- Write mount/update/unmount tests under `StrictMode` that assert timers, listeners, subscriptions, observers, and
  requests are released; use fake timers where needed.
- Test rapid input changes and unmount during an in-flight request; verify stale results are ignored and the previous
  request aborts.
- Confirm object URLs are revoked, workers terminate, ports/channels close, and bounded caches stay under their cap.
- For suspected leaks, follow the `debugging` skill's heap-snapshot and allocation-profile workflow; verify the fix in a
  production build over repeated open/close or navigation cycles.

## Sources

- [React: Cleaning up an Effect](https://react.dev/reference/react/useEffect#cleaning-up-an-effect),
  [useEffectEvent](https://react.dev/reference/react/useEffectEvent), and
  [useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore) (accessed 2026-12-30).
- [MDN: AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController),
  [URL.revokeObjectURL](https://developer.mozilla.org/en-US/docs/Web/API/URL/revokeObjectURL), and
  [WeakMap](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/WeakMap) (accessed
  2026-12-30).
- [MDN: Worker.terminate](https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate),
  [MessagePort.close](https://developer.mozilla.org/en-US/docs/Web/API/MessagePort/close), and
  [ResizeObserver.disconnect](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver/disconnect) (accessed
  2026-12-30).
