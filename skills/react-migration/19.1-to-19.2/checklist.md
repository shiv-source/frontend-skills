# React 19.1 → 19.2 Checklist

**Version:** React 19.1.x → 19.2.x.

## Read this when

- You are performing or verifying the 19.1.x → 19.2.x step.

## Mandatory routine

1. **Preconditions:** run the `SKILL.md` project check. Confirm window, effective runtime/framework support, baseline
   (may be red), and security triage (unknown counts present). Stop on mixed/multi/non-target React copies, missing
   framework support or required upgrade, or unverified window.
2. **Apply only the step:** set React/React DOM/types and lockfile to 19.2.9 (or pinned reviewed patch); change
   companion tooling only under tooling boundary. No feature adoption or unrelated cleanup.
3. **Row actions:** complete every applicable `R19.2-NN` row; classify every ID in `coverage.md`.
4. **Verification floor:** run existing checks plus TS typecheck when used, production build, dev Strict Mode with
   console warnings, production client path, and streaming SSR+hydration for SSR apps including changed surfaces. New
   errors/warnings/mismatches block.
5. **Security gate:** if any surface exists, complete matching `security.md` checks; configuration outside application
   code counts.
6. **Closeout and acceptance:** load `coverage.md` and give every `R19.2-NN` one disposition. Deferred deprecations go
   to project tracker or change description/final handoff; create no tracking file. Verify in release-validation
   environment, then accept, ship, or revert the whole step (lockfile/config/generated/reviewed snapshots). Do not start
   19.2 → 19.3 until accepted.

## Row actions

- **R19.2-01:** Exercise streaming SSR routes with multiple Suspense boundaries; review fallback/reveal and snapshot
  diffs; explain changes by batching.
- **R19.2-02:** If CSP/nonce/style hoisting is present, pass matching style nonce to renderer, verify emitted style
  nonce, and clear the warning.
- **R19.2-03:** Review `useId` snapshots/selectors; confirm matching server/client tree and `identifierPrefix`; update
  only old-prefix assumptions.
- **R19.2-04:** Inspect root containers; use an empty dedicated container for React-owned nodes; no container-text
  warning.
- **R19.2-05:** Confirm lint/compiler/test/build tools install, parse, and build target; make only minimal required
  tooling changes; keep optional compiler/lint adoption separate; no suppressed diagnostics.
- **R19.2-06:** Inspect existing `prerender` callers for `{ prelude, postponed }`; verify existing SSR; resume APIs are
  deferred.
- **R19.2-07:** Deferred Node Web Streams SSR: recognize, keep existing Node Streams, and do not adopt.
- **R19.2-08:** Deferred `<Activity>`, `useEffectEvent`, `cacheSignal`, and Performance Tracks: recognize, do not adopt,
  record disposition.
- **R19.2-09:** Re-run forms, `useDeferredValue`, lazy `use`, SSR Suspense, and abort; edit only failures explained by
  documented fixes; review snapshot diffs.
- **R19.2-10:** If RSC/Server Actions present, confirm framework support for exact target and matching server/client
  runtime; test payload/error paths; no mixed patches.
- **R19.2-11:** If Server Actions use `FormData`, confirm target 19.2.7+ and matching server/client runtime; exercise
  payloads.
- **R19.2-12:** Keep RSC/server packages and HTML/assets on the same verified target; confirm framework support; verify
  transport/error paths if RSC present.

## Stop conditions

Stop if window/target unverified, second/mixed React copy executes, framework support is missing, required security
check blocked/unknown, no executable runtime check can run, a new error/warning/mismatch remains, any coverage ID
unclassified, or release validation/atomic cutover cannot be verified.

## Sources

- [React 19.2 release post](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.2.9 release](https://github.com/react/react/releases/tag/v19.2.9) (accessed 2026-12-31).
