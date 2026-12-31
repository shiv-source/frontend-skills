# React 19.1 → 19.2 Upgrade

**Version:** React 19.1.x → 19.2.x.

## Read this when

- You are upgrading React/React DOM from 19.1.x to 19.2.x and need the window, loading route, or owning part.

Verified window: start floor 19.1.8; target 19.2.9; reviewed 19.1.8–19.1.10 and 19.2.0–19.2.9. A new 19.1.x/19.2.x patch
invalidates the window until official notes and research/inventory/coverage/probes are updated; or pin 19.2.9. Never
claim coverage from a range.

Load `index.md` + `checklist.md` for the routine step; load `coverage.md` at closeout. Load one concern part only when a
trigger matches:

| Trigger / change IDs                                                     | Load                                                         |
| ------------------------------------------------------------------------ | ------------------------------------------------------------ |
| Routine step, all `R19.2-NN` actions                                     | [checklist.md](checklist.md)                                 |
| `R19.2-05` packages, workspaces, lint/compiler tooling                   | [tooling-and-types.md](tooling-and-types.md)                 |
| `R19.2-01/03/04/06/09` SSR reveal, `useId`, containers, prerender, fixes | [runtime-compatibility.md](runtime-compatibility.md)         |
| `R19.2-02/10/11/12` CSP, SSR/data boundaries, RSC security/transport     | [security.md](security.md)                                   |
| Deprecated APIs, replacement timing, handoff                             | [deprecations-and-removals.md](deprecations-and-removals.md) |
| `R19.2-07/08` deferred Activity, SSR, partial pre-rendering, DevTools    | [new-features.md](new-features.md)                           |
| `R19.2-NN` closeout, deferred APIs, non-goals                            | [coverage.md](coverage.md)                                   |

Unmatched trigger: stop for triage or load coverage.

## Sources

- [React 19.2 release post](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.2.9 release](https://github.com/react/react/releases/tag/v19.2.9) (accessed 2026-12-31).
