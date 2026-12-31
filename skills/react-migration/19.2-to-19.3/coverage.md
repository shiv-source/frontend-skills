# React 19.2 → 19.3 Coverage

**Version:** React 19.2.x → 19.3.x.

## Read this when

- You are deciding scope for the step, auditing that every notable 19.3 change is classified, or closing out the step
  with one disposition per change ID.

## Change ownership and disposition

At closeout assign each row one disposition: not applicable, required/done, verified, or deferred. This list records the
canonical owner and step treatment; it does not restate fix instructions.

- **R19.3-01** (runtime-compatibility): Required Strict Mode hydration effect check.
- **R19.3-02** (runtime-compatibility): Required post-suspension `use()` bypass check; always call `use()` for the same
  promise; conditional `use()` remains valid.
- **R19.3-03** (runtime-compatibility): Required form reset, submitter, and FormData check.
- **R19.3-04** (runtime-compatibility): Required resize batching check.
- **R19.3-05** (security): Required when Trusted Types, HTML, SSR, or data-boundary surface is present.
- **R19.3-06** (security): Required when CSP nonce or import-map surface is present.
- **R19.3-07** (new-features): Deferred; do not adopt View Transitions, Fragment Refs, `browser()`/`onBrowserBailout`,
  direct Server Component Context, or `<Activity>` in Flight.
- **R19.3-08** (new-features): Deferred; do not adopt new fullscreen events, `maskType`, module `fetchPriority`, or
  `credentialless`.
- **R19.3-09** (runtime-compatibility): Verify independent transition rendering; edit only explained timing assertions.
- **R19.3-10** (runtime-compatibility): Verify documented fixes across Fast Refresh, Activity, Suspense, forms, focus,
  transitions, SSR/RSC; edit only explained failures.
- **R19.3-11** (runtime-compatibility): Review action-state wording snapshots/log assertions.
- **R19.3-12** (security): Required when Server Components/Server Functions or RSC transport applies.

## Deferred features

R19.3-07 covers stable View Transitions (`<ViewTransition>`, `addTransitionType`), Fragment Refs,
`browser()`/`onBrowserBailout`, direct Server Component Context, and `<Activity>` in Flight. R19.3-08 covers
`onFullscreenChange`/`onFullscreenError`, `maskType`, module `fetchPriority`, and `credentialless`. Recognize them only
so the agent defers them; adoption guidance belongs to the `react` skill after the step.

## Explicit non-goals

Do not include any further React minor, React 18.0–18.2 migration, earlier steps (18.3 → 19.0, 19.0 → 19.1, or 19.1 →
19.2), framework upgrades, React Native/Expo/non-DOM renderers, feature adoption, optional compiler or lint-rule
adoption, unrelated bug fixes, build/package-manager modernization, or consumer tracking files in this step.

## Sources

- [React 19.3 release post](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.3.1 release](https://github.com/react/react/releases/tag/v19.3.1) (accessed 2026-12-31).
