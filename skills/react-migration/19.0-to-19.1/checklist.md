# React 19.0 → 19.1 Checklist

**Version:** React 19.0.x → 19.1.x.

## Read this when

- You are performing or verifying the 19.0.x → 19.1.x step.

## Mandatory routine

1. **Preconditions:** run the `SKILL.md` project check; confirm window, runtime/framework support, baseline (may be
   red), and security triage (unknown counts present). Stop on mixed/non-target React copies, missing framework
   support/required upgrade, or unverified window.
2. **Apply only the step:** set React/React DOM/types and lockfile to 19.1.10 (or pinned patch); change companion
   tooling only under tooling boundary. No feature adoption/cleanup.
3. **Row actions:** complete every applicable `R19.1-NN` row; classify every ID in `coverage.md`.
4. **Verification floor:** run existing checks plus TS typecheck when used, production build, dev Strict Mode warnings,
   production client path, streaming SSR+hydration for SSR apps including changed surfaces. New
   errors/warnings/mismatches block.
5. **Security gate:** if any surface exists, complete matching `security.md` checks; config outside application code
   counts.
6. **Closeout and acceptance:** load `coverage.md`; give every `R19.1-NN` one disposition. Deferred deprecations go to
   project tracker or change description/final handoff; create no tracking file. Verify in release-validation, then
   accept, ship, or revert the whole step (lockfile/config/generated/snapshots).

## Row actions

- **R19.1-01:** Review dev error/Owner Stack snapshots; production component stacks unchanged; defer
  `captureOwnerStack`.
- **R19.1-02:** Exercise client/server/hydration Suspense and streaming SSR; review fallback/reveal changes.
- **R19.1-03:** Review `useId` snapshots/selectors; confirm matching server/client tree/prefix; update only old `:r:`
  assumptions for `«…»`.
- **R19.1-04:** Capture dev null/undefined warnings in `useEffect`/`useInsertionEffect`/`useLayoutEffect`; fix effect
  returns/cleanup; no suppression.
- **R19.1-05:** Confirm production code/build do not rely on `React.act` or dev-only exports; keep `act` in test/dev.
- **R19.1-06:** Inspect root containers; replace HTML comment containers with elements; verify mount/hydration.
- **R19.1-07:** Deferred DOM additions (`<script>`/`<template>` in `<select>`, dialog `beforetoggle`/`toggle`):
  recognize/defer, record disposition.
- **R19.1-08:** Verify `use-sync-external-store` installs/resolves entrypoints/builds after exports field; update only
  required imports/resolution.
- **R19.1-09:** Deferred RSC capabilities (`unstable_prerender`, edge streaming, `registerServerReference`, Parcel
  package, wire-format hints): recognize/defer, record disposition.
- **R19.1-10:** Re-run fixes (empty `href` warning, Document hoistable root, responsive preloads, flattened key
  warnings, Portal name, Waiting for Paint, passive scheduling, RSC stream/error names); edit only explained failures.
- **R19.1-11:** If RSC/Server Functions present, confirm framework support for exact target and matching runtimes; test
  payload/error paths; no mixed patches/private unbundled imports.
- **R19.1-12:** If Server Functions use `FormData`, confirm target 19.1.8+ and matching runtime; exercise payloads.
- **R19.1-13:** Keep RSC/server packages and HTML/assets on same verified target; confirm framework support; verify
  transport/error paths if RSC.

## Stop conditions

Stop if window/target unverified, second/mixed React copy executes, framework support is missing, required security
check blocked/unknown, no executable runtime check can run, a new error/warning/mismatch remains, any coverage ID
unclassified, or release validation/atomic cutover unverifiable.

## Sources

- [React 19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.1.10 release](https://github.com/react/react/releases/tag/v19.1.10) (accessed 2026-12-31).
