# React Debugging

**Version:** React 19.3.1, React DOM 19.3.1, React DevTools, Chrome DevTools Performance Tracks.

## Read this when

- Diagnosing render/Effect behavior, hydration mismatches, component stacks, error boundaries, or React performance.
- Interpreting Strict Mode double Effects or concurrent rendering behavior.

## React Developer Tools

- Browser extension (Chrome/Firefox/Edge) and standalone `react-devtools` provide Components/Profiler panels to inspect
  props, state, hooks, component boundaries, and render causes. Use Profiler to find costly commits; verify with the
  `react` skill before changing memoization.
- React 19.2 adds **Performance Tracks** to Chrome DevTools performance profiles:
  - **Scheduler track:** blocking vs transition priority work, waits, and what scheduled a render.
  - **Components track:** rendered/Effect-running tree with `Mount`, `Unmount`, `Reconnect`, and `Disconnect` labels
    (Scheduler subtrack shows `Blocking`).
  - **Server track:** `Server Requests` and `Server Components` correlate RSC/server work with client renders.
- Performance Tracks are development/profiling-build diagnostics; production tracing is disabled by default. Profiling
  records Scheduler work unless `<Profiler>`/React DevTools instrumentation is active, and Chrome extensibility APIs
  must be available for the extension tracks.
- Experimental React DevTools MCP/agent integrations are optional; prefer stable panels/traces for reproducible
  evidence.

## Strict Mode and Effects (React 19.3)

React 19.3 runs Strict Mode Effects twice during hydration, matching client-rendered roots. A double Effect or duplicate
request in development Strict Mode is expected **if cleanup is correct**; it is not automatically a production bug.

- If duplicate work causes incorrect state/UI, look for missing or non-idempotent cleanup, un-aborted fetches, or
  missing `AbortController`.
- Do not disable Strict Mode to make symptoms disappear; fix setup/cleanup symmetry.
- Compare behavior in a production build to distinguish Strict Mode double-invocation from real bugs.

## End-to-end hydration debugging workflow (own this in one place)

Use this workflow for any hydration mismatch across App Router, standalone React DOM, and browser checks.

1. **Reproduce in a clean dev render** (`next dev` or a Strict Mode React DOM root); note route/component and mismatch
   type (text, attribute, structure).
2. **Use the dev JSX diff:** React's hydration warning shows inconsistent server/client output; in App Router use the
   dev overlay **Errors** panel, MCP `get_errors`, or the terminal/console diff. Copy exact warning text/stack.
3. **Find the first divergent node:** compare server HTML (View Source/Network document) with first client render in
   Elements/React DevTools; ignore downstream differences until it is understood.
4. **Check common causes:** `Date`/`Math.random()`, `window`/`localStorage`/`navigator` during render, locale/timezone
   differences, invalid HTML nesting, state seeded after mount, extensions/translation, CDN minification, CSS-in-JS, and
   iOS detector scripts.
5. **Apply the owning fix:** move browser-only work to Effects/events, use `useId()` for generated IDs, pass consistent
   locale/timezone data, or render a client-only subtree with `use(browser())` inside `<Suspense>` (Client Component,
   import from `react-dom`) or Next.js `dynamic(..., { ssr: false })`. Never mask with `suppressHydrationWarning` unless
   the one-level difference is known/intentional.
6. **Custom React DOM roots:** log `onRecoverableError(error, errorInfo)` and inspect `error.cause`; production may
   report minified hydration error **#418** (`react.dev/errors/418`). App Router authors rely on overlay/`get_errors`.
7. **Verify under Strict Mode hydration and a production build;** add a regression test where feasible.

```tsx
// app/components/local-time/LocalTime.tsx
'use client'

import { Suspense, use } from 'react'
import { browser } from 'react-dom'

function BrowserTime() {
  // browser() resolves true on the client and false during server rendering.
  const isBrowser = use(browser())
  return <time>{isBrowser ? new Date().toLocaleTimeString() : 'Loading time'}</time>
}

export function LocalTime() {
  return (
    <Suspense fallback={<span>Loading time</span>}>
      <BrowserTime />
    </Suspense>
  )
}
```

