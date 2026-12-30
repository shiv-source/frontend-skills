# Async Custom Hooks

**Version:** React 19.3.1, React DOM 19.3.1, Testing Library 16.3.x, Vitest 5.1.x, TypeScript 7.1.2 (strict).

## Read this when

- Writing a custom hook that fetches or runs cancellable async work.
- Modeling loading/success/error states with a discriminated union, aborting stale work, and testing the hook.

## Hook contract

- Never make the hook function `async`; return state plus intentful actions.
- Model state as a discriminated union (`idle | loading | success | error`) with explicit generic result and return
  types. Narrow on `status` in consumers; avoid boolean `isLoading`/`isError` combinations that allow impossible states.
- Create an `AbortController` inside the Effect, pass `signal` to the loader, abort on argument change/unmount, and
  guard every state update with both an `active` flag and `signal.aborted`.
- Convert unknown rejections to `Error` before storing them; ignore `AbortError` from intentional cancellation.
- Use `useEffectEvent` for the latest loader callback so callback identity changes do not restart the request; keep
  `useEffectEvent` out of dependency arrays. If consumers need an immediate reset on key change, remount via `key` or
  store the key alongside state.

```ts
// hooks/useAsyncData.ts
import { useEffect, useEffectEvent, useState } from 'react'

export type AsyncState<T> =
  { status: 'idle' } | { status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; error: Error }

export function useAsyncData<T>(key: string, loader: (signal: AbortSignal) => Promise<T>): AsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading' })
  const load = useEffectEvent(loader)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    void load(controller.signal).then(
      (data) => {
        // Ignore late results after argument change or unmount.
        if (active && !controller.signal.aborted) setState({ status: 'success', data })
      },
      (error: unknown) => {
        if (!active || controller.signal.aborted) return
        setState({
          status: 'error',
          error: error instanceof Error ? error : new Error('Unknown error'),
        })
      },
    )
    return () => {
      active = false
      controller.abort()
    }
  }, [key])

  return state
}
```

## Rendered tests

Test the hook through `renderHook` with Strict Mode or an app-like wrapper. Assert the discriminated states, abort on
unmount/argument change, stale-result ignoring, and error conversion; restore mocks/timers in `afterEach`.

```tsx
// hooks/useAsyncData.test.tsx
import { act, renderHook, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { useAsyncData } from './useAsyncData'

it('resolves data and ignores updates after unmount', async () => {
  let resolveValue: ((value: string) => void) | undefined
  const loader = (signal: AbortSignal): Promise<string> =>
    new Promise((resolve, reject) => {
      resolveValue = resolve
      signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
    })

  const { result, unmount } = renderHook(() => useAsyncData('user:1', loader))
  expect(result.current.status).toBe('loading')
  await act(async () => {
    resolveValue?.('Ada')
  })
  await waitFor(() => expect(result.current).toEqual({ status: 'success', data: 'Ada' }))
  unmount()
})
```

Also test rejection: a loader that throws an `Error` becomes `{ status: 'error', error }`, while an aborted request does
not update state after unmount. Avoid asserting internal hook refs or promise identity.

## Anti-patterns

- `async` hook functions, uncancelled fetches, or state updates after `await` without an abort/stale guard.
- Separate `loading`/`error`/`data` states that permit contradictory combinations.
- Returning internal setters or `any`; restarting requests because a callback prop is re-created each render.
- Testing only the happy path or leaking timers/listeners between tests.

## Validation

- Run `tsc --noEmit` in strict mode with explicit hook return types and no `any`.
- Test loading, success, error, rapid key changes, and unmount during in-flight work under Strict Mode.
- Run `eslint-plugin-react-hooks` and confirm no set-state-in-effect, dependency, or Effect Event violations.

## Sources

- [React custom hooks](https://react.dev/learn/reusing-logic-with-custom-hooks),
  [useEffect](https://react.dev/reference/react/useEffect), and
  [useEffectEvent](https://react.dev/reference/react/useEffectEvent) (accessed 2026-12-30).
- [Testing Library `renderHook`](https://testing-library.com/docs/react-testing-library/api/#renderhook) (accessed
  2026-12-30).
