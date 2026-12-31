# React 18.3 → 19.0 Checklist

**Version:** React 18.3.x → 19.0.x.

## Read this when

- You are performing or verifying the 18.3.x → 19.0.x step.

## Mandatory routine

1. **Preconditions:** run project check; confirm window, runtime/framework, baseline (may be red), security triage
   (unknown present). Start at 18.3.1 dev warnings; stop on mixed/non-target copies, missing framework support/upgrade,
   or unverified window.
2. **Apply step only:** set React/React DOM/types and lockfile to 19.0.9 (or pinned patch); change tooling only under
   tooling boundary; no feature adoption/cleanup.
3. **Rows:** complete applicable `R19.0-NN` actions; classify every ID in `coverage.md`.
4. **Verification floor:** existing checks plus TS typecheck, prod build, dev Strict Mode warnings, prod client path,
   streaming SSR+hydration for SSR apps with changed surfaces. New errors/warnings/mismatches block.
5. **Security gate:** for any present surface complete matching `security.md` checks; config outside app code counts.
6. **Closeout/acceptance:** assign every `R19.0-NN` a disposition in `coverage.md`; deferred deprecations go to tracker/
   change description/final handoff, no tracking file. Verify release-validation; accept, ship, or revert step.

## Row actions

- **R19.0-01:** Remove legacy React APIs (propTypes, function defaultProps, legacy Context, string refs, factories,
  createFactory, shallow renderer); fix blocking uses.
- **R19.0-02:** Replace removed DOM APIs (render/hydrate/unmountComponentAtNode/findDOMNode, test-utils, unstable) with
  createRoot/hydrateRoot/root.unmount/DOM refs/act.
- **R19.0-03:** Review element.ref/test-renderer warnings; use element.props.ref and modern testing only where needed;
  defer broad refactors.
- **R19.0-04:** Verify render errors use window.reportError/console.error and root callbacks
  (onUncaughtError/onCaughtError/onRecoverableError); no duplicate-error assumptions.
- **R19.0-05:** Verify ref-as-prop/cleanup: remove implicit returns; cleanup on unmount; no stale null-call assumptions.
- **R19.0-06:** Exercise StrictMode double render/ref callbacks; memoized reuse and cleanup idempotent; no new warnings.
- **R19.0-07:** Exercise Suspense pre-warming, hydration diffs, extension tolerance; review fallback/reveal.
- **R19.0-08:** Enable modern JSX transform; clear outdated-transform warning; verify build/typecheck.
- **R19.0-09:** Fix TS changes (useRef arg, ref returns, MutableRefObject, ReactElement props, React.JSX, useReducer
  generics); strict typecheck passes.
- **R19.0-10:** Verify no `javascript:` URLs in src/href; stop expecting errorInfo.digest; verify SSR escaping/data
  boundaries.
- **R19.0-11:** Inventory 18.3.1 deprecation warnings (legacy APIs/DOM, act/test-utils, defaultProps, key spread, stream
  render); resolve/record; confirm React.act.
- **R19.0-12:** Deferred Actions/useActionState/useOptimistic/useFormStatus/use, useDeferredValue initial value, Context
  shorthand, ref-as-prop, RSC/Server Actions; recognize/defer, record.
- **R19.0-13:** Deferred metadata, stylesheet precedence, async scripts, preloading, custom elements, static prerender;
  recognize/defer, record.
- **R19.0-14:** If RSC/Server Actions present, confirm framework support and matching runtimes; test payload/errors; no
  mixed patches/unbundled imports.
- **R19.0-15:** If Server Actions use FormData or RSC transport applies, confirm 19.0.7+ (FormData)/19.0.9 (transport)
  and matching runtimes; exercise payloads/errors.

## Stop conditions

Stop if window/target unverified, second/mixed React copy, framework support missing, required security check
blocked/unknown, no executable runtime check, a new error/warning/mismatch remains, coverage ID unclassified, or release
validation/cutover unverifiable.

## Sources

- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) and
  [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
