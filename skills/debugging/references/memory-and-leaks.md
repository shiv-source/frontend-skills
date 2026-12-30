# Memory and Leaks

**Version:** Current Chrome DevTools Memory/Performance tools; React 19.3 cleanup semantics.

## Read this when

- Investigating memory growth, detached DOM nodes, listener/subscription/timer leaks, or cleanup bugs.
- Verifying cleanup for Effects, subscriptions, observers, timers, sockets, and caches.

## When to suspect a leak

- Memory/heap grows across repeated navigation, opening/closing dialogs or panels, re-subscribing to stores, or repeated
  test runs.
- Effects run more work than cleanup removes; duplicate requests/listeners after Strict Mode mounts or route changes.
- Detached DOM nodes accumulate after unmounting overlays/modals/portals.

## DevTools memory workflow

1. Take a baseline heap snapshot after the app settles.
2. Perform the suspected leaking cycle repeatedly (for example open/close a dialog 10–20 times or navigate back and
   forth).
3. Click **Collect garbage** (Memory panel) and take another snapshot; compare retained size and object counts.
4. Filter by constructor (components, stores, EventTarget, Detached HTMLElement) and inspect retaining trees to find
   what still references the objects.
5. Use **Detached elements** profile first for DOM leaks, then **Allocations on timeline** to see allocations that
   survive GC; record a Performance trace to correlate long tasks/GC with interactions. In DevTools console, inspect
   `getEventListeners(element)` (Chrome) and `queryObjects(Constructor)` for retained listeners/instances.

## Common frontend leak sources

- **Effects without cleanup:** `addEventListener`, `setInterval`/`setTimeout`, `IntersectionObserver`, `ResizeObserver`,
  `MutationObserver`, `WebSocket`/`EventSource`, subscriptions, and fetches without `AbortController`.
- **Object URLs:** `URL.createObjectURL` allocations persist until `URL.revokeObjectURL`; previews/downloads that never
  revoke grow with each file.
- **Workers and channels:** a `Worker` that is never terminated, or `MessagePort`/`BroadcastChannel` instances left
  open, retaining their handlers and message queues.
- **Module-level state:** event listeners/subscriptions registered once at module scope that accumulate per instance or
  never unsubscribe.
- **Detached DOM:** portals/modals removed after close but retained by closures/listeners; stored DOM references in
  module/closure state.
- **Redux/RTK Query:** module-scope stores, subscriptions not cleaned, RTK Query `onCacheEntryAdded` streams not closing
  on `cacheEntryRemoved`, polling/timers left from unmounted hooks/tests.
- **Third-party scripts/widgets:** listeners, iframes, timers, workers, or analytics buffers that survive unmount.
- **Caches:** unbounded module caches/`Map` entries keyed by route/user/component without eviction.

```ts
// hooks/useResizeReporter.ts
import { useCallback, useEffect, useEffectEvent, useState } from 'react'

export function useResizeReporter(onWidth: (width: number) => void): (node: HTMLElement | null) => void {
  const reportWidth = useEffectEvent(onWidth)
  const [element, setElement] = useState<HTMLElement | null>(null)
  const ref = useCallback((node: HTMLElement | null) => setElement(node), [])

  useEffect(() => {
    // Callback ref state re-runs this Effect when the observed node mounts or swaps.
    if (!element) return
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) reportWidth(entry.contentRect.width)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])

  return ref
}
```

- Use `AbortController` to remove listeners (`{ signal }`), abort fetches, and cancel streaming tasks.
- For async setup in Effects, guard with an `active` flag/AbortController so late results do not update unmounted
  components.
- RTK Query streaming (`onCacheEntryAdded`) must close EventSource/WebSocket and clear timers when `cacheEntryRemoved`
  resolves.
- Avoid retaining DOM nodes in state/refs longer than needed; clear refs in cleanup when holding elements.
- Release other resource types explicitly:

| Resource                           | Release                                                                                 |
| ---------------------------------- | --------------------------------------------------------------------------------------- |
| `URL.createObjectURL`              | `URL.revokeObjectURL(url)` in cleanup/`finally`                                         |
| `Worker`                           | `worker.terminate()` and close owned ports                                              |
| `MessagePort` / `BroadcastChannel` | `.close()`                                                                              |
| `WebSocket` / `EventSource`        | `.close()` and remove handlers                                                          |
| Observer                           | `.disconnect()`                                                                         |
| Listener                           | `removeEventListener` with the same handler, or `{ signal }` with an aborted controller |
| Timer / animation frame            | `clearTimeout`/`clearInterval`/`cancelAnimationFrame`                                   |

- Bound caches: use a max-entry/TTL `Map` and evict old entries; use `WeakMap` for metadata keyed by objects that should
  be collectible, and clear user/tenant caches on logout or account switch.

## Verification techniques

- Mount/unmount tests (including Strict Mode double mount) assert cleanup: no listeners/timers/subscriptions remain
  (check `getEventListeners`/test spies; see the `react` skill for cleanup implementation patterns).
- Heap snapshot comparison after repeated cycles shows no unbounded growth; detached elements count returns to baseline.
- Allocation timeline shows allocations freed after GC across cycles.
- For stores/RTK Query, create/discard stores and confirm timers/subscriptions are gone.

## Anti-patterns

- Adding cleanup only for the "happy path" (e.g., closing modal on button click but not unmount/route change).
- Aborting fetches but leaving EventSource/WebSocket/timers running.
- Forgetting `URL.revokeObjectURL`, `Worker.terminate()`, or port/channel `.close()`.
- Keeping module-scope arrays/maps of component instances or DOM nodes.
- Assuming browser memory metrics (`performance.memory`) are portable/precise; use heap snapshots/allocation profiles.
- Disabling Strict Mode or effects double-mount checks to hide missing cleanup.
- Unbounded caches for per-user or per-route data; use bounded eviction or `WeakMap` where appropriate.

## Validation

- Demonstrate the leak with before/after snapshots or allocation counts, then confirm baseline after fix over repeated
  cycles.
- Run mount/unmount/Strict Mode tests and assert listener/timer/subscription cleanup.
- Check streaming/polling cleanup by inspecting active timers/sockets after unsubscribe/cache removal.
- Confirm object URLs are revoked, workers terminated, ports/channels closed, and bounded caches stay under their cap.
- Confirm no detached DOM nodes remain after closing overlays; verify route navigation frees prior views.
- Re-check heap behavior in a production build with the same interaction sequence.

## Sources

- [Chrome DevTools Memory panel](https://developer.chrome.com/docs/devtools/memory) and
  [Fix memory problems](https://developer.chrome.com/docs/devtools/memory-problems) (accessed 2026-12-30).
- [Chrome DevTools allocation instrumentation](https://developer.chrome.com/docs/devtools/memory-problems/allocation-profiler)
  (accessed 2026-12-30).
- [React useEffect cleanup](https://react.dev/reference/react/useEffect#cleaning-up-an-effect) (accessed 2026-12-30).
- [RTK Query streaming updates](https://redux.js.org/toolkit/rtk-query/usage/streaming-updates) (accessed 2026-12-30).
