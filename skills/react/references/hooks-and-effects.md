# Hooks and Effects

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Writing or reviewing hooks, Effects, subscriptions, cleanup, or custom hooks.
- Choosing between derived state, event handlers, Effects, `useEffectEvent`, or an external store.

## Rules of Hooks

Call hooks only at the top level of a function component or custom hook — never in loops, conditions, nested functions,
or after early returns. Name custom hooks with `use` and keep them focused on reusable stateful behavior rather than
wrapping a single hook call. `eslint-plugin-react-hooks` enforces these rules and the compiler-powered Rules of React;
fix violations instead of disabling them.

## Effect discipline

Effects synchronize a component with systems outside React (DOM APIs, subscriptions, network connections, timers). They
are not for deriving state, transforming props, or responding to user events.

1. Compute derived values during render.
2. Handle user actions in event handlers.
3. Use an Effect only when the component must stay synchronized with something external.
4. Every Effect that creates a resource returns a cleanup function that releases it.

Cleanup must be complete and idempotent: Strict Mode runs setup, cleanup, and setup again in development, including
during hydration in React 19.3. Guard against stale responses with `AbortController`, and clear timers or listeners
explicitly.

```tsx
import { useEffect, useState } from 'react'

interface User {
  id: string
  name: string
}

export function UserCard({ userId }: { userId: string }) {
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function load() {
      try {
        const response = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`Request failed: ${response.status}`)
        const data: unknown = await response.json()
        if (active && isUser(data)) setUser(data)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        if (active) setUser(null)
      }
    }

    void load()
    return () => {
      active = false
      controller.abort()
    }
  }, [userId])

  return <p>{user ? user.name : 'Loading...'}</p>
}

function isUser(value: unknown): value is User {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>).id === 'string' &&
    typeof (value as Record<string, unknown>).name === 'string'
  )
}
```

## `useEffectEvent`

Use `useEffectEvent` for non-reactive logic read inside an Effect that needs the latest props or state without
re-running the subscription. Declare the event beside its Effect, call it only from that Effect or event handlers
created by it, and never add it to the dependency array. It is not a way to silence dependency warnings.

```tsx
import { useEffect, useEffectEvent } from 'react'

interface RoomProps {
  roomId: string
  theme: 'light' | 'dark'
  onMessage: (message: string) => void
}

export function Room({ roomId, theme, onMessage }: RoomProps) {
  const onReceive = useEffectEvent((message: string) => {
    onMessage(`[${theme}] ${message}`)
  })

  useEffect(() => {
    const connection = openRoom(roomId)
    connection.onMessage = (message) => onReceive(message)
    return () => connection.close()
  }, [roomId])

  return <p>Connected to {roomId}</p>
}

function openRoom(roomId: string): { onMessage: (message: string) => void; close: () => void } {
  return { onMessage: () => {}, close: () => {} }
}
```

## Hook reference

| Hook                   | Use it for                             | Key rules                                                             |
| ---------------------- | -------------------------------------- | --------------------------------------------------------------------- |
| `useState`             | Local component state                  | Use lazy initializer for expensive values; never mutate state objects |
| `useReducer`           | Multi-field or transition-heavy state  | Pure reducer; state and action typed                                  |
| `useContext`           | Reading a provider value               | Use a typed hook with a clear missing-provider error                  |
| `useRef`               | DOM refs and non-render mutable values | Requires an initial value in React 19; do not read during render      |
| `useEffect`            | External synchronization               | Cleanup everything; correct dependencies                              |
| `useLayoutEffect`      | Synchronous pre-paint DOM measurement  | Avoid on the server; prefer Effects unless measurement is required    |
| `useInsertionEffect`   | CSS-in-JS insertion                    | Library authors only; runs before layout Effects                      |
| `useId`                | SSR-safe generated IDs                 | Use for labels and ARIA relationships, not list keys                  |
| `useSyncExternalStore` | Subscribing to external stores         | Snapshot must be stable; provide a server snapshot                    |
| `useImperativeHandle`  | Deliberate imperative child APIs       | Use sparingly; pair with a ref prop                                   |
| `useDebugValue`        | Custom-hook DevTools labels            | For custom hooks only; avoid expensive formatting                     |
| `useEffectEvent`       | Latest props/state inside an Effect    | Declare beside the Effect; never in dependencies                      |
| Custom hooks           | Reusable stateful behavior             | Shared state should be intentionally designed, not accidental         |

