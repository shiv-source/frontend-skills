# React 18.3 → 19.0 Upgrade

**Version:** React 18.3.x → 19.0.x.

## Read this when

- You are upgrading React/React DOM from 18.3.x to 19.0.x and need the window, loading route, or owning part.

Verified window: start floor 18.3.1; target 19.0.9; reviewed 18.3.1 and 19.0.0–19.0.9. A new 18.3.x/19.0.x patch
invalidates the window until official notes and research/inventory/coverage/probes are updated; or pin 19.0.9. Never
claim coverage from a range.

Load `index.md` + `checklist.md` for the routine step; load `coverage.md` at closeout. Load one concern part only when a
trigger matches:

| Trigger / change IDs                                                | Load                                                         |
| ------------------------------------------------------------------- | ------------------------------------------------------------ |
| Routine step, `R19.0-11` baseline preflight, all `R19.0-NN` actions | [checklist.md](checklist.md)                                 |
| `R19.0-08/09` JSX transform, types, tooling resolution              | [tooling-and-types.md](tooling-and-types.md)                 |
| `R19.0-04/05/06/07` errors, refs, StrictMode, Suspense/hydration    | [runtime-compatibility.md](runtime-compatibility.md)         |
| `R19.0-10/14/15` CSP, Trusted Types, URLs, SSR/RSC security         | [security.md](security.md)                                   |
| `R19.0-01/02/03` legacy removals, deprecations, handoff             | [deprecations-and-removals.md](deprecations-and-removals.md) |
| `R19.0-12/13` deferred React/RSC and DOM features                   | [new-features.md](new-features.md)                           |
| `R19.0-NN` closeout, deferred APIs, non-goals                       | [coverage.md](coverage.md)                                   |

Unmatched trigger: stop for triage or load coverage.

## Sources

- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React v19 release post](https://react.dev/blog/2024/12/05/react-19) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
