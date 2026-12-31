---
name: react-migration
description:
  Use when upgrading React one minor version at a time, checking compatibility, deprecations, security, tooling, or
  verifying a migration across supported versions.
---

# React Migration

**Version:** React 19.3.1, React DOM 19.3.1, @types/react 19.3.4, @types/react-dom 19.3.0. Upgrades: React 18.3.x →
19.0.x, 19.0.x → 19.1.x, 19.1.x → 19.2.x, and 19.2.x → 19.3.x.

One step at a time; keep failures attributable to one release; do not combine steps, adoption, or cleanup.

## Project check

- **Eligibility:** inspect exact installed `react`/`react-dom`, package manager, lockfile, workspaces, rendering roots,
  type packages, compiler/lint setup, framework, existing validation commands, and current minor. Accept only 18.3.x →
  19.0.x, 19.0.x → 19.1.x, 19.1.x → 19.2.x, or 19.2.x → 19.3.x. Stop before 18.3, at or beyond the target, or on React
  Native/Expo/non-DOM renderers.
- **Verified windows:** read step index for floor, target, reviewed patches, and trigger. Resolve actual start/target
  patches. Within the window, proceed. Later target: pin the verified target or review every intervening patch, add to
  coverage, record evidence. Older start: review every intervening patch, add to coverage, record evidence, or stop.
  Never claim coverage from a range.
- **Effective runtime and framework:** enumerate every resolved `react`/`react-dom` copy per affected workspace and
  server/client root. Stop on a second copy, non-target copy, workspace on another minor, or mixed server/client
  pairing. Do not use overrides, forced resolutions, or peer overrides. Scope to one workspace or all sharing the copy.
  Framework React requires published support for exact target line and patch; a peer range can reject but not authorize.
  Verify server/client use target; stop if framework pins, vendors, patches another runtime, or requires an upgrade.
  `nextjs-migration` owns framework upgrades; fallback is published support plus effective resolution. Verify
  third-party React peer dependency compatibility; never use `--force`/`--legacy-peer-deps`; incompatible libraries
  stop.
- **Tooling boundary:** change companion tooling only when it cannot install, parse, or build target and the change is
  required. Move required upgrades with unrelated diagnostics to a prerequisite. Keep React Compiler and optional lint
  adoption separate; track diagnostics, never suppress them.
- **Baseline:** record checkout state, exact versions, commands, exit codes, and a normalized list of existing failures
  and warnings. Baseline may be red; gate compares against it.

### Loading one step

Load `SKILL.md`, the current step `index.md`, then `checklist.md`. Allowed working sets:

| Need                       | Load                                                    |
| -------------------------- | ------------------------------------------------------- |
| Run or verify step         | `index.md` + `checklist.md`                             |
| Escalation key matches     | `index.md`, then one owning concern part                |
| New or deferred API        | `index.md` + `new-features.md`                          |
| Scope, API, coverage audit | `index.md` + `coverage.md`; add `checklist.md` for gate |

Concern parts are `tooling-and-types.md`, `runtime-compatibility.md`, `security.md`, `deprecations-and-removals.md`, and
`new-features.md`. Load one when triggered, never all by default. An unmatched trigger goes to `coverage.md` or stops.
Never load multiple sets in one task.

## Route the task

| Task            | Index                                |
| --------------- | ------------------------------------ |
| 18.3.x → 19.0.x | [18.3 → 19.0](18.3-to-19.0/index.md) |
| 19.0.x → 19.1.x | [19.0 → 19.1](19.0-to-19.1/index.md) |
| 19.1.x → 19.2.x | [19.1 → 19.2](19.1-to-19.2/index.md) |
| 19.2.x → 19.3.x | [19.2 → 19.3](19.2-to-19.3/index.md) |

## Scope and fallback

Web/React DOM only. Do not upgrade frameworks or support React Native/Expo/non-DOM, teach APIs, adopt features, fix
unrelated bugs, modernize tooling, or create tracking files. On 18.0–18.2, upgrade to 18.3.1 first. New APIs are named
only to recognize and defer. `react` owns current API usage; `nextjs-migration` owns framework upgrades. Without
`react`, use this skill and the official upgrade guide; without `nextjs-migration`, stop at framework/effective-runtime
checks.

### Ownership

`checklist.md` owns mandatory actions, pass conditions, and escalation keys. Concern parts own diagnosis, explanation,
and resolution. `coverage.md` owns stable IDs, owners, and final dispositions but not fix instructions.
`deprecations-and-removals.md` owns replacements and timing; `new-features.md` owns recognition and deferral. A detail
part may diagnose or expand a check but cannot add a mandatory step or change a pass condition; if it does, update
checklist and coverage.

### Security triage

Every step starts with security/advisory preflight: check `react-server-dom-*` advisories and patch vulnerable packages
before the step, even same-minor; then inventory CSP/nonces, Trusted Types, untrusted HTML or `dangerouslySetInnerHTML`,
SSR state serialization, and data boundaries. Config outside app code counts; unknown is present. Complete them before
the gate.

### Verification floor and rendering modes

Run existing checks first; if missing, the floor requires: TypeScript typechecking when used; a production build; a dev
Strict Mode render/interaction with console warnings; a production client render or critical path; for SSR apps,
streaming SSR plus hydration with changed surfaces; and step checks. If no executable runtime check can run, stop. A
build and tests alone do not prove a runtime migration. New errors, warnings, and hydration mismatches block;
investigate third-party warnings. Record an impossible mode as blocked, not passed. Server renderer, client bundle, and
pre-rendered or cached HTML must cut over together; mixed-version deployment is invalid. Version, purge, or bypass
prior-HTML caches; stop if cutover is not atomic.

### Baseline gate, closeout, and rollback

Record baseline; apply only the step; resolve compatibility in scope; run floor/step checks; compare failures/warnings
with baseline. Snapshot changes pass only when each difference is reviewed and explained by step behavior. Close out
against `coverage.md`: every change ID gets one disposition (not applicable with reason, required/done, verified,
deferred). Deferred deprecations go in the project's issue tracker or change description/final handoff; create no
tracking file. Accept, ship, or revert the step as one change set; verify in release-validation before the next step.
Any failed gate, unresolved new warning, or failed release check triggers rollback. Never start the next step while this
one is unresolved.

Rollback acts on the whole step: lockfile, configuration, generated files, reviewed snapshots. Before merge, restore
recorded baseline and remove complete diff without touching unrelated work; capture dirty baseline as commit or patch
first. After merge, revert the whole change set with version control, not hand-edited reverse migration. After
deployment, restore server renderer, client assets, and caches as one unit to the prior accepted version; a partial
rollback is a failed migration. Never overwrite unrelated work.

## Validation

Confirm window/runtime before applying; after applying, run floor/checklist checks, compare to baseline, and load
`coverage.md`. Recheck the step line's official patches before shipping; a new patch invalidates the claim until
reviewed or pinned. Record source date, exact versions, commands, and results. Never accept without gate/release
verification. Sources: [React 19.2](https://react.dev/blog/2025/10/01/react-19-2),
[React 19.3](https://react.dev/blog/2026/09/09/react-19-3),
[React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