## Component stacks and errors

- React component stacks (via `captureOwnerStack`/DevTools) are more useful than raw DOM/JS stacks; read the nearest
  component owner. `captureOwnerStack()` is **development-only**: it returns `null` outside React functions and
  `undefined` in production builds, so guard it with `NODE_ENV`/namespace import and never rely on it in production.
- Capture errors at boundaries: error boundaries (`componentDidCatch`/fallback) and React 19 root error callbacks
  `onUncaughtError`, `onCaughtError`, `onRecoverableError`.
- Error boundaries do not catch event-handler or detached async errors; use explicit handling there.
- Strip component stacks in production reporting when they expose internal paths/implementation details; log route and
  error digest with the name/message so issues can be correlated without leaking internals.

```tsx
// app/main.tsx
import * as React from 'react'
import { createRoot } from 'react-dom/client'

function devOwnerStack(): string | null | undefined {
  // Development-only API; avoid the named import so production bundles stay safe.
  if (process.env.NODE_ENV === 'production') return undefined
  return React.captureOwnerStack?.()
}

function logError(kind: string, error: unknown, componentStack?: string | null): void {
  const name = error instanceof Error ? error.name : 'UnknownError'
  const digest =
    typeof error === 'object' && error !== null && 'digest' in error && typeof error.digest === 'string'
      ? error.digest
      : undefined
  console.error(`[react:${kind}]`, {
    route: window.location.pathname,
    name,
    digest,
    ownerStack: devOwnerStack(),
    componentStack: process.env.NODE_ENV === 'production' ? undefined : componentStack,
  })
}

const container = document.getElementById('root')
if (container) {
  createRoot(container, {
    onUncaughtError(error, errorInfo) {
      logError('uncaught', error, errorInfo.componentStack)
    },
    onCaughtError(error, errorInfo) {
      logError('caught', error, errorInfo.componentStack)
    },
    onRecoverableError(error, errorInfo) {
      logError('recoverable', error, errorInfo.componentStack)
    },
  }).render(<App />)
}

function App() {
  return <main>App</main>
}
```

## Concurrent rendering behavior

Concurrent rendering can interrupt, discard, or replay renders. Side effects in render are bugs; console "render counts"
are not reliable measures of committed work. Use React DevTools/Performance Tracks and Profiler instead.

- `useEffectEvent` lint failures and `useSyncExternalStore` "getSnapshot should be cached" warnings are design feedback;
  fix Effect/event and snapshot/subscribe stability rather than suppressing lint.
- Duplicate Effects in development are expected; duplicate work in production is not.

## Anti-patterns

- Hiding hydration mismatches with `suppressHydrationWarning` or suppressing warnings.
- Disabling Strict Mode or React Compiler/lint checks to reproduce behavior; logging in render hot paths.
- Assuming render counts equal commits under concurrent rendering, or treating dev double Effects as production bugs.
- Ignoring component stacks or calling `captureOwnerStack` in production/via named import.

## Validation

- Reproduce with React DevTools and a production-vs-development comparison; complete the hydration workflow (first
  mismatching node, no warnings/`onRecoverableError` after fix).
- Verify Strict Mode Effect cleanup symmetry and error boundaries/root callbacks; use Performance Tracks for priority
  hypotheses before optimizing, and confirm tracks are not expected in production.

## Sources

- [React Developer Tools](https://react.dev/learn/react-developer-tools) (accessed 2026-12-30).
- [React 19.2 release notes](https://react.dev/blog/2025/10/01/react-19-2) and
  [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-30).
- [createRoot](https://react.dev/reference/react-dom/client/createRoot),
  [hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot), and
  [captureOwnerStack](https://react.dev/reference/react/captureOwnerStack) (accessed 2026-12-30).
- [React Performance Tracks](https://react.dev/reference/dev-tools/react-performance-tracks) (accessed 2026-12-30).
- [`browser()`](https://react.dev/reference/react-dom/browser) and [React error #418](https://react.dev/errors/418)
  (accessed 2026-12-30).
