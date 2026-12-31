# React 18.3 → 19.0 Checklist

**Version:** React 18.3.x → 19.0.x.

## Read this when

- You are performing or verifying the 18.3.x → 19.0.x step.

## Mandatory routine

1. **Preconditions:** run project check; confirm window, runtime/framework/peer, baseline (may be red),
   security/advisory triage (unknown present). Start at 18.3.1; stop on mixed/non-target copies, missing framework
   support, or unverified window.
2. **Apply step only:** set React/React DOM and lockfile to 19.0.9 (or pin), type packages matching React minor line;
   tooling only under tooling boundary; no feature adoption/cleanup.
3. **Rows:** complete applicable `R19.0-NN` actions and classify every ID.
4. **Verification floor:** existing checks + TS typecheck, prod build, dev Strict Mode warnings, prod client, each
   rendering mode's render/hydration. New errors/warnings/mismatches block.
5. **Security gate:** complete `security.md` checks for present surfaces; config outside app code counts.
6. **Closeout:** give every `R19.0-NN` a disposition in `coverage.md`; defer deprecations to tracker/change description.
   Verify release-validation; accept, ship, or revert.

## Row actions

- **R19.0-01:** Remove legacy React APIs (propTypes, function defaultProps, legacy Context, string refs, factories,
  createFactory, shallow renderer, react-is, UMD); fix blocking uses.
- **R19.0-02:** Replace removed DOM APIs (render/hydrate/unmountComponentAtNode/findDOMNode, test-utils, unstable,
  renderToNodeStream/renderToStaticNodeStream) with createRoot/hydrateRoot/root.unmount/DOM
  refs/act/renderToPipeableStream.
- **R19.0-03:** Review element.ref/test-renderer warnings; use element.props.ref and modern testing only where needed;
  defer broad refactors.
- **R19.0-04:** Verify render errors use window.reportError/console.error and root callbacks
  (onUncaughtError/onCaughtError/onRecoverableError); no duplicate-log assumptions; remove SSR layout-effect-warning
  checks.
- **R19.0-05:** Verify ref cleanup: no implicit returns; cleanup on unmount; no stale null-call checks; defer
  ref-as-prop.
- **R19.0-06:** Exercise StrictMode double render/ref callbacks; memo reuse, cleanup idempotent; no new warnings.
- **R19.0-07:** Exercise Suspense pre-warming, hydration diffs, extension tolerance, popstate, lane batching, loop
  warnings; review fallback/reveal.
- **R19.0-08:** Enable modern JSX transform; clear outdated-transform warning; verify build/typecheck.
- **R19.0-09:** Fix TS changes (useRef arg, ref returns, MutableRefObject, ReactElement props, React.JSX, useReducer
  generics); strict typecheck passes.
- **R19.0-10:** Verify no `javascript:` URLs or empty src/href assumptions; drop errorInfo.digest; verify SSR
  escaping/data boundaries.
- **R19.0-11:** Inventory 18.3.1 warnings (legacy APIs/DOM, act/test-utils, defaultProps, key spread, stream render);
  record; confirm React.act.
- **R19.0-12:** Deferred Actions/forms/useActionState/useOptimistic/useFormStatus/use, useDeferredValue initial value,
  Context shorthand, ref-as-prop, RSC/Server Functions; recognize/defer.
- **R19.0-13:** Deferred metadata, style precedence, async scripts, preloading, custom elements, static prerender;
  recognize/defer.
- **R19.0-14:** If RSC/Server Functions present, confirm framework support and matching runtimes; test payload/errors;
  no mixed patches.
- **R19.0-15:** If Server Functions use FormData or RSC transport applies, confirm 19.0.7+ (FormData)/19.0.9 (transport)
  and matching runtimes; test payloads/errors.

## Stop conditions

Stop if window/target unverified, second/mixed React copy, missing framework support, security check blocked/unknown, no
executable runtime check, new error/warning/mismatch, coverage ID unclassified, or release validation/cutover
unverifiable.

## Sources

- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) and
  [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
