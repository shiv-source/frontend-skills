---
title: React Migration Skill Design
description:
  'Design record for the standalone react-migration skill: rationale, reference-set contract, goals, non-goals, and
  boundaries.'
status: approved
verified: '2026-12-31'
updatedAt: '2027-01-01'
tags:
  - design
  - migration
  - react
related:
  - docs/research/react-migration.md
  - docs/authoring.md
  - docs/skill-architecture.md
---

# React Migration Skill Design

## Intent

Add a standalone `react-migration` skill that lets a coding agent move a web React application from React 18.3.x to
19.0.x, then 19.0.x to 19.1.x, then 19.1.x to 19.2.x, and then 19.2.x to 19.3.x, one step at a time.

Each step is a separate, reviewable, revertible change that passes its own gate before the next step starts. The point
is to keep failures attributable to one minor release instead of combining two releases, new-feature adoption, and
unrelated cleanup.

The skill executes upgrades; it does not teach React. The `react` skill continues to own current React usage. This skill
owns the decision procedure and the compatibility work specific to each supported step.

Implemented at [skills/react-migration/SKILL.md](../../skills/react-migration/SKILL.md).

## Goals

- Refuse to skip a step or start the next one before the current one is accepted.
- Make patch coverage and the React runtime that actually executes explicit.
- Keep optional feature adoption and optional tooling changes out of a compatibility step.
- Handle deprecations without turning an upgrade into a broad refactor.
- Give each step a gate that works for projects whose baseline is already failing or lightly tested.
- Load only the step summary and the detail needed for the current step.
- Stay evidence-backed and useful without another skill installed.
- Leave a clean boundary for a future `nextjs-migration` skill.

## Non-goals

- Migrating React 18.0–18.2, or React 19.3 to a later minor.
- Upgrading Next.js, Remix, React Router, or another framework.
- React Native, Expo, or non-DOM renderers.
- Teaching new React 19.0–19.3 APIs or rewriting applications to use them.
- Fixing unrelated bugs, upgrading a package manager, or modernizing build tooling.
- Modifying a consumer project from this repository. The skill guides an agent working in that project.

## Anti-goals

The skill fails if it:

- jumps from 18.3 to 19.1, 19.0 to 19.2, or 19.1 to 19.3 in one step;
- certifies a migration from `package.json` while a server or client root still executes another React copy;
- claims coverage for a patch or framework runtime that was not verified;
- treats every new API in a release as part of the upgrade;
- invents code edits when the release needs only a version change and regression checks;
- hides new warnings with lint disables, snapshot rewrites, or suppressions;
- forces a React upgrade past a framework's published support or overrides a peer constraint;
- combines optional lint-rule adoption or compiler adoption with the runtime step;
- loads every step part by default;
- starts the next step before the current step is accepted or cleanly reverted.

## Constraints

- The repository skill contract applies: frontmatter, required sections, primary sources, access dates, one concern per
  file, and the 9,500-character and 500-line hard caps. Frontmatter descriptions stay version-agnostic and focus on
  trigger keywords; exact versions live in `**Version:**` lines.
- Reference sets live at the skill root, without a `references/` directory. The contract and validator must support this
  layout without changing existing flat references.
- The validator requires an exact set of skill directories. The skill addition, the new expected manifest, and the tests
  must land atomically so every commit passes validation.
- The version manifest remains current-line only. Historical step lines are evidence in the skill and research note, not
  package entries or release-watch targets.
- Current-facing catalog and ownership documents must describe nine skills. Dated plans and reports remain history and
  are not rewritten.
- The skill is web/React DOM focused. Framework-managed React is supported only when the framework and the effective
  runtime both satisfy the step.
- The skill does not create tracking files in the consumer project. Reports and deferred work use the project's existing
  change description or issue tracker.

## Approaches considered

1. **Reference set with an index and concern-specific parts. Chosen.** Each step is a top-level folder. `SKILL.md`
   routes to its `index.md`; the index sends the agent to only the part needed for the current step.
2. **One file per step.** Simplest routing and no validator change, but every step loads all compatibility,
   verification, deprecation, and deferred-adoption detail together. Rejected.
3. **Shared workflow reference plus flat step references.** Clean conceptual split, but the route table cannot load a
   shared reference and a step reference in one task under the exactly-once rule. Rejected.

## Skill structure

