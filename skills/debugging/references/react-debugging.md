# React Debugging

**Version:** React 19.3.1, React DOM 19.3.1, React DevTools, Chrome DevTools Performance Tracks.

## Read this when

- Diagnosing render/Effect behavior, hydration mismatches, component stacks, error boundaries, or React performance.
- Interpreting Strict Mode double Effects or concurrent rendering behavior.

## React Developer Tools

- Browser extension (Chrome/Firefox/Edge) and standalone `react-devtools` for other browsers provide Components and
  Profiler panels. Inspect props, state, hooks, component boundaries, and what caused a render.
- Use the Profiler to record renders and identify costly components/commits; verify with the `react` skill before
  changing memoization.
- React 19.2 adds **Performance Tracks** to Chrome DevTools performance profiles:
  - **Scheduler track:** blocking vs transition priority work, waits, and what scheduled a render.
  - **Components track:** component tree rendered or running Effects with labels such as `Mount` and `Blocked`.
- Experimental React DevTools MCP/agent integrations may assist diagnostics; they are experimental and never required.
  Prefer stable panels/traces for reproducible evidence.

## Strict Mode and Effects (React 19.3)

React 19.3 runs Strict Mode Effects twice during hydration, matching client-rendered roots. A double Effect or duplicate
request in development Strict Mode is expected **if cleanup is correct**; it is not automatically a production bug.

- If duplicate work causes incorrect state/UI, look for missing or non-idempotent cleanup, un-aborted fetches, or
  missing `AbortController`.
- Do not disable Strict Mode to make symptoms disappear; fix setup/cleanup symmetry.
- Compare behavior in a production build to distinguish Strict Mode double-invocation from real bugs.

## Hydration mismatches

Hydration gaps usually mean server and client rendered different output: time/randomness, reading
`window`/`localStorage`/timezone/locale during render, browser-only values, invalid HTML nesting corrected by the
parser, or state seeded after mount.

- Find the first mismatching text/attribute/node; check server HTML vs client render with Sources/React DevTools.
- Use root `onRecoverableError` (or React 19.3 hydration/resource diagnostics) to capture mismatch details.
- Fix the source (use `useId`, `use(browser())`, Effects for client-only values, consistent locale/timezone); never mask
  with `suppressHydrationWarning` unless the difference is known/intentional one-level content.
- Verify under Strict Mode hydration and production build.

## Component stacks and errors

- React component stacks (via `captureOwnerStack`/DevTools) are more useful than raw DOM/JS stacks; read the nearest
  component owner.
- Capture errors at boundaries: error boundaries (`componentDidCatch`/fallback) and React 19 root error callbacks
  `onUncaughtError`, `onCaughtError`, `onRecoverableError`.
- Error boundaries do not catch event-handler or detached async errors; use explicit handling there.
- Strip component stacks in production reporting when they expose internal paths/implementation details (see
  production-debugging reference).

```tsx
import { createRoot } from 'react-dom/client'

const container = document.getElementById('root')
if (container) {
  createRoot(container, {
    onUncaughtError(error, errorInfo) {
      console.error('[react:uncaught]', error instanceof Error ? error.name : 'unknown', errorInfo.componentStack)
    },
    onCaughtError(error, errorInfo) {
      console.error('[react:caught]', error instanceof Error ? error.name : 'unknown', errorInfo.componentStack)
    },
    onRecoverableError(error) {
      console.error('[react:recoverable]', error instanceof Error ? error.name : 'unknown')
    },
  }).render(<App />)
}

function App() {
  return <main>App</main>
}
```

## Concurrent rendering behavior

Concurrent rendering can interrupt, discard, or replay renders. Side effects in render are bugs; console "render counts"
are not reliable measures of committed work. Use React DevTools/Performance Tracks and Profiler, not ad-hoc render
counters.

- `useEffectEvent` rules/lint failures are design feedback; fix the Effect/event structure rather than suppressing lint.
- `useSyncExternalStore` warnings (`getSnapshot` should be cached) indicate new snapshot objects per call; fix
  snapshot/subscribe stability.
- Duplicate Effects in development are expected; duplicate work in production is not.

## Anti-patterns

- Hiding hydration mismatches with `suppressHydrationWarning` or suppressing warnings.
- Disabling Strict Mode or React Compiler/lint checks to reproduce behavior.
- Logging inside render on hot paths, altering timing and hiding the bug.
- Assuming render counts equal commits under concurrent rendering.
- Treating expected dev Strict Mode double Effects as production bugs without checking production.
- Ignoring component stacks and debugging only minified DOM stacks.

## Validation

- Reproduce with React DevTools Components/Profiler and a production-vs-development comparison.
- For hydration issues, confirm first mismatching node and that `onRecoverableError` no longer fires after fix.
- Verify Effect cleanup symmetry under Strict Mode (mount → unmount → mount) with no leaked requests/listeners.
- Confirm error boundaries/root callbacks capture the expected errors and that tests cover the failing path.
- Use Performance Tracks to verify render priority/blocking hypotheses before optimizing.

## Sources

- [React Developer Tools](https://react.dev/learn/react-developer-tools) (accessed 2026-12-30).
- [React 19.2 release notes](https://react.dev/blog/2025/10/01/react-19-2) and
  [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-30).
- [createRoot](https://react.dev/reference/react-dom/client/createRoot),
  [hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot), and
  [captureOwnerStack](https://react.dev/reference/react/captureOwnerStack) (accessed 2026-12-30).
- [React Performance Tracks](https://react.dev/reference/dev-tools/react-performance-tracks) (accessed 2026-12-30).
