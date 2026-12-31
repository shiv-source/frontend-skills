# React 19.0 → 19.1 Upgrade

**Version:** React 19.0.x → 19.1.x.

## Read this when

- You are upgrading React/React DOM from 19.0.x to 19.1.x and need the window, loading route, or owning part.

Verified window: start floor 19.0.7; target 19.1.10; reviewed 19.0.7–19.0.9 and 19.1.0–19.1.10. A new 19.0.x/19.1.x
patch invalidates the window until official notes and research/inventory/coverage/probes are updated; or pin 19.1.10.
Never claim coverage from a range.

Load `index.md` + `checklist.md` for the routine step; load `coverage.md` at closeout. Load one concern part only when a
trigger matches:

| Trigger / change IDs                                                                           | Load                                                         |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Routine step, all `R19.1-NN` actions                                                           | [checklist.md](checklist.md)                                 |
| `R19.1-08` packages, workspaces, tooling                                                       | [tooling-and-types.md](tooling-and-types.md)                 |
| `R19.1-01/02/03/04/05/06/10` Owner Stack, Suspense, `useId`, effects, `act`, containers, fixes | [runtime-compatibility.md](runtime-compatibility.md)         |
| `R19.1-11/12/13` CSP, SSR/data boundaries, RSC security/transport                              | [security.md](security.md)                                   |
| Deprecated APIs, replacement timing, handoff                                                   | [deprecations-and-removals.md](deprecations-and-removals.md) |
| `R19.1-07/09` deferred DOM/RSC features, `captureOwnerStack`                                   | [new-features.md](new-features.md)                           |
| `R19.1-NN` closeout, deferred APIs, non-goals                                                  | [coverage.md](coverage.md)                                   |

Unmatched trigger: stop for triage or load coverage.

## Sources

- [React 19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.1.10 release](https://github.com/react/react/releases/tag/v19.1.10) (accessed 2026-12-31).
