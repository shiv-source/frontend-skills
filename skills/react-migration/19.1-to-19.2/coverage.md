# React 19.1 → 19.2 Coverage

**Version:** React 19.1.x → 19.2.x.

## Read this when

- You are deciding scope for the step, auditing that every notable 19.2 change is classified, or closing out the step
  with one disposition per change ID.

## Change ownership and disposition

At closeout assign every row one disposition: not applicable with a reason, required and done, verified, or deliberately
deferred. This list records the canonical owner and step treatment; it does not restate fix instructions.

- **R19.2-01** (runtime-compatibility): Verify streaming SSR reveal behavior and snapshots.
- **R19.2-02** (security): Required when CSP or hoistable style nonce surface is present.
- **R19.2-03** (runtime-compatibility): Required `useId` snapshot, selector, and hydration check.
- **R19.2-04** (runtime-compatibility): Required container and warning check.
- **R19.2-05** (tooling-and-types): Required for tooling/RSC private-path compatibility; optional lint/compiler adoption
  deferred.
- **R19.2-06** (runtime-compatibility): Required for existing prerender callers' `postponed` return handling.
- **R19.2-07** (new-features): Deferred; do not adopt Node Web Streams SSR or resume/partial pre-rendering APIs during
  the step.
- **R19.2-08** (new-features): Deferred; do not adopt Activity, `useEffectEvent`, `cacheSignal`, or Performance Tracks.
- **R19.2-09** (runtime-compatibility): Verify documented fixes and diagnostic changes; edit only explained failures.
- **R19.2-10** (security): Required when Server Components/Server Functions are present.
- **R19.2-11** (security): Required when Server Functions use `FormData`.
- **R19.2-12** (security): Required when RSC transport or server/client patch alignment applies.

## Deferred features

- **R19.2-07:** Node Web Streams SSR and resume/partial pre-rendering APIs.
- **R19.2-08:** `<Activity>`, `useEffectEvent`, `cacheSignal`, and Performance Tracks.

Recognize them only so the agent defers them; adoption guidance belongs to the `react` skill after the step.

## Explicit non-goals

Do not include React 18.3 → 19.0 or 19.0 → 19.1, React 19.2 → 19.3, React 18.0–18.2 migration, framework upgrades, React
Native/Expo/non-DOM renderers, feature adoption, optional compiler or lint-rule adoption, unrelated bug fixes,
build/package-manager modernization, or consumer tracking files in this step.

## Sources

- [React 19.2 release post](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.2.9 release](https://github.com/react/react/releases/tag/v19.2.9) (accessed 2026-12-31).
