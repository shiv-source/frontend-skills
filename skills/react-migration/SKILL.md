---
name: react-migration
description:
  Use when upgrading React 19.1 to 19.2 or 19.2 to 19.3 in one hop, checking React/React DOM compatibility,
  deprecations, security-sensitive behavior, tooling constraints, or verifying a stepwise migration.
---

# React Migration

**Version:** React 19.3.1, React DOM 19.3.1, @types/react 19.3.4, @types/react-dom 19.3.0. Hops: React 19.1.x → 19.2.x
and 19.2.x → 19.3.x.

Apply one hop at a time; keep failures attributable to one minor release. Do not combine hops, feature adoption, or
unrelated cleanup.

## Project check

- **Eligibility:** inspect exact installed `react`/`react-dom`, package manager, lockfile, workspaces, rendering roots,
  type packages, compiler/lint setup, framework, existing validation commands, and current minor. Accept only 19.1.x →
  19.2.x or 19.2.x → 19.3.x. Stop before 19.1, at or beyond the target, or on React Native/Expo/non-DOM renderers.
- **Verified windows:** read hop index for floor, target patch, reviewed patches, and maintenance trigger. Resolve
  actual start and target patches. If start predates the floor or target resolves later, pin the verified target or
  review every intervening official patch, add changes to coverage, and record expanded evidence; otherwise stop. Never
  claim coverage from a range.
- **Effective runtime and framework:** enumerate every resolved `react`/`react-dom` copy per affected workspace and
  server/client root. Stop on a second copy, non-target copy, workspace on another minor, or mixed server/client
  pairing. Do not use overrides, forced resolutions, or peer overrides. Scope to one workspace or all sharing the copy.
  Framework React requires published support for exact target line and patch; a peer range can reject but not authorize.
  Verify server/client use target; stop if framework pins, vendors, patches another runtime, or requires an upgrade.
  `nextjs-migration` will own framework upgrades; fallback is published support plus effective resolution.
- **Tooling boundary:** change companion tooling during the hop only when the existing tool cannot install, parse, or
  build against target and the change is required to pass. Move a required upgrade with unrelated diagnostics to a
  separate prerequisite. React Compiler upgrades and optional lint-rule adoption are separate tasks, never mixed into
  the hop. Track new diagnostics; do not suppress them.
- **Baseline:** record checkout state, exact versions, commands, exit codes, and a normalized list of existing failures
  and warnings. The baseline may be red; the gate compares against it.

### Loading one hop

Load `SKILL.md`, the current hop `index.md`, then `checklist.md`. Allowed working sets:

| Need                                | Load                                                    |
| ----------------------------------- | ------------------------------------------------------- |
| Run or verify hop                   | `index.md` + `checklist.md`                             |
| Escalation key matches              | `index.md`, then one owning concern part                |
| Scope, proposed API, coverage audit | `index.md` + `coverage.md`; add `checklist.md` for gate |

Concern parts are `tooling-and-types.md`, `runtime-compatibility.md`, `security.md`, and `deprecations-and-removals.md`.
Load them one at a time when triggered, never all by default. An unmatched trigger goes to `coverage.md` or stops for
triage. Never load both hop sets in one task.

## Route the task

| Task            | Index                                |
| --------------- | ------------------------------------ |
| 19.1.x → 19.2.x | [19.1 → 19.2](19.1-to-19.2/index.md) |
| 19.2.x → 19.3.x | [19.2 → 19.3](19.2-to-19.3/index.md) |

## Scope and fallback

Web/React DOM only. Do not upgrade frameworks, migrate React 18/19.0, support React Native/Expo/non-DOM renderers, teach
new APIs, rewrite apps to adopt features, fix unrelated bugs, modernize build tooling, or create tracking files in the
consumer project. New APIs are named only to recognize and defer. `react` owns current API usage; `nextjs-migration`
will own framework upgrades. Without `react`, follow this skill and the official upgrade guide. Without
`nextjs-migration`, stop at the framework support and effective-runtime checks.

### Ownership

`checklist.md` owns mandatory actions, pass conditions, and escalation keys. Concern parts own diagnosis, explanation,
and resolution. `coverage.md` owns stable IDs, owners, and final dispositions but not fix instructions.
`deprecations-and-removals.md` owns replacements and timing. A detail part may diagnose or expand a check but cannot
introduce a mandatory step or change a pass condition; if it does, update the checklist and coverage inventory.

### Security triage

Every hop starts with a mandatory inventory: CSP headers and nonces, Trusted Types, untrusted HTML or
`dangerouslySetInnerHTML`, SSR state serialization, and server/client data boundaries. Configuration outside application
code counts; unknown counts as present. If any surface is present, complete the relevant `security.md` checks before the
gate can pass.

### Verification floor and rendering modes

Run existing checks first. If missing, the minimum floor still requires: typechecking when TypeScript is used; a
production build; a development Strict Mode render or interaction with console warnings captured; a production client
render or critical user path; for server-rendered apps, streaming SSR plus hydration including each changed surface; and
the hop-specific checks. If no executable runtime check can run, stop. A build and tests alone do not prove a runtime
migration. New errors, warnings, and hydration mismatches block; investigate third-party warnings. Record an impossible
mode as blocked, not passed. Server renderer, client bundle, and pre-rendered or cached HTML must cut over together;
mixed-version deployment is invalid. Version, purge, or bypass prior-HTML caches; if cutover cannot be atomic, stop.

### Baseline gate, closeout, and rollback

Record baseline; apply only the hop; resolve compatibility within scope; run floor and hop checks; compare
failures/warnings with baseline. Snapshot changes pass only when each difference is reviewed and explained by hop
behavior. Close out against `coverage.md`: every change ID gets one disposition—not applicable with reason, required and
done, verified, or deliberately deferred. Deferred deprecations go in the project's issue tracker or change
description/final handoff; create no tracking file. Accept, ship, or revert the hop as one change set; verify in
release-validation before the next hop. Any failed gate, unresolved new warning, or failed release check triggers
rollback. Never start the next hop while this one is unresolved.

Rollback acts on the whole hop: lockfile, configuration, generated files, reviewed snapshots. Before merge, restore
recorded baseline and remove complete diff without touching unrelated work; capture dirty baseline as commit or patch
first. After merge, revert the whole change set with version control, not hand-edited reverse migration. After
deployment, restore server renderer, client assets, and caches as one unit to the prior accepted version; a partial
rollback is a failed migration. Never overwrite unrelated work.

## Validation

Before applying, confirm window and effective runtime; after applying, run the floor and matching checklist checks,
compare to baseline, and load `coverage.md` for closeout. Recheck the hop line's official patches before shipping; a new
patch invalidates the claim until reviewed or pinned. Record source date, exact versions, commands, and results. Do not
accept a hop without its gate and release verification. Sources:
[React 19.2](https://react.dev/blog/2025/10/01/react-19-2), [React 19.3](https://react.dev/blog/2026/09/09/react-19-3),
[React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
