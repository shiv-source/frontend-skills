# React 19.2 → 19.3 Checklist

**Version:** React 19.2.x → 19.3.x.

## Read this when

- You are performing or verifying the 19.2.x → 19.3.x step.

## Mandatory routine

1. **Preconditions:** run `SKILL.md` project check; confirm window, runtime/framework, peer/dependency compatibility,
   baseline (may be red), security/advisory triage (unknown present). Stop on mixed/multi/non-target copies, missing
   framework support/upgrade, incompatible peer/library, or unverified window.
2. **Apply only the step:** set React/React DOM and lockfile to 19.3.1 (or pinned reviewed patch), type packages
   matching React minor line; verify tooling installs, parses, and builds target; tooling changes only under tooling
   boundary. No API removal requires a source edit; behavior/security checks may still need fixes; no feature adoption.
3. **Row actions:** complete applicable `R19.3-NN` rows; classify every ID.
4. **Verification floor:** run existing checks plus TS typecheck when used, prod build, dev Strict Mode warnings, prod
   client path, render/hydration for each applicable rendering mode. New errors/warnings/mismatches block.
5. **Security gate:** complete matching `security.md` checks for present surfaces; config outside app code counts.
6. **Closeout and acceptance:** load `coverage.md`; give every `R19.3-NN` one disposition. Deferred deprecations go to
   tracker/change description/handoff. Verify release-validation; accept, ship, or revert the whole step
   (lockfile/config/generated/snapshots).

## Row actions

- **R19.3-01:** Run dev Strict Mode hydration with console capture; make effects cleanup-idempotent; no warning/side
  effect.
- **R19.3-02:** Find post-suspension `use()` bypass; always call `use()` for the same promise; conditional `use()`
  valid; library → upgrade/patch or handoff; fix, no suppression.
- **R19.3-03:** Exercise Server Function forms, reset handlers, `onSubmit`, submitter behavior, and `FormData`; change
  only handlers/tests relying on old behavior.
- **R19.3-04:** Exercise resize interactions and frame-sensitive tests; change code/tests only for documented batching.
- **R19.3-05:** Complete Trusted Types/HTML/SSR/data-boundary triage and `security.md` checks; verify policies and
  trusted pass-through; no raw untrusted HTML.
- **R19.3-06:** Verify CSP nonce hydration, import-map and `preloadModule` paths; clear false mismatches without
  suppressing real warnings.
- **R19.3-07:** Deferred View Transitions, Fragment Refs, `browser()`/`onBrowserBailout`, direct Server Component
  Context, `<Activity>` in Flight: recognize, do not adopt, record disposition.
- **R19.3-08:** Deferred fullscreen events, `maskType`, module `fetchPriority`, and `credentialless`: recognize, do not
  adopt, record disposition.
- **R19.3-09:** Exercise transitions and timing-sensitive tests; update assertions only for old entangled timing.
- **R19.3-10:** Re-run Fast Refresh, Suspense context, deferred value, Activity, `useEffectEvent`, forms, focus, lazy
  default, transitions, title, moved children, select parser, toggle source, number input, innerHTML, SSR/RSC fixes;
  edit only explained ones.
- **R19.3-11:** Review `useActionState` snapshots/logs; update only assertions expecting “form state”.
- **R19.3-12:** If RSC/Server Functions present, confirm framework support for exact 19.3.1 and matching server/client
  runtime; test payloads/errors; no mixed patches.

## Stop conditions

Stop if window/target unverified, extra React copy, framework support missing, incompatible peer/library, security
blocked/unknown, no executable runtime check, new error/warning/mismatch, unclassified coverage, or release/cutover
unverifiable.

## Sources

- [React 19.3 release post](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.3.1 release](https://github.com/react/react/releases/tag/v19.3.1) (accessed 2026-12-31).
