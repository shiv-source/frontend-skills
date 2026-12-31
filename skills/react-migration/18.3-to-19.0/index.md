# React 18.3 → 19.0 Upgrade

**Version:** React 18.3.x → 19.0.x.

## Read this when

- You are upgrading React/React DOM from 18.3.x to 19.0.x and need the window, loading route, or owning part.

Verified window: start floor 18.3.1; target 19.0.9; reviewed 18.3.1 and 19.0.0–19.0.9. A new 18.3.x/19.0.x patch
invalidates the window until official notes and research/inventory/coverage/probes are updated; or pin 19.0.9. Never
claim coverage from a range.

Load `index.md` + `checklist.md` for the routine step; load `coverage.md` at closeout. Load one concern part only when a
trigger matches:

- Routine step, `R19.0-11` baseline preflight, and all `R19.0-NN` mandatory actions → [checklist.md](checklist.md)
- `R19.0-08/09`, modern JSX transform, TypeScript/type errors, compiler/lint/test/build resolution →
  [tooling-and-types.md](tooling-and-types.md)
- `R19.0-04/05/06/07`, render-error reporting, ref cleanup, StrictMode, Suspense/hydration →
  [runtime-compatibility.md](runtime-compatibility.md)
- `R19.0-10/14/15`, CSP/nonce, Trusted Types, SSR/data boundary, `javascript:` URLs, RSC/Server Functions security or
  transport → [security.md](security.md)
- `R19.0-01/02/03`, legacy API removals, new deprecations, replacements, fix-now vs handoff timing →
  [deprecations-and-removals.md](deprecations-and-removals.md)
- `R19.0-12/13`, new React/RSC or React DOM/static feature triggers, deferred adoption →
  [new-features.md](new-features.md)
- Any `R19.0-NN` closeout, deferred APIs or non-goals → [coverage.md](coverage.md)

Unmatched trigger: stop for triage or load coverage.

## Sources

- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React v19 release post](https://react.dev/blog/2024/12/05/react-19) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
