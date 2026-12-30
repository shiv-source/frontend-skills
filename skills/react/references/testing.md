# React Testing

**Version:** React 19.3.1, React DOM 19.3.1, Testing Library 16.3.x, `user-event` 14.6.x, Vitest 5.1.x, TypeScript 7.1.2
(strict).

## Read this when

- Writing or reviewing React component, hook, form, Suspense, error-boundary, or hydration tests.
- Choosing queries, `user-event`, `act`, Strict Mode setup, or test doubles.

## Principles

Test user-visible behavior, not implementation details. Query by role, name, and label first; use `data-testid` only as
a last resort. Prefer `@testing-library/user-event` over `fireEvent` because it models real pointer, keyboard, focus,
and clipboard behavior. Use `@testing-library/react` with the project's test runner (Vitest or Jest) and a DOM
environment.

- Render components inside `StrictMode` in tests so Effect cleanup bugs surface during development runs.
- Use async queries (`findByRole`, `waitFor`) for async UI; avoid arbitrary sleeps.
- Mock at network or module boundaries, not internal hook state. Restore mocks and clean up resources after each test.
- React Compiler does not remove the need to test behavior. Run tests with the project's actual compiler and lint
  configuration.

```ts fragmentx
import { StrictMode, useState } from 'react'
import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, test } from 'vitest'

function Counter() {
  const [count, setCount] = useState(0)
  return (
    <div>
      <p>Count: {count}</p>
      <button type="button" onClick={() => setCount((value) => value + 1)}>
        Increment
      </button>
    </div>
  )
}

test('increments the counter on user click', async () => {
  const user = userEvent.setup()
  render(
    <StrictMode>
      <Counter />
    </StrictMode>,
  )
  await user.click(screen.getByRole('button', { name: /increment/i }))
  expect(screen.getByText('Count: 1')).toBeDefined()
})
```

## Async `act`

Testing Library wraps most interactions in `act` automatically. Call `act` directly only when you update state outside
its helpers (manual stores, timers, promise resolution in a custom hook). Prefer `await act(async () => { ... })`;
synchronous `act` hides missed async updates. Configure the global `IS_REACT_ACT_ENVIRONMENT` flag when testing outside
Testing Library's renderer.

```ts fragmentx
import { act, renderHook } from '@testing-library/react'
import { useEffect, useState } from 'react'
import { expect, test } from 'vitest'

function useLoadedFlag(): boolean {
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => {
      if (active) setLoaded(true)
    })
    return () => {
      active = false
    }
  }, [])
  return loaded
}

test('updates a custom hook asynchronously', async () => {
  const { result } = renderHook(() => useLoadedFlag())
  await act(async () => {
    await Promise.resolve()
  })
  expect(result.current).toBe(true)
})
```

## Forms, Actions, Suspense, and errors

- **Forms/actions:** use `userEvent` to type and submit; assert pending state, field errors, status messages, and
  optimistic updates. Test `useActionState` with a client action or mock the server action.
- **Suspense:** render under a Suspense boundary with a controllable promise. Wrap the initial Suspense render in
  `await act(async () => { ... })`, assert the fallback, resolve the promise inside another awaited `act`, and assert
  the revealed content with `findBy...` so the suspended update settles inside `act`.
- **Error boundaries:** render a component that throws inside the boundary and assert the fallback and reset path. Spy
  on console errors for expected throws and restore the spy afterward.
- **Hydration:** test server render plus `hydrateRoot` in a DOM environment when the project supports it, or cover the
  hydration-sensitive component in an end-to-end browser test. Assert no recoverable error callback fires.
- **Timers:** use `vi.useFakeTimers()` only when testing timers, advance timers inside `act`, and restore real timers
  afterward.

