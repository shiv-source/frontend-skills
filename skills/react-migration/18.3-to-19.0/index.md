# React 18.3 → 19.0 Upgrade

**Version:** React 18.3.x → 19.0.x.

## Read this when

- You upgrade React/React DOM 18.3.x → 19.0.x and need the window, route, or owning part.

Verified window: start floor 18.3.1; target 19.0.9; reviewed 18.3.1 and 19.0.0–19.0.9. A new 18.3.x/19.0.x patch
requires reviewing notes and updating research/inventory/coverage/probes, or pinning 19.0.9. Never claim coverage from a
range. On 18.0–18.2, first upgrade to 18.3.1 via React 18 upgrade guide.

Load `index.md` + `checklist.md` for the routine step; `coverage.md` at closeout. Load one part when a trigger matches:

| Trigger / change IDs                             | Load                                                         |
| ------------------------------------------------ | ------------------------------------------------------------ |
| Routine step, `R19.0-11` preflight, all rows     | [checklist.md](checklist.md)                                 |
| `R19.0-08/09` JSX transform, types, tooling      | [tooling-and-types.md](tooling-and-types.md)                 |
| `R19.0-04/05/06/07` runtime, refs, StrictMode    | [runtime-compatibility.md](runtime-compatibility.md)         |
| `R19.0-10/14/15` CSP, URLs, SSR/RSC security     | [security.md](security.md)                                   |
| `R19.0-01/02/03` removals, deprecations, handoff | [deprecations-and-removals.md](deprecations-and-removals.md) |
| `R19.0-12/13` deferred React/DOM features        | [new-features.md](new-features.md)                           |
| `R19.0-NN` closeout, deferred APIs, non-goals    | [coverage.md](coverage.md)                                   |

Unmatched trigger: stop or load coverage.

## Sources

- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) and
  [React 18 upgrade guide](https://react.dev/blog/2022/03/08/react-18-upgrade-guide) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
