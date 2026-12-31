# React 18.3 → 19.0 Runtime Compatibility

**Version:** React 18.3.x → 19.0.x.

## Read this when

- A `R19.0-04/05/06/07` trigger appears and you need the behavior explanation or resolution.

## Render error reporting (R19.0-04)

Render errors are no longer caught and re-thrown: uncaught errors go to `window.reportError`, caught errors to
`console.error`, and `createRoot`/`hydrateRoot` accept `onUncaughtError`/`onCaughtError`/`onRecoverableError`. The SSR
layout-effect warning is removed. Review global handlers, error reporting, tests asserting thrown errors/duplicate logs,
SSR recovery, and layout-effect snapshots; do not assume the old re-throw path.

## Ref cleanup compatibility (R19.0-05)

Ref callbacks may return cleanup functions; React calls that cleanup instead of the ref with `null` on unmount when
cleanup is returned. TypeScript rejects other return values. Check ref callbacks, cleanup, `useImperativeHandle`, and
implicit arrow returns; make cleanup idempotent, remove implicit returns, and do not convert working `forwardRef`.

## StrictMode behavior (R19.0-06)

During development double rendering, `useMemo` and `useCallback` reuse memoized results from the first render, and
StrictMode double-invokes ref callbacks on initial mount to simulate Suspense replacement. Affected surfaces are
development refs/effects and memoized values. Ensure ref callbacks and cleanup handle repeated invocation; do not
suppress StrictMode.

## Suspense, hydration, extensions, and scheduling (R19.0-07)

When a component suspends, React commits the nearest fallback first, then pre-warms siblings; Suspense throttling drops
from 500 ms to 300 ms, updates schedule on a microtask, and sync/default/continuous lanes batch. Hydration reports one
mismatch diff; third-party/extension tags are skipped and extension styles preserved. Popstate transitions are
synchronous, `toggle`/`beforetoggle` are discrete events, `React.Children` suspends thenables/lazy, `flushSync` drains
queued updates even when something throws, and infinite render-phase updates are detected. Exercise fallback timing,
hydration/snapshots, extensions, popstate, batching, and loops; fix real mismatches without hiding warnings.

## Sources

- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React v19 release post](https://react.dev/blog/2024/12/05/react-19) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