```text
skills/react-migration/
  SKILL.md
  18.3-to-19.0/
    index.md
    checklist.md
    tooling-and-types.md
    runtime-compatibility.md
    security.md
    deprecations-and-removals.md
    new-features.md
    coverage.md
  19.0-to-19.1/
    index.md
    checklist.md
    tooling-and-types.md
    runtime-compatibility.md
    security.md
    deprecations-and-removals.md
    new-features.md
    coverage.md
  19.1-to-19.2/
    index.md
    checklist.md
    tooling-and-types.md
    runtime-compatibility.md
    security.md
    deprecations-and-removals.md
    new-features.md
    coverage.md
  19.2-to-19.3/
    index.md
    checklist.md
    tooling-and-types.md
    runtime-compatibility.md
    security.md
    deprecations-and-removals.md
    new-features.md
    coverage.md
```

| File                           | Responsibility                                                                                                                                                |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SKILL.md`                     | Eligibility, installed and effective versions, baseline, one-step procedure, rollback, release gate, and routing to step indexes.                             |
| `index.md`                     | Step scope, verified version window, loading rules, and concrete triggers that select one owning part. No detailed migration rules.                           |
| `checklist.md`                 | The mandatory routine path: preconditions, version change, required edits, targeted checks, stop conditions, closeout, and exit criteria.                     |
| `tooling-and-types.md`         | Package resolution, type packages, compiler, lint, test, and build-tool compatibility. It is a tooling concern, not a standalone TypeScript API reference.    |
| `runtime-compatibility.md`     | Runtime behavior that can break without an automatic edit, why it changes, affected surfaces, and how to resolve failures.                                    |
| `security.md`                  | Security-sensitive behavior changed or exposed by the step: CSP, nonces, Trusted Types, untrusted HTML, SSR serialization, and server/client data boundaries. |
| `deprecations-and-removals.md` | APIs deprecated or removed by the step, their replacement, and whether to fix now or record follow-up.                                                        |
| `new-features.md`              | New APIs and features introduced by the step, recorded only to recognize and defer adoption until after acceptance.                                           |
| `coverage.md`                  | Stable change IDs for every notable official change, its owner part and disposition, plus new features deliberately deferred until after the step.            |

Future steps add one folder and one route row. They do not add branches to existing reference sets.

## Reference set rules

A reference set is a top-level directory in the skill named with its version step. It has one `index.md` and flat
Markdown part files in the same folder.

- A skill may contain standalone references under `references/*.md`, root-level reference sets, or both. This skill has
  no `references/` directory.
- `SKILL.md` routes to entries only: a standalone reference or a reference set's `index.md`. Every entry is routed
  exactly once. A route link to a part is invalid.
- A set index links only to parts in its own folder, using a bare relative path with no query or fragment. It links each
  part exactly once. It cannot link to another set, a standalone reference, or a skill outside its own folder.
- Part files contain no relative links and cannot route to each other.
- Every Markdown file in a set is either the index or an indexed part. Orphans, nested directories, missing indexes, and
  unexpected files fail validation.
- Indexes and parts are references for content checks: title, `## Read this when`, version line, final `## Sources`,
  code-fence rules, source URLs, budgets, and baseline rules.
- The one-step rule still applies. The index selects one concern part at a time; loading the whole set is not the
  default.
- Flat references and all other skills remain valid without adopting sets.

These rules are a narrow extension of the current contract. Relative links are allowed in the route table and from a set
index to its own parts, nowhere else.

## The step model

### Eligibility and verified version window

Before changing versions, determine the installed exact React and React DOM versions, package manager, lockfile,
workspaces, rendering roots, type packages, compiler and lint setup, framework, existing validation commands, and
current minor. Accept only 18.3.x → 19.0.x, 19.0.x → 19.1.x, 19.1.x → 19.2.x, or 19.2.x → 19.3.x. Stop before 18.3, at
or beyond the target, or on an unsupported renderer.

Each step declares an evidence window: the oldest supported starting patch, the verified target patch, and every
official patch release between them that was reviewed. Version lines still use `X.Y.x`; exact patches live in the index
body and research note.

Resolve the actual starting and intended target patches in the project. Within the window, proceed. If the target
resolves to a later patch, either pin the verified target for this step or review every intervening official patch note,
add any new change to `coverage.md`, and record the expanded evidence before proceeding. If the starting patch predates
the window, do the same review or stop. Never claim coverage from a range alone.

This skill is not covered by release watch for historical lines. Re-verification is a maintenance requirement in the
research note and step index: a newly published patch in a supported step line invalidates the "verified through" claim
until reviewed or explicitly pinned.

### Effective runtime and framework support

A declared dependency is not proof of the executing React. For each affected workspace and each server and client
rendering root, enumerate every resolved `react` and `react-dom` copy. Stop on a second copy, a non-target copy, a
workspace left on another minor, or a mixed server/client pairing. Do not use overrides, forced resolutions, or peer
overrides to make the graph look correct. Audit third-party React peer dependencies and internals users; never use
`--force` or `--legacy-peer-deps`; stop if a library lacks target support. Scope the step to one workspace or to every
workspace that shares the React copy.

For framework-managed React, published support for the exact target line and patch is required. A peer range can reject
a step but cannot authorize one. Verify that both server and client rendering use the target React runtime; if the
framework pins, vendors, or patches a different runtime, or if the target requires a framework upgrade, stop. A future
`nextjs-migration` skill owns framework upgrades and prerequisites; the fallback here is the published-support and
effective-resolution check.

Type packages use the matching React minor line, not runtime patch numbers, and must support the project's TypeScript
version. React Compiler, lint plugins, testing tools, and other companions must still install, parse, and build against
the target before the step starts.

### Tooling boundary

Change companion tooling during a runtime step only when the existing tool cannot install, parse, or build against the
target, and include it in the step only if it is required to pass. A required tool upgrade that brings unrelated
diagnostics is a separate prerequisite task before the runtime step. React Compiler upgrades and optional lint-rule
adoption are separate tasks after or before the step, never mixed into it. New diagnostics are tracked with their owner,
not suppressed to make the gate pass.

### Baseline, gate, and closeout

Every step follows the same sequence:

1. **Record a baseline, not necessarily a green one.** Record the checkout state, exact versions, commands, exit codes,
   and a normalized list of existing failures and warnings. The baseline may be red. The gate compares against this
   record, so pre-existing failures do not block a step but new ones do.
2. **Apply only the step.** Move the React package set to the verified target and update the lockfile. Make only tooling
   and type changes allowed by the tooling boundary. Do not change passing code or adopt features.
3. **Resolve compatibility within scope.** Use failed commands, changed behavior, and warnings as the boundary. Load the
   owning detail part for diagnosis, apply required fixes, and return to the checklist. Do not expand into passing code.
4. **Run the verification floor and step checks.** Use the project's commands where they exist and the minimum floor
   where they do not. Compare failures and warnings with the baseline. Snapshot changes pass only when each difference
   is reviewed and explained by the step's documented behavior changes.
5. **Close out against coverage.** Load `coverage.md` and assign every change ID one disposition: not applicable with a
   reason, required and done, verified, or deliberately deferred. A step cannot pass with an unclassified item. Deferred
   deprecations use the project's issue tracker when one exists; otherwise they go in the change description and final
   handoff. The skill creates no tracking file.
6. **Accept, ship, or revert this step.** The step is one change set on a recorded baseline. Verify it in the
   environment the project treats as release validation before the next step starts. Any failed gate, unresolved new
   warning, or failed release check triggers the rollback path below. Never start the next step while this one is
   unresolved.

### Verification floor and rendering modes

The project's existing checks run first. If a check is missing, the minimum floor still requires:

- typechecking when the project uses TypeScript;
- a production build;
- a development Strict Mode render or interaction with console warnings captured;
- a production client render or critical user path;
- for every rendering mode the project uses—sync SSR, streaming SSR, static prerender, RSC/Server Functions, and edge—a
  render/hydration or server-action check, including a route using each changed surface;
- with RSC, one production-like Server Function round-trip and error path;
- the step-specific checks in its checklist.

If no executable runtime check can be run, stop. A build and a test suite alone do not prove a runtime migration. New
errors, new warnings, and previously absent hydration mismatches block the gate. Third-party warnings introduced by the
change are investigated, not ignored. If the project cannot run a required mode, record it as a blocked check, not as a
pass.

For server-rendered apps, the server renderer, client bundle, pre-rendered HTML, CDN/edge caches, and service-worker
caches must cut over together. A mixed-version deployment is invalid, and caches holding HTML from the prior version
must be versioned, purged, or bypassed during cutover. If the deployment process cannot guarantee this, the step is
blocked.

### Rollback lifecycle

Rollback acts on the whole step, including lockfile, configuration, generated files, and reviewed snapshots.

- **Before merge:** restore the recorded baseline and remove the complete step diff without touching unrelated
  working-tree changes. A dirty baseline must be captured as a commit or patch before editing.
- **After merge:** revert the whole change set with version control. Do not hand-edit a reverse migration.
- **After deployment:** restore server renderer, client assets, and caches as one unit to the prior accepted version. A
  partial rollback is a failed migration.

No rollback path may overwrite unrelated work. A step is accepted only after its chosen release verification passes;
only then does the next step begin.

### Security triage

Every step begins with security/advisory preflight: check React and `react-server-dom-*` advisories and patch vulnerable
RSC packages before the step, even within the same minor. Then inventory CSP headers and nonces, Trusted Types,
untrusted HTML or `dangerouslySetInnerHTML`, SSR state serialization, and server/client data boundaries. Configuration
outside application code counts. Unknown counts as present.

When any surface is present, the checklist requires the relevant `security.md` checks before the gate can pass. Security
work cannot depend on the agent noticing a warning or already knowing that a deployment configuration exists.

### Change ownership

Each item has one canonical owner:

- `checklist.md` owns the mandatory action, pass condition, and escalation key.
- A concern part owns diagnosis, explanation, and resolution detail for its concern.
- `coverage.md` owns the stable change ID, its owner, and its final disposition. It does not restate fix instructions.
- `deprecations-and-removals.md` owns replacement and timing for affected APIs, `new-features.md` owns feature
  recognition and deferral, and `coverage.md` records the disposition.

The checklist may name a change ID or concrete warning text; it never hides a mandatory step in another part. Detail
parts may expand on why a check matters or how to resolve a failure, but cannot introduce a new mandatory step or change
a pass condition. If a detail part needs a new mandatory step, the checklist and coverage inventory change with it.

New APIs are named only so the agent can recognize and defer them. Adoption guidance belongs to `react`.

## Loading one step

Load `SKILL.md` and the current step's `index.md`, then load the checklist. The allowed working sets are:

| Need                               | Load                                                                          |
| ---------------------------------- | ----------------------------------------------------------------------------- |
| Perform or verify the step         | `index.md` plus `checklist.md`                                                |
| A checklist escalation key matches | Return to `index.md`, then add exactly one owning concern part                |
| A new or deferred API appears      | `index.md` plus `new-features.md`                                             |
| Decide scope or audit coverage     | `index.md` plus `coverage.md`; add `checklist.md` when making a gate decision |

The concern parts are `tooling-and-types.md`, `runtime-compatibility.md`, `security.md`, `deprecations-and-removals.md`,
and `new-features.md`. The index maps concrete symptoms, warning text, API names, and change IDs to exactly one owning
part. New APIs route to `new-features.md` for recognition and deferral; `coverage.md` records their disposition at
closeout. A checklist item carries the change ID or trigger as text, not a link. An unmatched trigger goes to
`coverage.md` or stops for triage; the agent does not guess by loading several parts.

A routine step loads the index and checklist. Detail parts load sequentially when triggered and are not kept together by
default. Closeout always loads `coverage.md`. Loading more than one reference set in one task is never allowed.

## Step boundaries

The 18.3-to-19.0 set covers the React 19 breaking-change and warning baseline: removed legacy React and React DOM APIs,
new deprecations, render error reporting, ref-callback cleanup behavior, StrictMode changes, Suspense/hydration
reporting, the modern JSX transform and TypeScript breaking changes, URL/error-info security changes, and RSC patch
hardening. 18.3.1 warnings are the preflight inventory; new 19.0 features are defer-only unless existing behavior
requires investigation.

The 19.0-to-19.1 set covers only the delta introduced in 19.1 that affects an application already on 19.0. Initial
source review shows development-only Owner Stacks and `captureOwnerStack`, broadened Suspense/hydration support, the
`useId` format change, a development effect warning, production `act` removal, HTML comment container removal, the
`use-sync-external-store` exports field, and RSC patch hardening. New DOM/RSC APIs such as `beforetoggle` events, dialog
improvements, `unstable_prerender`, and edge streaming are defer-only unless an existing behavior requires
investigation. RSC/Server Functions hardening and transport patches are the security-relevant behavior to verify.

The 19.1-to-19.2 set covers only the delta introduced in 19.2 that affects an application already on 19.1. Initial
source review shows the `useId` prefix change, SSR Suspense reveal behavior, container warnings, and the
`eslint-plugin-react-hooks` v6 tooling shift. New APIs such as Activity, `useEffectEvent`, `cacheSignal`, and
Performance Tracks are defer-only unless an existing behavior requires investigation. CSP nonce handling is the
security-relevant behavior to verify.

The 19.2-to-19.3 set covers only the 19.3 delta. Initial source review shows stricter development behavior for Effects
during hydration, the warning for bypassing `use()` after a suspended render (conditional `use()` remains valid), form
reset and submit event behavior, and resize-event batching. Stable View Transitions, fragment refs,
`browser()`/`onBrowserBailout`, direct Context rendering in Server Components, new DOM props/events, and `<Activity>` in
Flight are defer-only unless a compatibility failure points to them. Trusted Types pass-through is the security-relevant
behavior to verify; it does not justify adopting a new security feature during the step.

These lists are hypotheses for implementation research. The implementation verifies each item against official release
notes, the full changelog, and relevant reference pages across the declared patch window. If a release has no required
source edit, the checklist says so and carries the verification steps. `coverage.md` accounts for every notable official
change, so a restriction cannot hide in an unread part.

## Context efficiency

Working targets are at most 8,000 characters for `SKILL.md`, 2,000 per step index, 4,000 for the checklist, and 3,000
per detail part. These are review guidelines, not new validator limits; the repository hard caps remain 9,500 characters
and 500 lines per file and apply to every index and part.

A routine step loads the skill, index, and checklist. The concern parts are sequential and conditional, and coverage is
added at closeout. Depth comes from specific failure modes, checks, and decision boundaries, not a feature catalog. Code
snippets appear only where a source change is genuinely required, and then as short migration diffs.

## Repository and validation impact

### Canonical discovery and contract

The repository needs one canonical rule for which files belong to a skill and which are reference entries versus parts.
Every scanner must use the same rule, through a shared module or the same tested logic where tools cannot import each
other:

- validate-skill discovery, route table, structure, sources, budgets, baseline, and isolation;
- version-manifest drift checks for version lines;
- freshness, budget, and source-link reports;
- example discovery and convention checks.

Root-set files cannot be visible to one tool and invisible to another. Tests cover a skill with only flat references,
one with root sets, one with both, and invalid layouts. The validator rejects route links to parts, index links outside
their set, duplicate or missing index links, nested directories, orphan parts, and unexpected files.

`SKILL.md` relative links remain confined to the route table. The loading table uses literal paths, not links.
Index-to-part links are bare relative paths. No fragments or query strings are allowed on those links.

### Examples and historical verification

The example harness walks all Markdown under a skill, so new set files enter it automatically. Migration diffs use a
`migration` fence label; no unlabelled TypeScript or TypeScript-like snippet is added, and the example baseline is not
expanded to accommodate the skill.

The shared example environment is pinned to React 19.3, so it cannot prove 18.3, 19.0, 19.1, or 19.2 behavior.
Historical behavior is verified in temporary workspaces with the exact starting and target versions, with commands and
results recorded in the research note and task commit. `validate:all` and `verify:examples` are both required before
each commit because the latter is not part of the former.

### Version manifest and sources

`react-migration` is added to the `skills` array only for current manifest packages at least one of its version lines
cites, including the React runtime and type packages and any other exact version it names. It is not added to every
package that mentions React. Step version lines use `X.Y.x`, which the drift checker ignores; any exact version in a
checked version line must be a verified version for this skill in the manifest.

The version-gate table in `docs/authoring.md` shows only the current manifest line in its parsed column; the supported
step lines are described in prose outside that column. Manifest drift scans root-set index and part version lines. No
manifest schema, generated dependency file, lockfile dependency, or release-watch target changes for historical steps.

Sources use the already allowed official hosts, primarily `react.dev` and `github.com/react/react`. Every index and part
has primary sources and an access date. No source allowlist change is planned.

### Current-facing documentation

The atomic ninth-skill and reference-set change updates current-facing ownership, authoring, catalog, integration
recipes, validation, tool, CI, and pull-request documentation. This includes at least `README.md`, `AGENTS.md`,
`docs/index.md`, `docs/skill-architecture.md`, `docs/authoring.md`, `docs/integration-recipes.md`, `docs/scripts.md`,
current tool guides, and the pull-request template. Counts and sample output are corrected or made non-specific. Dated
audit reports and completed plans are left as history. The research index gains the new evidence note.

The existing `react` skill gets one narrow handoff: below-gate guidance names `react-migration` as optional for 18.3,
19.0, 19.1, and 19.2 projects and keeps the external upgrade guide as fallback. Its API guidance does not change.
Ownership and optional dependency direction add the same handoff while keeping both skills standalone.

At the time, the work was tracked in a dedicated implementation plan that was later removed; documentation validation no
longer checks plan files. Each plan task was one validated commit with `validate:all`, `verify:examples`, and
task-specific evidence recorded in the body.

## Implementation handoff (historical)

The removed implementation plan listed these remaining items:

- Verify exact patch windows, compatibility items, and security behavior for all four steps from official sources.
- Set stable change IDs and map every item to one owner part and checklist action.
- Write exact baseline, minimum-floor, closeout, and rollback procedures without making them project-specific.
- Define the shared reference-set discovery contract and all validator/report tests before the skill uses it.
- Break the work into research, reference-set contract and tooling, and atomic skill-plus-registration tasks with exact
  files and validation commands.
