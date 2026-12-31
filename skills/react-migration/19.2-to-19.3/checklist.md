# React 19.2 → 19.3 Checklist

**Version:** React 19.2.x → 19.3.x.

## Read this when

- You are performing or verifying the 19.2.x → 19.3.x step.

## Mandatory routine

1. **Preconditions:** run the `SKILL.md` project check. Confirm window, effective runtime/framework support, baseline
   (may be red), and security triage (unknown counts present). Stop on mixed/multi/non-target React copies, missing
   framework support/required upgrade, or unverified window.
2. **Apply only the step:** set React/React DOM/types and lockfile to 19.3.1 (or pinned reviewed patch); verify existing
   tooling installs, parses, and builds target and change companion tooling only under tooling boundary. No feature
   adoption or unrelated cleanup.
3. **Row actions:** complete every applicable `R19.3-NN` row; classify every ID in `coverage.md`.
4. **Verification floor:** run existing checks plus TS typecheck when used, production build, dev Strict Mode with
   console warnings, production client path, and streaming SSR+hydration for SSR apps including changed surfaces. New
   errors/warnings/mismatches block.
5. **Security gate:** if any surface exists, complete matching `security.md` checks; configuration outside application
   code counts.
6. **Closeout and acceptance:** load `coverage.md` and give every `R19.3-NN` one disposition. Deferred deprecations go
   to project tracker or change description/final handoff; create no tracking file. Verify in release-validation
   environment, then accept, ship, or revert the whole step (lockfile/config/generated/snapshots).

## Row actions

- **R19.3-01:** Run dev Strict Mode hydration with console capture; make effect setup/cleanup idempotent; double
  invocation adds no warning/side effect.
- **R19.3-02:** Inspect conditional `use()` calls; move suspending reads to valid component boundaries; clear the DEV
  warning without suppressing it.
- **R19.3-03:** Exercise Server Action forms, reset handlers, `onSubmit`, submitter behavior, and `FormData`; change
  only handlers/tests relying on old behavior.
- **R19.3-04:** Exercise resize interactions and frame-sensitive tests; change code/tests only for documented batching.
- **R19.3-05:** Complete Trusted Types/HTML/SSR/data-boundary triage and matching `security.md` checks; verify policies
  and trusted HTML pass-through; no raw untrusted HTML.
- **R19.3-06:** Verify CSP nonce hydration and import-map nonce paths; clear false mismatches without suppressing real
  warnings.
- **R19.3-07:** Deferred View Transitions, Fragment Refs, `browser()`, direct Server Component Context: recognize, do
  not adopt, record disposition.
- **R19.3-08:** Deferred fullscreen events, `maskType`, module `fetchPriority`, and `credentialless`: recognize, do not
  adopt, record disposition.
- **R19.3-09:** Exercise transitions and timing-sensitive tests; update assertions only for old entangled timing.
- **R19.3-10:** Re-run Suspense context, deferred value, hidden Activity store, `useEffectEvent`, form status, title
  hoisting, number input, `innerHTML`, and SSR/RSC fixes; edit only explained failures.
- **R19.3-11:** Review `useActionState` snapshots/logs; update only assertions expecting “form state”.
- **R19.3-12:** If RSC/Server Actions present, confirm framework support for exact 19.3.1 and matching server/client
  runtime; test payloads/errors; no mixed patches.

## Stop conditions

Stop if window/target unverified, second/mixed React copy executes, framework support is missing, required security
check blocked/unknown, no executable runtime check can run, a new error/warning/mismatch remains, any coverage ID
unclassified, or release validation/atomic cutover unverifiable.

## Sources

- [React 19.3 release post](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.3.1 release](https://github.com/react/react/releases/tag/v19.3.1) (accessed 2026-12-31).
