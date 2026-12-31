# React 19.0 → 19.1 Coverage

**Version:** React 19.0.x → 19.1.x.

## Read this when

- You are deciding scope for the step, auditing that every notable 19.1 change is classified, or closing out the step
  with one disposition per change ID.

## Change ownership and disposition

At closeout assign every row one disposition: not applicable with a reason, required and done, verified, or deliberately
deferred. This list records the canonical owner and step treatment; it does not restate fix instructions.

- **R19.1-01** (runtime-compatibility): Verify dev error/Owner Stack behavior; defer `captureOwnerStack` adoption.
- **R19.1-02** (runtime-compatibility): Verify Suspense/hydration/streaming behavior and snapshots.
- **R19.1-03** (runtime-compatibility): Review `useId` format, snapshots, selectors, and hydration.
- **R19.1-04** (runtime-compatibility): Capture and fix development effect warnings.
- **R19.1-05** (runtime-compatibility): Confirm production build does not rely on `React.act`/dev-only exports.
- **R19.1-06** (runtime-compatibility): Replace HTML comment DOM containers; verify roots.
- **R19.1-07** (new-features): Deferred DOM additions; do not adopt.
- **R19.1-08** (tooling-and-types): Required package exports/entrypoint compatibility check.
- **R19.1-09** (new-features): Deferred RSC capabilities; do not adopt.
- **R19.1-10** (runtime-compatibility): Verify matching documented fixes; edit only explained failures.
- **R19.1-11** (security): Required when Server Components/Server Functions are present.
- **R19.1-12** (security): Required when Server Functions use `FormData`.
- **R19.1-13** (security): Required when RSC transport or server/client patch alignment applies.

## Deferred features

- **R19.1-07:** `<script>`/`<template>` inside `<select>` and dialog `beforetoggle`/`toggle` events.
- **R19.1-09:** `unstable_prerender`, edge streaming, `registerServerReference`, the Parcel package, and wire-format
  hint changes.
- **`captureOwnerStack` (`R19.1-01`):** deferred; do not add debug tooling during the step.

Recognize these only to defer them; adoption guidance belongs to the `react` skill after the step.

## Explicit non-goals

Do not include React 18.3 → 19.0, React 19.1 → 19.2 or 19.2 → 19.3, React 18.0–18.2 migration, framework upgrades, React
Native/Expo/non-DOM renderers, feature adoption, optional compiler or lint-rule adoption, unrelated bug fixes,
build/package-manager modernization, or consumer tracking files in this step.

## Sources

- [React 19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.1.10 release](https://github.com/react/react/releases/tag/v19.1.10) (accessed 2026-12-31).