### External stores: `useSyncExternalStore`

`getSnapshot` must return a cached, immutable value — creating a new object or array on every call causes an infinite
render loop. Keep `subscribe` stable, and provide `getServerSnapshot` for SSR/hydration.

```ts
import { useSyncExternalStore } from 'react'

export interface Store<T> {
  getSnapshot: () => T
  subscribe: (listener: () => void) => () => void
}

export function useStore<T>(store: Store<T>, getServerSnapshot: () => T): T {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, getServerSnapshot)
}
```

### Layout, insertion, and imperative hooks

- `useLayoutEffect` reads layout before paint for tooltips, scroll restoration, and measurement. On the server it warns;
  guard browser-only code with `use(browser())` from `react-dom` instead of `typeof window`.
- `useInsertionEffect` runs before layout Effects so CSS-in-JS libraries can insert styles before layout measurement.
  Application code should rarely use it.
- `useImperativeHandle` exposes a small imperative surface through a ref prop. Prefer data props and callbacks when
  possible.

```tsx
import { useImperativeHandle, useRef, type Ref } from 'react'

export interface FocusableInputHandle {
  focus: () => void
}

export function FocusableInput({ ref }: { ref?: Ref<FocusableInputHandle> }) {
  const inputRef = useRef<HTMLInputElement>(null)

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
  }))

  return <input ref={inputRef} />
}
```

## Custom hooks

Extract a custom hook when stateful behavior is shared by multiple components. Return a narrow API and document the
cleanup contract. Do not hide server-only logic behind a flag; split client and server modules.

## Strict Mode

Strict Mode intentionally double-invokes render, initializers, and Effects in development. If an Effect is not
idempotent or cleanup is incomplete, fix the Effect rather than removing `StrictMode`. Never disable Strict Mode to hide
a bug.

## Anti-patterns

```tsx anti-pattern
// Avoid: syncing props into state with an Effect.
useEffect(() => {
  setValue(initialValue)
}, [initialValue])

// Avoid: adding useEffectEvent to the dependency array or using it as an event handler prop.
useEffect(() => {
  logEvent()
}, [logEvent])

// Avoid: new snapshot identity on every call.
const snapshot = useSyncExternalStore(
  subscribe,
  () => ({ items: [] }),
  () => ({ items: [] }),
)
```

Also avoid missing cleanup (timers, listeners, subscriptions, fetches), disabled `exhaustive-deps` warnings without a
documented reason, and fetches in Effects when a Server Component or data library is the better owner.

## Validation

- Run `tsc --noEmit` with strict types and no `any`.
- Test mount, update, and unmount under `StrictMode`; assert listeners and timers are removed.
- Trigger abort paths and verify stale responses do not update state.
- Run `eslint-plugin-react-hooks` flat config and resolve dependency, purity, refs, and set-state rules.

## Sources

- [React reference: hooks](https://react.dev/reference/react/hooks) (accessed 2026-12-30).
- [useEffect](https://react.dev/reference/react/useEffect),
  [useEffectEvent](https://react.dev/reference/react/useEffectEvent), and
  [useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore) (accessed 2026-12-30).
- [React 19.2 release notes](https://react.dev/blog/2025/10/01/react-19-2) and
  [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-30).
- [ESLint plugin react-hooks](https://react.dev/reference/eslint-plugin-react-hooks) (accessed 2026-12-30).
