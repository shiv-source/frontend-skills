# React 19.2 → 19.3 Upgrade

**Version:** React 19.2.x → 19.3.x.

## Read this when

- You are upgrading React/React DOM 19.2.x → 19.3.x and need the window, loading route, or owner.

Verified window: start floor 19.2.7; target 19.3.1; reviewed 19.2.7–19.2.9 and 19.3.0–19.3.1. A new 19.2.x/19.3.x patch
invalidates the window until official notes and research/inventory/coverage/probes are updated; or pin 19.3.1. Never
claim coverage from a range.

Load `index.md` + `checklist.md` for the routine step; load `coverage.md` at closeout. Load one concern part only when a
trigger matches:

- Routine step and all `R19.3-NN` mandatory actions → [checklist.md](checklist.md)
- Package/type or tooling failure; tooling boundary (no R19.3 tooling ID) → [tooling-and-types.md](tooling-and-types.md)
- `R19.3-01/02/03/04/09/10/11`, Strict Mode hydration, conditional `use`, forms, resize batching, transitions,
  documented fixes, action wording → [runtime-compatibility.md](runtime-compatibility.md)
- `R19.3-05/06/12`, Trusted Types, CSP nonce/import maps, SSR/data boundary, RSC/Server Actions security or transport →
  [security.md](security.md)
- Deprecated or removed APIs, replacement timing, deferred handoff, no new runtime removals in this window →
  [deprecations-and-removals.md](deprecations-and-removals.md)
- Any `R19.3-NN` closeout, deferred APIs or non-goals → [coverage.md](coverage.md)

Stable APIs `<ViewTransition>`, `addTransitionType`, Fragment Refs, `browser()`, direct Server Component `<Context>`
(`R19.3-07`) and new DOM props/events (`R19.3-08`) are deferred: recognize and defer. Unmatched trigger: stop for triage
or load coverage.

## Sources

- [React 19.3 release post](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.3.1 release](https://github.com/react/react/releases/tag/v19.3.1) (accessed 2026-12-31).
