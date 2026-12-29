# Error Handling and Recovery

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Adding error boundaries, reset/retry UI, root error callbacks, or hydration error reporting.
- Debugging why an event or async error was not caught by an error boundary.

## What error boundaries catch

An error boundary is a class component implementing `static getDerivedStateFromError` (or `componentDidCatch`). It
catches errors thrown during render, lifecycle methods, and constructors in its subtree. It does **not** catch:

- errors in event handlers;
- errors in async callbacks that are not scheduled by React (timers, unawaited promises outside a transition);
- errors thrown in the boundary itself.

Handle event-handler errors with explicit `try`/`catch` and surface a safe message or state. Errors thrown inside a
transition (`startTransition`/`useTransition`) bubble to the nearest error boundary. Error boundaries catch promise
rejections rendered through `use()` only when the promise is read inside a Suspense subtree wrapped by the boundary.

```tsx
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { captureOwnerStack } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
  fallback: (reset: () => void) => ReactNode
  onError?: (error: Error, componentStack: string) => void
}

interface ErrorBoundaryState {
  error: Error | null
  resetKey: number
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null, resetKey: 0 }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (this.state.error === null) {
      this.setState({ error })
    }
    const ownerStack = captureOwnerStack() ?? ''
    this.props.onError?.(error, info.componentStack ? `${info.componentStack}\n${ownerStack}` : ownerStack)
  }

  private reset = (): void => {
    this.setState((state) => ({ error: null, resetKey: state.resetKey + 1 }))
  }

  render(): ReactNode {
    if (this.state.error) return this.props.fallback(this.reset)
    return <div key={this.state.resetKey}>{this.props.children}</div>
  }
}
```

Use a key on the boundary or on the rendered subtree when a new route/entity should discard stale state. Fallback UI
should be useful and accessible: explain what failed, provide a retry action, and keep a way to navigate away. Do not
show raw internal error messages or stack traces to users.

## Root error callbacks

`createRoot` and `hydrateRoot` accept `onUncaughtError`, `onCaughtError`, and `onRecoverableError`. Use them to report
errors consistently to your telemetry sink without swallowing React's recovery path.

```tsx
import { hydrateRoot } from 'react-dom/client'
import { App } from './App'

function report(error: unknown, context: string): void {
  const message = error instanceof Error ? error.message : 'Unknown error'
  console.error(`[${context}] ${message}`)
}

hydrateRoot(document.getElementById('root')!, <App />, {
  onUncaughtError: (error, errorInfo) => report(error, 'uncaught'),
  onCaughtError: (error, errorInfo) => report(error, 'caught'),
  onRecoverableError: (error, errorInfo) => report(error, 'recoverable'),
})
```

- `onUncaughtError` fires for errors not handled by a boundary.
- `onCaughtError` fires for errors handled by an error boundary, which is useful for telemetry.
- `onRecoverableError` fires for recoverable hydration errors. React re-renders on the client, but the mismatch still
  needs a root-cause fix.

## Hydration recovery

Hydration mismatches mean the server and client rendered different output: time or randomness, reading `window`,
`localStorage`, or timezone-dependent values during render, or state seeded after mount. Find the first differing text
or attribute and fix its source. `suppressHydrationWarning` is a one-level escape hatch for known intentional
differences only (for example a local timestamp); never use it to hide a real mismatch.

- Derive locale/timezone consistently on server and client, or render the difference after mount inside an Effect with a
  stable placeholder.
- Do not generate random IDs during render; use `useId`.
- Use `use(browser())` with `browser` from `react-dom` to opt browser-only render paths out of server rendering instead
  of `typeof window` branching that breaks hydration.
- Report hydration mismatches in development and production with `onRecoverableError`; do not silence them.

## `captureOwnerStack`

`captureOwnerStack()` returns the owner component stack for the currently executing component render; call it inside
`componentDidCatch` or an error handler to attribute the error to the nearest component owner. Strip component stacks in
production logs when they expose implementation details, file paths, or sensitive data.

## Event and async errors

- Wrap `async` event handlers in `try`/`catch` and set a typed error state for user-facing feedback.
- Guard against stale async responses with an `AbortController`; ignore `AbortError`.
- For fetch failures in a client component, render an inline error with retry rather than throwing.
- In Server Components and Server Functions, model expected errors as return values; the framework owns thrown error
  serialization and digest. Do not pass raw server error messages to the client.

## Anti-patterns

- Relying on an error boundary to catch event-handler, timer, or detached async callback errors.
- Using `suppressHydrationWarning` to hide a mismatch instead of finding the divergent value.
- Rendering `error.message`, stack traces, database errors, or secrets in fallback UI or client props.
- Reporting the same error twice from both a boundary's `componentDidCatch` and root `onUncaughtError` without
  deduplication.
- Resetting a boundary without actually fixing the condition that threw, causing an infinite retry loop.
- Throwing during render for expected validation failures instead of returning action/UI state.

## Validation

- Test each boundary path: render error, fallback render, reset/retry, and success after retry.
- Test event-handler failures and async rejections separately from render errors.
- Verify `onUncaughtError`, `onCaughtError`, and `onRecoverableError` receive the expected errors in a test or
  development console.
- Reproduce a hydration mismatch intentionally and confirm `onRecoverableError` reports it without
  `suppressHydrationWarning`.
- Run `tsc --noEmit`; type error payloads and `error`/`errorInfo` callbacks without `any`.

## Sources

- [React error boundary reference](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary)
  (accessed 2026-12-30).
- [createRoot](https://react.dev/reference/react-dom/client/createRoot) and
  [hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot) (accessed 2026-12-30).
- [captureOwnerStack](https://react.dev/reference/react/captureOwnerStack) (accessed 2026-12-30).
- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-30).
