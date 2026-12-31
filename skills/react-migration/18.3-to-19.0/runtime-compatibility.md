# React 18.3 → 19.0 Runtime Compatibility

**Version:** React 18.3.x → 19.0.x.

## Read this when

- A `R19.0-04/05/06/07` trigger appears and you need the behavior explanation or resolution.

## Render error reporting (R19.0-04)

Errors in render are no longer caught and re-thrown. Uncaught errors report to `window.reportError`; errors caught by an
Error Boundary report to `console.error`. `createRoot` and `hydrateRoot` accept `onUncaughtError`, `onCaughtError`, and
`onRecoverableError` callbacks. Affected surfaces are global error handlers, error reporting, tests asserting thrown
errors or duplicate logs, and SSR recovery. Review custom reporting and tests; do not assume the old re-throw path.

## Refs as props and cleanup (R19.0-05)

`ref` is a regular prop for function components, ref callbacks may return cleanup functions, and React calls that
cleanup instead of calling the ref with `null` on unmount when a cleanup is returned. TypeScript rejects other return
values. Affected surfaces are ref callbacks, ref cleanup, `useImperativeHandle`, and implicit arrow returns. Make
cleanup idempotent, remove implicit returns, and migrate to ref-as-prop only when required; existing passing components
do not need a broad rewrite.

## StrictMode behavior (R19.0-06)

During development double rendering, `useMemo` and `useCallback` reuse memoized results from the first render, and
StrictMode double-invokes ref callbacks on initial mount to simulate Suspense replacement. Affected surfaces are
development refs/effects and memoized values. Ensure ref callbacks and cleanup handle repeated invocation; do not
suppress StrictMode.

## Suspense, hydration, and extensions (R19.0-07)

When a component suspends, React commits the nearest fallback first, then renders suspended siblings to pre-warm lazy
requests. Hydration now reports a single message with a mismatch diff, and unexpected tags inserted by third-party
scripts or browser extensions in `<head>`/`<body>` are skipped; extension stylesheets are preserved during a full
rerender. Affected surfaces are Suspense fallback timing, hydration error tests/snapshots, and extension/script
interoperability. Review differences, fix real mismatches, and do not hide new warnings.

## Sources

- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React v19 release post](https://react.dev/blog/2024/12/05/react-19) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
