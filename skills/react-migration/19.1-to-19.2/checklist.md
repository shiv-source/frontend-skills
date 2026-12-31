# React 19.1 → 19.2 Checklist

**Version:** React 19.1.x → 19.2.x.

## Read this when

- You are performing or verifying the 19.1.x → 19.2.x step.

## Mandatory routine

1. **Preconditions:** run `SKILL.md` project check; confirm window, runtime/framework, baseline (may be red),
   security/advisory triage (unknown present). Stop on mixed/multi/non-target copies, missing framework support/upgrade,
   or unverified window.
2. **Apply only the step:** set React/React DOM/types and lockfile to 19.2.9 (or pinned reviewed patch); tooling changes
   only under tooling boundary; no feature adoption/cleanup.
3. **Row actions:** complete every applicable `R19.2-NN` row; classify every ID in `coverage.md`.
4. **Verification floor:** existing checks plus TS typecheck when used, prod build, dev Strict Mode warnings, prod
   client path, and streaming SSR+hydration for SSR apps and changed surfaces. New errors/warnings/mismatches block.
5. **Security gate:** complete matching `security.md` checks for present surfaces; config outside app code counts.
6. **Closeout and acceptance:** load `coverage.md`; give every `R19.2-NN` one disposition. Deferred deprecations go to
   tracker/change description/handoff; no tracking file. Verify release-validation, then accept, ship, or revert the
   whole step (lockfile/config/generated/snapshots). Accept before starting 19.2 → 19.3.

## Row actions

- **R19.2-01:** Exercise streaming SSR routes with multiple Suspense boundaries; review reveal/snapshot diffs; explain
  changes by batching.
- **R19.2-02:** If CSP/nonce/style hoisting is present, pass matching style nonce to renderer, verify emitted style
  nonce, and clear the warning.
- **R19.2-03:** Review `useId` snapshots/selectors; confirm matching server/client tree and `identifierPrefix`; update
  only old-prefix assumptions.
- **R19.2-04:** Inspect root containers; use an empty dedicated container for React-owned nodes; no container-text
  warning.
- **R19.2-05:** Confirm lint/compiler/test/build tools install, parse, and build target; make minimal required tooling
  changes; keep optional compiler/lint adoption separate; no suppressed diagnostics. For RSC, verify 19.2.2
  `react-server-dom-webpack/*.unbundled` is not imported; stop if a dependency relies on the old private path.
- **R19.2-06:** Inspect existing `prerender` callers for `{ prelude, postponed }`; verify existing SSR.
- **R19.2-07:** Deferred Node Web Streams SSR and resume/partial pre-rendering APIs: recognize, keep existing Node
  Streams, and do not adopt.
- **R19.2-08:** Deferred `<Activity>`, `useEffectEvent`, `cacheSignal`, and Performance Tracks: recognize, do not adopt,
  record disposition.
- **R19.2-09:** Re-run forms, `useDeferredValue`, lazy `use`, SSR Suspense, abort, and RSC diagnostics; edit only
  failures explained by documented fixes; review snapshot diffs.
- **R19.2-10:** If RSC/Server Functions present, confirm framework support for exact target and matching server/client
  runtime; test payload/error paths; no mixed patches.
- **R19.2-11:** If Server Functions use `FormData`, confirm target 19.2.7+ and matching server/client runtime; exercise
  payloads.
- **R19.2-12:** Keep RSC/server packages and HTML/assets on one verified target; confirm framework support; verify
  transport/error paths if RSC.

## Stop conditions

Stop if window/target unverified, second/mixed React copy executes, framework support is missing, required security
check blocked/unknown, no executable runtime check can run, a new error/warning/mismatch remains, any coverage ID
unclassified, RSC dependency uses old private path, or release validation/atomic cutover cannot be verified.

## Sources

- [React 19.2 release post](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.2.9 release](https://github.com/react/react/releases/tag/v19.2.9) (accessed 2026-12-31).
