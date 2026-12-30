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

Handle event-handler errors with explicit `try`/`catch` and surface a safe message or state. The `startTransition`
returned by `useTransition` is associated with the component, so throws inside it reach the nearest error boundary. The
standalone `startTransition` import is not associated with a component: throws/rejected promises are reported with
`reportError` rather than an error boundary, so catch them explicitly or use `useTransition`/actions. Error boundaries
catch promise rejections rendered through `use()` only when the promise is read inside a Suspense subtree wrapped by the
boundary.

```tsx
// components/error-boundary/ErrorBoundary.tsx
import * as React from 'react'

interface ErrorBoundaryProps {
  children: React.ReactNode
  fallback: (reset: () => void) => React.ReactNode
  onError?: (error: Error, componentStack: string) => void
}

interface ErrorBoundaryState {
  error: Error | null
  resetKey: number
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null, resetKey: 0 }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // getDerivedStateFromError owns fallback state; report here only.
    this.props.onError?.(error, info.componentStack ?? '')
  }

  private reset = (): void => {
    this.setState((state) => ({ error: null, resetKey: state.resetKey + 1 }))
  }

  render(): React.ReactNode {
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
// main.tsx
import * as React from 'react'
import { hydrateRoot } from 'react-dom/client'

function App() {
  return <main>Hello</main>
}

function report(error: unknown, context: string, componentStack?: string): void {
  const message = error instanceof Error ? error.message : 'Unknown error'
  const ownerStack = process.env.NODE_ENV !== 'production' ? (React.captureOwnerStack?.() ?? '') : ''
  const stack = [componentStack, ownerStack].filter(Boolean).join('\n')
  console.error(`[${context}] ${message}`, stack)
}

const container = document.getElementById('root')
if (!container) throw new Error('Missing #root container')

hydrateRoot(container, <App />, {
  onUncaughtError: (error, errorInfo) => report(error, 'uncaught', errorInfo.componentStack),
  onCaughtError: (error, errorInfo) => report(error, 'caught', errorInfo.componentStack),
  onRecoverableError: (error, errorInfo) => report(error, 'recoverable', errorInfo.componentStack),
})
```

- `onUncaughtError` fires for errors not handled by a boundary.
- `onCaughtError` fires for errors handled by an error boundary, which is useful for telemetry.
- `onRecoverableError` fires for recoverable hydration errors. React re-renders on the client, but the mismatch still
  needs a root-cause fix. Pass a `resetKeys`-style prop or key to the boundary/subtree when route/entity identity
  changes so stale error state is discarded.

## Hydration recovery

Hydration mismatches mean the server and client rendered different output: time or randomness, reading `window`,
`localStorage`, or timezone-dependent values during render, or state seeded after mount. Find the first differing text
or attribute and fix its source. `suppressHydrationWarning` is a one-level escape hatch for known intentional
differences only (for example a local timestamp); never use it to hide a real mismatch.

- Derive locale/timezone consistently on server and client, or render browser-only values with `use(browser())` from
  `react-dom` inside a `<Suspense>` boundary with a server fallback. `use(browser())` must run in a Client Component
  (`'use client'` in RSC apps); without a boundary the server render fails. Do not patch mismatches after mount with an
  Effect or `typeof window` branching.
- Do not generate random IDs during render; use `useId`.
- Report hydration mismatches in development and production with `onRecoverableError`; test that the callback does not
  fire after the fix and do not silence mismatches.

## `captureOwnerStack`

`captureOwnerStack()` returns the owner component stack for the currently executing React context. It is
development-only: it is exported only in development builds (`undefined` in production) and returns `null` outside
component render, Effects, React event handlers, and root error callbacks
(`onCaughtError`/`onRecoverableError`/`onUncaughtError`). Use a namespace import and guard with
`process.env.NODE_ENV !== 'production'` so production bundles never call it; prefer capturing it in root error callbacks
over `componentDidCatch`, which is not a documented call site. Strip component stacks in production logs when they
expose implementation details, file paths, or sensitive data.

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
- Exercise guarded `captureOwnerStack` from root error callbacks in development; confirm production builds do not call
  it.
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