```tsx
// components/reader/Reader.test.tsx
import { Suspense, use } from 'react'
import { act, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'

test('shows a fallback while suspending then resolves', async () => {
  let resolveData: (value: string) => void = () => {}
  const promise = new Promise<string>((resolve) => {
    resolveData = resolve
  })

  function Reader({ data }: { data: Promise<string> }) {
    return <p>{use(data)}</p>
  }

  await act(async () => {
    render(
      <Suspense fallback={<p>Loading</p>}>
        <Reader data={promise} />
      </Suspense>,
    )
  })
  expect(screen.getByText('Loading')).toBeDefined()
  await act(async () => {
    resolveData('Ready')
  })
  expect(await screen.findByText('Ready')).toBeDefined()
})
```

For actions, render the form, use `userEvent` to submit, and assert pending, field-error, optimistic, and success states
with `findByRole`/`findByText`. Mock the server action at the module boundary and restore the mock after each test.

## Actions, optimistic UI, error boundaries, and hydration

```tsx
// app/features/messages/MessageList.test.tsx
import { useOptimistic, useTransition } from 'react'
import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, test } from 'vitest'

type Message = { id: string; text: string }

function MessageList({ messages, send }: { messages: readonly Message[]; send: (text: string) => Promise<void> }) {
  const [optimistic, addOptimistic] = useOptimistic(messages, (current: readonly Message[], text: string) => [
    ...current,
    { id: crypto.randomUUID(), text },
  ])
  const [isPending, startTransition] = useTransition()
  return (
    <div>
      {optimistic.map((message) => (
        <p key={message.id}>{message.text}</p>
      ))}
      <button
        type="button"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            addOptimistic('Hello')
            await send('Hello')
          })
        }
      >
        Send
      </button>
    </div>
  )
}

test('shows an optimistic message', async () => {
  const user = userEvent.setup()
  let resolveSend: (() => void) | undefined
  const send = (): Promise<void> =>
    new Promise((resolve) => {
      resolveSend = resolve
    })
  render(<MessageList messages={[]} send={send} />)
  await user.click(screen.getByRole('button', { name: /send/i }))
  expect(await screen.findByText('Hello')).toBeDefined()
  resolveSend?.()
})
```

For error-boundary tests, render a component that throws inside the boundary, assert fallback/reset UI, and spy on
`console.error` for expected throws; restore the spy in `afterEach`. For root callbacks use a real `createRoot`
container and assert `onCaughtError`/`onUncaughtError` receive the handled/unhandled errors. For hydration, render
server HTML then `hydrateRoot` with `onRecoverableError` and assert it is not called after the fix; keep `StrictMode`
wrappers consistent across tests and production/dev runs.

## Compiler-enabled tests and `<Profiler>`

- Run tests with the app's React Compiler config so compiled/skipped components are covered.
- Use `<Profiler>` to assert render behavior or record duration; never assert exact milliseconds in CI.
- Do not disable `eslint-plugin-react-hooks` rules in tests to make failing components pass.

## Anti-patterns

- Asserting on internal state, hook call counts, or component instances instead of rendered behavior.
- Using `fireEvent` when `user-event` models the interaction more realistically.
- Wrapping everything in synchronous `act` and ignoring pending promises.
- Leaving `vi.useFakeTimers()` or a mocked `fetch` active for later tests.
- Testing only happy paths; omitting pending/error/empty/retry/cleanup cases or using `data-testid` everywhere.

## Validation

- Run the suite with `StrictMode` enabled and confirm no console errors or state-update-after-unmount warnings.
- Assert network mocks and timers are restored after each test; check for leaked listeners.
- Typecheck test files with strict TypeScript (`tsc --noEmit`) and no `any`.
- Run tests in the production build or with the compiler enabled when changing compiler configuration.

## Sources

- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) and
  [user-event](https://testing-library.com/docs/user-event/intro) (accessed 2026-12-30).
- [React reference: act](https://react.dev/reference/react/act) (accessed 2026-12-30).
- [React Profiler reference](https://react.dev/reference/react/Profiler) (accessed 2026-12-30).
- [Vitest documentation](https://vitest.dev/guide/) (accessed 2026-12-30).
