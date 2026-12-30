# Custom Hooks

**Version:** React 19.3.1, React DOM 19.3.1, React Compiler 1.0.0, TypeScript 7.1.2 (strict).

## Read this when

- Extracting reusable stateful logic from components into a custom hook.
- Designing, typing, placing, cleaning up, or testing a `use...` function.

## When to extract a hook

Extract a custom hook when stateful or effectful behavior is shared by more than one component, or when a component's
logic is complex enough that isolating it makes the behavior independently testable. A hook is a contract for reusing
stateful logic, not a way to wrap a single `useState` or `useContext` call and rename it.

- Keep state in the component when only one component uses it and no reuse or testability benefit exists.
- Extract when the same synchronization, subscription, debounce, form, or async lifecycle appears twice.
- Prefer a plain helper function for pure transformations with no hooks or lifecycle.
- Hooks compose: a custom hook may call other hooks, but must follow the Rules of Hooks at every level.
- Do not hide server-only code or data access behind a client hook; split client and server modules instead.

## Placement and naming

- Name hooks `use` + a verb/noun (`useDebouncedValue`, `useCartCount`, `useMediaQuery`). One authored hook per file with
  a matching filename (`hooks/useDebouncedValue.ts`). Typed framework binding modules may group wrappers (for example
  Redux `app/store/hooks.ts` exporting `useAppSelector`, `useAppDispatch`, and `useAppStore`).
- App-wide hooks live in `hooks/`; feature-only hooks live in `features/<feature>/hooks/`; a hook used by one component
  can sit beside that component until shared.
- Export the hook as a named export with explicit parameter and return types. Import hooks directly, not through a root
  barrel.
- Keep hooks framework-agnostic where possible; a hook that uses browser APIs is client-only and must not run during
  server rendering.

## Design a narrow, typed contract

- Give every exported hook an explicit return type. Let TypeScript infer internal locals, not the public API.
- Return an object when there are several values or actions; use a readonly tuple only for a pair that mirrors
  `useState`. Avoid returning internal setters — expose intentful actions (`increment`, `reset`, `cancel`).
- Avoid boolean flag explosions; use a discriminated union for loading/error/success state and narrow exhaustively.
- Preserve input types with generics and constraints rather than widening to `unknown` or `any`.

```ts
// hooks/useDebouncedValue.ts
import { useEffect, useState } from 'react'

export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
```

```ts
// features/selection/hooks/useSelection.ts
import { useState } from 'react'

export interface UseSelectionResult<T> {
  selected: readonly T[]
  toggle: (item: T) => void
  clear: () => void
}

export function useSelection<T extends { id: string }>(items: readonly T[]): UseSelectionResult<T> {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set())
  const selected = items.filter((item) => selectedIds.has(item.id))

  function toggle(item: T): void {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(item.id)) next.delete(item.id)
      else next.add(item.id)
      return next
    })
  }

  function clear(): void {
    setSelectedIds(new Set())
  }

  return { selected, toggle, clear }
}
```

## Effects, async work, and cleanup

Every resource a hook creates belongs to that hook and must be released in an Effect cleanup (or in a `finally` block
for one-shot work). A hook must never leave listeners, timers, observers, subscriptions, sockets, or requests running
after unmount.

- Fetch with `AbortController`, pass `signal`, ignore `AbortError`, and guard state updates so stale responses cannot
  overwrite newer input. Abort the previous request when arguments change.
- Use `useEffectEvent` for callbacks read from an Effect that should not re-run the subscription when their identity
  changes; call Effect Events only from that Effect, and never add them to dependencies.
- Do not make a hook function `async`; return state and actions, and keep promises inside event handlers/Effects.
- Derive values during render instead of synchronizing them with an Effect. Use `useSyncExternalStore` for external
  stores with a cached, stable snapshot and a server snapshot.
- Do not add `useCallback`/`useMemo` by default: React Compiler handles memoization when enabled. Stabilize a callback
  manually only when a non-React consumer requires identity stability, or profiling proves a need in an uncompiled
  component.
- Never suppress `eslint-plugin-react-hooks` rules; fix the dependency, purity, or cleanup problem instead.
- For full examples, see the async hooks reference (discriminated async state with `AbortController`) and the
  external-store hooks reference (`useSyncExternalStore` subscriptions with server snapshots).

## Testing hooks

Test the observable contract with `renderHook`, a realistic wrapper, and the same Strict Mode behavior as the app.
Assert cleanup on unmount rather than internal hook state. Use fake timers only for timer-driven hooks and restore real
timers after each test.

```tsx
// hooks/useDebouncedValue.test.tsx
import { act, renderHook } from '@testing-library/react'
import { StrictMode, type ReactNode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useDebouncedValue } from './useDebouncedValue'

const wrapper = ({ children }: { children: ReactNode }) => <StrictMode>{children}</StrictMode>

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('debounces updates and clears its timer on unmount', () => {
  const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout')
  const { result, rerender, unmount } = renderHook(({ value }: { value: string }) => useDebouncedValue(value, 200), {
    initialProps: { value: 'a' },
    wrapper,
  })

  rerender({ value: 'ab' })
  act(() => vi.advanceTimersByTime(199))
  expect(result.current).toBe('a')
  act(() => vi.advanceTimersByTime(1))
  expect(result.current).toBe('ab')

  const callsBeforeUnmount = clearTimeoutSpy.mock.calls.length
  unmount()
  expect(clearTimeoutSpy.mock.calls.length).toBeGreaterThan(callsBeforeUnmount)
})
```

For provider-dependent hooks, wrap them in the real provider (or the test store) and assert behavior through the
returned API. Add an explicit test for cancellation or stale responses when a hook fetches or subscribes.

## Anti-patterns

```tsx anti-pattern
// Avoid: a renamed single hook with no reusable contract.
export function useOpenState(initial: boolean) {
  return useState(initial)
}

// Avoid: returning internal setters and leaking implementation details.
export function useUser() {
  const [user, setUser] = useState(null)
  return { user, setUser }
}
```

- Hooks that hide server-only imports, secrets, or authentication checks in a client bundle.
- Effects that synchronize props into state or refetch on every render because callbacks are unstable.
- Missing cleanup for timers, listeners, fetches, subscriptions, or observer instances.
- Hooks that return `any`, use non-null assertions, or expose untyped setters.
- Conditional hook calls or hooks called after early returns.

## Validation

- Run `tsc --noEmit` in strict mode; exported hooks have explicit return types and no `any` or unsafe casts.
- Test mount, update, and unmount under `StrictMode`; assert timers/listeners/requests are cleaned up and stale results
  are ignored.
- Run `eslint-plugin-react-hooks` and resolve dependency, purity, refs, and set-state-in-effect reports.
- Verify the hook is imported by at least two consumers or has a focused standalone test justifying extraction.

## Sources

- [React: Reusing Logic with Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks) and
  [Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks) (accessed 2026-12-30).
- [React: useEffect](https://react.dev/reference/react/useEffect),
  [useEffectEvent](https://react.dev/reference/react/useEffectEvent), and
  [useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore) (accessed 2026-12-30).
- [Testing Library: `renderHook`](https://testing-library.com/docs/react-testing-library/api/#renderhook) (accessed
  2026-12-30).
- [TypeScript: Generics](https://www.typescriptlang.org/docs/handbook/2/generics.html) (accessed 2026-12-30).
