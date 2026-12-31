# React Migration Skill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the standalone `react-migration` skill for independently shippable React 19.1 → 19.2 and 19.2 → 19.3 hops, supported by root-level reference sets and repository validation.

**Architecture:** A short `SKILL.md` owns the one-hop procedure. Each hop is a root-level folder with an `index.md` that routes to one concern at a time. A shared discovery module lets every repository scanner see the same flat references and root-level reference sets.

**Tech Stack:** Markdown Agent Skills, TypeScript executed with `tsx`, Node's test runner, pnpm scripts, JSON version manifest, Markdown lint and Prettier.

**Spec:** `docs/design/react-migration-skill-design.md`

## Progress

| Task | Status  |
| ---- | ------- |
| 0    | Done    |
| 1    | Done    |
| 2    | Done    |
| 3    | Done    |
| 4    | Done    |
| 5    | Done    |
| 6    | Done    |

## Global Constraints

- Work only in `/Users/shivkumar/projects/frontend-skills`. Never push, amend, rebase, or force-push.
- One task is one commit. Stage only the files named by the task. Do not use `git add -A`.
- Every task commit, including Task 0, runs `pnpm run validate:all` and `pnpm run verify:examples`, plus task-specific checks, and records the commands and outcomes in its body. `validate:all` includes `validate:manifest`, which always checks npm freshness and has no offline mode: npm registry access is required. If the registry is unavailable, record the exact failure and treat the commit gate as blocked until it can run; do not claim a pass.
- The optional source-link check (`--check-links`) remains separate from the required gate. Run it when the environment permits and record any transient limitation separately.
- Existing skills and their flat `references/*.md` files must keep working without adopting reference sets.
- Do not add a `references/` directory to `skills/react-migration/`. Hop sets live at the skill root.
- Only `SKILL.md` routes entries. A set `index.md` links only its own parts exactly once, using bare relative paths. Parts have no relative links.
- Every index and part has a title, `## Read this when`, a `**Version:**` line, and a final `## Sources` with primary URLs and an access date.
- Use `migration` fence labels for migration diffs. Do not add unlabeled TypeScript or deprecated-API fences or example verification exemptions; examples must pass without baseline debt.
- Do not add historical React versions to `frontend-skills-lock.json`, the manifest schema, generated dependency files, or release watch.
- Use official primary sources accepted by the repository, primarily `react.dev` and `github.com/react/react`.
- Update the Progress table in this file in every task commit. Do not modify completed hardening reports or dated research to make old counts look current.
- Meet the design working targets unless a file cannot stay within them without losing required safety detail: at most 8,000 characters for `SKILL.md`, 2,000 per hop index, 4,000 for the checklist, and 3,000 per detail part. The repository hard caps remain 9,500 characters and 500 lines.

## Review Focus

These are the highest-risk integration behaviours. Each is pinned by a test in the named task.

- A route points at a hop part instead of its index, or an index links outside its folder: validation must fail. Task 3.
- A root-set file is omitted from freshness, budget, source-link, or version-drift checks: the consumer must see it. Tasks 3 and 4.
- A skill mixes flat references and root sets, or a set has a missing, duplicate, or orphan link: discovery and validation must classify or reject it correctly. Tasks 2 and 3.
- A linked Markdown file under `.plan/` is skipped by documentation validation: the registered migration plan must be checked. Task 4.
- A root-set migration fence is treated as runnable, or an unlabeled TypeScript fence is ignored by convention checks: the harness must keep the existing distinction. Task 4.
- A design requirement is missing from the authored skill or a working target is exceeded: Task 6 must fail rather than record it as a limitation.

---

### Task 0: Commit the approved design and register the plan

**Files:**

- Create: `docs/design/react-migration-skill-design.md` (already present in the worktree)
- Create: `.plan/REACT-MIGRATION-PLAN.md` (already present in the worktree)
- Modify: `.plan/PLAN.md` (active follow-on plan link already present)

**Interfaces:**

- Establishes a clean baseline tree before implementation so no later task leaves the design or plan registration untracked.
- `.plan/PLAN.md` contains the registration line `**Active follow-on plan:** [React Migration Skill](REACT-MIGRATION-PLAN.md)`.

- [ ] **Step 1: Confirm the design and plan registration**

Set the design status line in `docs/design/react-migration-skill-design.md` to `Approved` and the date to the approval date. Confirm `.plan/PLAN.md` contains the registration link above. Do not rewrite completed historical plans or reports.

- [ ] **Step 2: Validate the registration commit**

Run:

```bash
pnpm run validate:all
pnpm run verify:examples
```

Expected: every command exits 0. If npm freshness cannot run, record the exact failure and keep the commit gate blocked.

- [ ] **Step 3: Commit**

```bash
git add docs/design/react-migration-skill-design.md .plan/REACT-MIGRATION-PLAN.md .plan/PLAN.md
git commit -m "docs(plan): register React migration design and plan"
```

Record the validation commands and outcomes in the commit body.

---

### Task 1: Verified evidence for both hops

**Files:**

- Create: `docs/research/react-migration.md`
- Modify: `docs/research/index.md`
- Modify: `docs/index.md` (research map row only)
- Modify: `.plan/REACT-MIGRATION-PLAN.md` (status row)

**Interfaces:**

- Produces stable change IDs used by the skill in Task 5: `R19.2-NN` for the 19.1 → 19.2 hop and `R19.3-NN` for the 19.2 → 19.3 hop.
- Every inventory row has these fields: `ID`, `Official change`, `Category`, `Instruction owner`, `Trigger / warning text / API / surface`, `Required action or check`, `Verified patches`, `Source`.
- `Category` is one of `required`, `behavior`, `security`, `deprecation`, `deferred`.
- `Instruction owner` is one of `checklist`, `tooling-and-types`, `runtime-compatibility`, `security`, or `deprecations-and-removals`. `coverage` is not an instruction owner: it owns the stable ID, owner, and disposition, not diagnosis or fix instructions. Deferred-only features use `Instruction owner: checklist` with an action to recognize, not adopt, and record the deferred disposition at closeout.
- Producers supply exact trigger text: warning text when the official source provides it, or the affected API/surface and observable symptom when it does not.
- Produces the exact verified patch window for each hop: minimum supported starting patch, verified target patch, and every official patch release reviewed between them.

- [ ] **Step 1: Collect official version and release evidence**

Run and record the outputs outside the committed tree:

```bash
npm view react@19.1 version
npm view react@19.2 version
npm view react@19.3 version
npm view react-dom@19.1 version
npm view react-dom@19.2 version
npm view react-dom@19.3 version
npm view @types/react@19 version
npm view @types/react-dom@19 version
```

Use the official React 19.2 and 19.3 release posts, the React versions page, the `react/react` changelog, the React 19 upgrade guide, and the relevant React, React DOM, ESLint plugin, and Trusted Types reference pages. Verify every change from 19.1 onward that affects an application already on that minor. Do not copy the hypothesis list from the design as evidence. Record the exact starting floor, exact verified target patch, and every official patch reviewed between them; never use “latest” as a substitute for a recorded patch boundary.

- [ ] **Step 2: Run historical runtime probes at the exact boundaries**

Create a temporary workspace outside the repository, install React and React DOM at the exact minimum starting patch and exact verified target patch for each hop, and include any intervening patch that the verified window reviews. Probe each runtime or security row whose checklist check depends on observed behavior, including the design's expected areas after confirming them from official sources: `useId` SSR ID shape across the 19.1, 19.2, and 19.3 boundaries; 19.2 SSR Suspense reveal and CSP nonce behavior where the environment can observe it; and 19.3 hydration Strict Mode, invalid `use` placement, form reset/submit, resize batching, and Trusted Types pass-through where the environment can observe them. Record the exact versions, commands, and observed results for each probe. If a probe cannot run, record the command and failure and mark that claim source-verified only; its checklist check must not claim runtime verification. Delete the workspace before committing.

- [ ] **Step 3: Write the research note**

Create `docs/research/react-migration.md` with these sections:

- `Scope and verified windows`: one table per hop with the exact starting floor, exact target patch, reviewed patches, verification date, and maintenance trigger when a newer patch ships.
- `Change inventory`: the two tables defined in Interfaces. Include new APIs as `deferred` rows the agent must recognize and must not adopt during the hop. Include tooling, runtime, security, and deprecation changes. Each row has exactly one instruction owner and the exact trigger, warning text or API/surface needed for the hop index.
- `Effective runtime and framework support`: evidence for checking every resolved React copy and for treating framework peer ranges as a rejection check, not authorization.
- `Historical verification`: exact boundary patches, commands, observed probe results, and any claim that remained source-verified only.
- `Maintenance triggers`: what invalidates each verified window, including a newly published patch in a supported hop line.
- `Sources`: official URLs with `Accessed YYYY-MM-DD`.

Every notable official change gets one ID and one instruction owner. Do not put migration instructions in the research note; record the fact, classification, required action/evidence, and trigger.

- [ ] **Step 4: Index the research note**

Add `react-migration.md` to the topic map in `docs/research/index.md` with a one-line conclusion about hop-by-hop migration evidence. Add the same research row to the Research map in `docs/index.md`.

- [ ] **Step 5: Validate the evidence commit**

Run:

```bash
pnpm run validate:all
pnpm run verify:examples
```

Expected: all pass; documentation links pass, and existing skills and examples are unchanged. If npm freshness is unavailable, record the failure and keep the gate blocked.

- [ ] **Step 6: Commit**

```bash
git add docs/research/react-migration.md docs/research/index.md docs/index.md .plan/REACT-MIGRATION-PLAN.md
git commit -m "docs(research): verify React 19.1 to 19.3 migration hops"
```

Record the source list, exact boundary patches, probe results, validation commands, and outcomes in the commit body.

---

### Task 2: Shared discovery for flat references and root reference sets

**Files:**

- Create: `tools/shared/skill-references.ts`
- Create: `tools/shared/tests/skill-references.test.ts`
- Modify: `.plan/REACT-MIGRATION-PLAN.md` (status row)

**Interfaces:**

```ts
export type SkillReferenceEntryKind = 'flat' | 'set-index'

export interface SkillReferencePart {
  relativePath: string
  absolutePath: string
  fileName: string
}

export interface SkillReferenceEntry {
  relativePath: string
  absolutePath: string
  kind: SkillReferenceEntryKind
  setName?: string
  parts: SkillReferencePart[]
}

export interface SkillReferenceLayout {
  entries: SkillReferenceEntry[]
  files: string[]
  errors: Array<{ relativePath: string; message: string }>
}

export function isReferenceSetName(name: string): boolean
export function discoverSkillReferences(skillDir: string): SkillReferenceLayout
```

- `relativePath` uses POSIX separators and is relative to the skill directory. `fileName` is the basename within a set directory.
- `files` is the sorted list of every reference Markdown file's skill-relative POSIX path, including flat entries and all set files. Consumers join each `files` entry with `skillDir`/`root` for reads and use the relative value for display.
- Flat entries are direct `references/*.md` files. They have no parts.
- A set directory name matches `<major>.<minor>-to-<major>.<minor>`. It must contain `index.md` and at least one flat sibling Markdown part. The part list excludes `index.md`.
- Discovery returns layout errors for a set without `index.md`, a set without parts, a set-like directory or other unexpected top-level directory, an unexpected top-level file other than `SKILL.md`, nested directories in a set or under `references/`, and non-Markdown files in set directories.

- [ ] **Step 1: Write failing discovery tests**

Create `tools/shared/tests/skill-references.test.ts` covering:

- a flat-only skill returns one `flat` entry and no sets; `files` contains only `references/guide.md` as a skill-relative POSIX path;
- a root set with `19.1-to-19.2/index.md` and two parts returns one `set-index` entry with exactly those parts in sorted order, and no flat entries;
- a skill with both a flat reference and a root set returns both entries with stable ordering and every file in `files`;
- a set missing `index.md`, a set with only `index.md`, a set-like directory with an invalid name, a nested directory in a set, a nested directory under `references/`, a non-Markdown file inside a set, an unexpected top-level directory, and an unexpected top-level file each produce a layout error and do not silently disappear;
- `isReferenceSetName` accepts `19.1-to-19.2` and rejects `references`, `19.1`, `latest`, and `19.1-to-19`; an invalid set-like directory name also fails discovery.

Run:

```bash
pnpm exec tsx --test tools/shared/tests/skill-references.test.ts
```

Expected: FAIL because the module does not exist.

- [ ] **Step 2: Implement the discovery module**

Implement the exports above in `tools/shared/skill-references.ts`. Read filesystem entries synchronously, sort all returned arrays by `relativePath`, and return errors rather than throwing for invalid layouts. Do not import from `tools/validate-skills/`; this module is the shared contract.

- [ ] **Step 3: Verify the module**

Run:

```bash
pnpm exec tsx --test tools/shared/tests/skill-references.test.ts
pnpm test
pnpm run typecheck
pnpm run validate:all
pnpm run verify:examples
```

Expected: all discovery tests, the full test suite, and repository checks pass.

- [ ] **Step 4: Commit**

```bash
git add tools/shared/skill-references.ts tools/shared/tests/skill-references.test.ts .plan/REACT-MIGRATION-PLAN.md
git commit -m "feat(tooling): add shared skill reference discovery"
```

Record the validation commands and outcomes in the commit body.

---

### Task 3: Validate root-level reference sets and tighten link rules

**Files:**

- Modify: `tools/validate-skills/skill-validation.ts`
- Modify: `tools/validate-skills/skill-file.ts`
- Modify: `tools/validate-skills/route-table.ts`
- Modify: `tools/validate-skills/reference-file.ts`
- Modify: `tools/validate-skills/reference-files.ts`
- Modify: `tools/validate-skills/freshness-report.ts`
- Modify: `tools/validate-skills/budget-report.ts`
- Modify: `tools/validate-skills/link-check.ts`
- Create: `tools/validate-skills/tests/reference-sets.test.ts`
- Modify: `tools/validate-skills/tests/helpers.ts`
- Modify: `docs/skill-architecture.md`
- Modify: `docs/authoring.md`
- Modify: `docs/tools/validate-skills.md`
- Modify: `.plan/REACT-MIGRATION-PLAN.md` (status row)

**Interfaces:**

- Consumes `discoverSkillReferences` and `SkillReferenceLayout` from Task 2. Shared `files` entries are skill-relative POSIX paths; resolve them against `skillDir` for reads and use them directly for display paths.
- `validateReferenceFile` receives the file's skill-relative path, its role (`flat`, `set-index`, or `set-part`), and the set's part paths. It keeps the existing structure, source, budget, content, and baseline checks.
- The validator still accepts only standalone entries in `## Route the task`: `references/*.md` or `<set>/index.md`. It never accepts a part path in that table.
- A set index may contain relative links only to its own parts, each exactly once, with a bare relative path and no query or fragment. A part may contain no relative links.
- `referenceFilesFor(skillDir)` remains the absolute-path adapter for existing consumers by resolving the shared `files` list against `skillDir`.

- [ ] **Step 1: Add failing validator tests for reference sets**

Create `tools/validate-skills/tests/reference-sets.test.ts`. Extend `tests/helpers.ts` with an option that writes a root-level set (`index.md` plus named parts) without changing the default flat fixture. Cover:

- a skill with one root set and correctly routed `index.md` passes, proving discovery supports a route to a set index;
- routing directly to `19.1-to-19.2/checklist.md` fails with rule `route-link` (this is a regression guard: the current flat-only rule already rejects it; pair it with the passing index route above);
- an index link to another set, to `references/guide.md`, outside the skill, or to itself fails with `reference-link`;
- duplicate, missing, orphan, or fragmented index links to a part fail with `routing` or `reference-link`;
- index links using `./checklist.md`, a query string, or a fragment fail with `reference-link`;
- a part with a relative link fails with `reference-link`;
- a missing index, a nested directory, an unexpected file, and a set with no parts fail with rule `layout` and name the offending skill-relative path;
- an index or part missing `## Read this when`, a version line, or final `## Sources` fails with the same rules as a flat reference;
- a set file with an unlabeled TypeScript fence is counted by the baseline rules, not skipped;
- a skill containing both a flat reference and a root set validates when both are routed correctly;
- `collectSourceFreshness` counts both set index and part files and their access dates;
- `collectBudgetTargetWarnings` reports an oversized set file;
- source URL collection includes URLs from set index and part files (export `collectSkillSourceUrls` or inject collection so the test does not need the network).

Run:

```bash
pnpm exec tsx --test tools/validate-skills/tests/reference-sets.test.ts
```

Expected: FAIL because the validator only discovers `references/*.md` and has no root-set layout/routing support.

- [ ] **Step 2: Integrate shared discovery in validation**

Update `skill-validation.ts`, `skill-file.ts`, `route-table.ts`, and `reference-files.ts` to use `discoverSkillReferences`. Route-table counts compare skill-relative entry paths. Layout errors are reported with the skill-relative file path and rule `layout`; the valid route set is a flat `references/*.md` entry or a `<set>/index.md` entry. Never route a part path.

Change `validateReferenceFile` to accept a role-aware descriptor. For a flat file or set part, retain the no-relative-link rule. For a set index, parse relative links and enforce same-folder, bare `.md` part targets, exactly-once linking, and no links outside the set. Keep fragment and query strings invalid for index links.

- [ ] **Step 3: Make reports use the same file list**

Update `freshness-report.ts`, `budget-report.ts`, and `link-check.ts` to use the shared `files` list through `referenceFilesFor` or discovery. Do not keep a second flat glob. Ensure tests exercise `collectSourceFreshness`, `collectBudgetTargetWarnings`, and source URL collection, not only validation errors, for root-set files.

- [ ] **Step 4: Update the normative contract and tool guide**

In `docs/skill-architecture.md`, update the layout tree, file budgets, required reference structure, route-table rules, link rules, content rules, and validation strategy to describe flat entries, root-level sets, indexes, and parts. State that existing flat references stay valid. In the content rules, name `tooling-and-types.md` as the migration tooling concern, not a standalone TypeScript API reference.

In `docs/authoring.md`, update the reference-structure and link rules. Remove the unconditional statement that references may never link to another file; replace it with the narrow index-to-own-parts rule. State that `tooling-and-types.md` is a migration tooling concern, not a standalone TypeScript API reference.

In `docs/tools/validate-skills.md`, describe set discovery, entry routing, role-aware link checks, and report coverage.

Do not change the nine-skill count yet; that is Task 5.

- [ ] **Step 5: Verify isolated and full validation**

Run:

```bash
pnpm exec tsx --test tools/validate-skills/tests/reference-sets.test.ts
pnpm test
pnpm run typecheck
pnpm run validate:all
pnpm run verify:examples
```

Expected: all pass, with the existing eight skills still validating under flat references.

- [ ] **Step 6: Commit**

```bash
git add tools/validate-skills/skill-validation.ts tools/validate-skills/skill-file.ts tools/validate-skills/route-table.ts tools/validate-skills/reference-file.ts tools/validate-skills/reference-files.ts tools/validate-skills/freshness-report.ts tools/validate-skills/budget-report.ts tools/validate-skills/link-check.ts tools/validate-skills/tests/reference-sets.test.ts tools/validate-skills/tests/helpers.ts docs/skill-architecture.md docs/authoring.md docs/tools/validate-skills.md .plan/REACT-MIGRATION-PLAN.md
git commit -m "feat(validator): validate root-level reference sets"
```

Record the validation commands and outcomes in the commit body.

---

### Task 4: Align drift, documentation, and example checks with reference sets

**Files:**

- Modify: `tools/version-manifest/drift.ts`
- Create: `tools/version-manifest/tests/drift-reference-set.test.ts`
- Modify: `tools/validate-docs/discover.ts`
- Modify: `tools/validate-docs/tests/validate-docs.test.ts`
- Create: `tools/verify-examples/tests/reference-sets.test.ts`
- Modify: `docs/authoring.md` (historical verification procedure)
- Modify: `.plan/REACT-MIGRATION-PLAN.md` (status row)

**Interfaces:**

- `validateDocDrift` reads every file returned by shared reference discovery, joining the skill-relative path against the repository root for reads and reporting `skills/<skill>/<relativePath>`.
- `collectMarkdownFiles` includes `.plan/REACT-MIGRATION-PLAN.md` explicitly alongside `.plan/PLAN.md` so its relative links are validated.
- Example convention tests consume `collectConventionDebt` and `collectRecords` from `tools/verify-examples/`; no second Markdown walker is added.

- [ ] **Step 1: Add failing drift and documentation tests**

Create `tools/version-manifest/tests/drift-reference-set.test.ts`:

- a root-set index with `**Version:** React 19.2.x` passes because the non-exact line is not a drift token (regression guard);
- a root-set index with an exact unverified version fails, and the error names the index path;
- a root-set part with an exact unverified version fails, and the error names the part path;
- an exact verified version in a root-set part passes (regression guard).

Extend `tools/validate-docs/tests/validate-docs.test.ts`:

- a fixture with a broken relative link in `.plan/REACT-MIGRATION-PLAN.md` fails validation;
- the same file with a valid link passes;
- a different Markdown file under `.plan/` that is not registered is not added implicitly.

Run:

```bash
pnpm exec tsx --test tools/version-manifest/tests/drift-reference-set.test.ts tools/validate-docs/tests/validate-docs.test.ts
```

Expected: the registered-plan link failure and the unverified root-set exact-version failures FAIL before the production change; the non-exact and verified-version happy paths are regression guards.

- [ ] **Step 2: Integrate shared discovery into manifest drift**

Update `tools/version-manifest/drift.ts` to import the shared discovery module, not `tools/validate-skills/`. Iterate the returned reference files in sorted order, join each relative path against the repository root for reading, and call the existing reference version-line check with the repository-relative display path. Keep the `findMissingManifestSkills` check unchanged. Do not change the manifest schema or release-watch logic.

- [ ] **Step 3: Register the plan in documentation discovery**

Update `tools/validate-docs/discover.ts` to include `.plan/REACT-MIGRATION-PLAN.md` explicitly alongside `.plan/PLAN.md`. Do not glob or add arbitrary files under `.plan/` because completed reports are history and may contain links outside the current validation set.

- [ ] **Step 4: Add example-convention regression tests**

Create `tools/verify-examples/tests/reference-sets.test.ts` using a temporary repository with a root-set `index.md` and part:

- a plain `ts` fence without a path label is collected as unlabeled convention debt;
- a `ts migration` fence is not collected as unlabeled or runnable;
- a `ts migration` fence containing a deprecated API is exempt from deprecated-API debt;
- a path-labeled runnable TypeScript fence in a root-set part is included in example records.

Use existing helpers and `collectConventionDebt` and `collectRecords`. These are regression guards because the current scanners already walk all Markdown recursively; do not alter the scanners to special-case the new folders.

- [ ] **Step 5: Document historical verification**

Add a subsection to `docs/authoring.md` explaining that the shared example environment is pinned to the current React line. Historical hop verification must use a temporary workspace with exact starting and target versions, record commands and results in the research note and commit body, and delete the workspace. State that this evidence does not enter the manifest or generated dependency workspace.

- [ ] **Step 6: Verify**

Run:

```bash
pnpm exec tsx --test tools/version-manifest/tests/drift-reference-set.test.ts tools/validate-docs/tests/validate-docs.test.ts tools/verify-examples/tests/reference-sets.test.ts
pnpm test
pnpm run validate:all
pnpm run verify:examples
```

Expected: all pass.

- [ ] **Step 7: Commit**

```bash
git add tools/version-manifest/drift.ts tools/version-manifest/tests/drift-reference-set.test.ts tools/validate-docs/discover.ts tools/validate-docs/tests/validate-docs.test.ts tools/verify-examples/tests/reference-sets.test.ts docs/authoring.md .plan/REACT-MIGRATION-PLAN.md
git commit -m "feat(tooling): cover reference sets across repository checks"
```

Record the validation commands and outcomes in the commit body.

---

### Task 5: Add `react-migration` and register the ninth skill atomically

**Files:**

- Create: `skills/react-migration/SKILL.md`
- Create: `skills/react-migration/19.1-to-19.2/{index,checklist,tooling-and-types,runtime-compatibility,security,deprecations-and-removals,coverage}.md`
- Create: `skills/react-migration/19.2-to-19.3/{index,checklist,tooling-and-types,runtime-compatibility,security,deprecations-and-removals,coverage}.md`
- Modify: `tools/validate-skills/skill-contract.ts`
- Modify: `tools/validate-skills/manifest.ts`
- Modify: `tools/validate-skills/tests/cli.test.ts`
- Modify: `frontend-skills-lock.json`
- Modify: `skills/react/SKILL.md`
- Modify: `README.md`
- Modify: `AGENTS.md`
- Modify: `CLAUDE.md`
- Modify: `docs/index.md`
- Modify: `docs/skill-architecture.md`
- Modify: `docs/authoring.md`
- Modify: `docs/integration-recipes.md`
- Modify: `docs/scripts.md`
- Modify: `docs/version-manifest.md`
- Modify: `docs/tools/index.md`
- Modify: `docs/tools/validate-skills.md`
- Modify: `docs/tools/verify-examples.md`
- Modify: `docs/tools/validate-docs.md`
- Modify: `.github/pull_request_template.md`
- Modify: `.plan/REACT-MIGRATION-PLAN.md` (status row)

**Interfaces:**

- Consumes the change IDs, instruction owners, verified windows, maintenance triggers, and sources from Task 1.
- Consumes the set validation and routing rules from Tasks 2–4.
- Produces a skill that routes only to `19.1-to-19.2/index.md` and `19.2-to-19.3/index.md`.
- The `SKILL.md` `**Version:**` line names only the exact manifest verified versions for the four registered packages: `React 19.3.1, React DOM 19.3.1, @types/react 19.3.4, @types/react-dom 19.3.0` at implementation time (derive from the manifest if those values changed). Do not put React Compiler, TypeScript, Node, or any other exact `X.Y.Z` token on that line. Name hop lines only as `19.1.x → 19.2.x` and `19.2.x → 19.3.x`. Hop file `**Version:**` lines use only `X.Y.x` tokens and no exact patch tokens.
- `react-migration` is added to the `skills` arrays for `react`, `react-dom`, `@types/react`, and `@types/react-dom` only. Do not add it to unrelated packages or add historical React manifest entries.
- In `docs/authoring.md`'s version-gate table, add a `react-migration` row whose Target baseline cell contains only `React and React DOM 19.3.x`. Put `19.1.x → 19.2.x` and `19.2.x → 19.3.x` only in a prose paragraph after the table, never in the parsed Target baseline cell.

- [ ] **Step 1: Write `SKILL.md`**

Use the required repository sections in order: `## Project check`, `## Route the task`, `## Scope and fallback`, `## Validation`. The frontmatter description starts with `Use when` and names React 19.1→19.2, 19.2→19.3, one-hop upgrades, deprecations, compatibility, and verification.

Include the complete decision procedure from the design, with these required rules assigned to `SKILL.md` or a named section of a hop set:

- eligibility and verified window: exact installed versions, package manager/lockfile/workspaces, rendering roots, framework, type packages, compiler/lint setup, and current minor; accept only the two hops; stop before 19.1, at or beyond target, or on unsupported renderer; newer/older patch requires reviewing every official patch and recording expanded evidence or pinning/stopping; never claim coverage from a range;
- effective runtime and framework support: enumerate every resolved React copy across workspaces and server/client roots; stop on a second copy, non-target copy, workspace on another minor, or mixed server/client pairing; no overrides, forced resolutions, or peer overrides; framework requires published support for the exact target line and patch, a peer range can reject but not authorize, verify both server and client use target runtime, stop on pinned/vendored/patched runtime or required framework upgrade; a future `nextjs-migration` owns framework upgrades;
- tooling boundary: companion tooling changes only when existing tool cannot install, parse, or build target and is required to pass; unrelated diagnostics are a separate prerequisite; React Compiler upgrades and optional lint-rule adoption are separate tasks, never mixed into the hop; track new diagnostics rather than suppressing them;
- baseline and gate: record a baseline that may be red with checkout state, exact versions, commands, exit codes, and normalized existing failures/warnings; apply only the hop; resolve compatibility within scope; snapshots pass only when reviewed differences are explained by the hop; close out every change ID with one disposition (not applicable with reason, required and done, verified, or deliberately deferred); deferred deprecations go to the project's tracker or change description/final handoff; the skill creates no tracking file;
- verification floor and rendering modes: existing checks first; missing checks still require TypeScript typechecking when TypeScript, production build, development Strict Mode render/interaction with console warnings captured, production client render or critical path, streaming SSR plus hydration including each changed surface for server-rendered apps, and hop-specific checklist checks; if no executable runtime check can run, stop; new errors, warnings, and hydration mismatches block; investigate third-party warnings; blocked checks are not passes; server renderer, client bundle, and pre-rendered/cached HTML must cut over together, with caches versioned, purged, or bypassed, or the hop is blocked;
- security triage: mandatory inventory of CSP headers/nonces, Trusted Types, untrusted HTML or `dangerouslySetInnerHTML`, SSR state serialization, and server/client data boundaries; configuration outside application code counts; unknown counts as present; when present, the relevant `security.md` checks are required before the gate can pass;
- rollback: act on the whole hop including lockfile, configuration, generated files, and reviewed snapshots; before merge restore the recorded baseline and remove the complete diff without touching unrelated work, capturing a dirty baseline first; after merge revert the whole change set with version control, not hand-edited reverse migration; after deployment restore server renderer, client assets, and caches as one unit to the prior accepted version; a partial rollback is a failed migration; never overwrite unrelated work; start the next hop only after release verification;
- ownership and loading: checklist owns mandatory action, pass condition, and escalation key; concern parts own diagnosis/explanation/resolution; coverage owns IDs, owners, and dispositions, not fix instructions; deprecations own replacement/timing; detail parts cannot introduce mandatory steps or change pass conditions; load `SKILL.md` plus the current hop `index.md`, then `checklist.md`; concern parts load one at a time only when triggered; closeout always loads `coverage.md`; an unmatched trigger goes to `coverage.md` or stops for triage; never load both hop sets or all parts by default;
- scope boundary: web/React DOM only, no framework upgrades, no React Native/Expo/non-DOM renderers, no teaching new APIs or rewriting to adopt them; new APIs are named only to recognize and defer; `react` owns current API usage and `nextjs-migration` owns future framework upgrades.

The route table uses literal paths for the two hop indexes and Markdown links only for those entries, each exactly once. The loading table uses literal paths, not Markdown links. Do not put hop-specific changes in `SKILL.md`. Keep it within the 8,000-character working target.

- [ ] **Step 2: Write the 19.1 → 19.2 set**

Create the seven files in `skills/react-migration/19.1-to-19.2/` using only the Task 1 inventory and sources:

- `index.md`: exact verified window and maintenance trigger, which hop this is, loading/trigger table with links to every part exactly once using bare relative paths, and symptom/warning/API/change-ID routing to one owner; no detailed migration rules; at most 2,000 characters.
- `checklist.md`: mandatory actions and pass conditions keyed by every `R19.2-NN` row, including security triage, effective dependency/runtime checks, package/tooling changes, targeted runtime checks, coverage closeout, rollback/acceptance, and stop conditions; mandatory steps are not hidden in another part; at most 4,000 characters.
- `tooling-and-types.md`: package resolution, lockfile/workspaces, type package compatibility chosen by published compatibility rather than matching patch numbers, compiler/lint/test/build tool constraints, and diagnostics for `R19.2` tooling rows; no optional compiler/lint adoption; at most 3,000 characters.
- `runtime-compatibility.md`: behavior rows owned by `R19.2` runtime rows, why they occur, affected surfaces, warning/triggers, and resolution guidance; at most 3,000 characters.
- `security.md`: security-owned rows and required checks when triage hits CSP, nonce, Trusted Types, HTML, SSR serialization, or server/client data boundaries, including configuration outside application code and unknown-is-present; at most 3,000 characters.
- `deprecations-and-removals.md`: deprecation/removal rows, replacements, and fix-now versus handoff timing; no tracking file creation; at most 3,000 characters.
- `coverage.md`: every `R19.2-NN` row with instruction owner and disposition, deferred features and explicit non-goals for the hop; no fix instructions; at most 3,000 characters.

Every file starts with a title, then `## Read this when`, a version line, and ends with `## Sources`. Use only source URLs and claims recorded in the research note. The checklist must not depend on a mandatory step hidden in another part.

- [ ] **Step 3: Write the 19.2 → 19.3 set**

Repeat the seven-file structure and limits in `skills/react-migration/19.2-to-19.3/` using every `R19.3-NN` row produced by Task 1. The design-listed areas — hydration and Strict Mode behavior, invalid `use` placement warnings, form reset and submit behavior, resize batching, and Trusted Types security behavior — are expected areas only and do not replace the verified inventory. Include all deferred features from the inventory. Do not copy 19.2-specific rules into this set. Every file has the same structure, source restriction, maintenance trigger, and character limits as Step 2.

- [ ] **Step 4: Validate the skill before registration**

Run:

```bash
pnpm exec tsx tools/validate-skills/index.ts skills/react-migration
wc -m skills/react-migration/SKILL.md skills/react-migration/19.1-to-19.2/*.md skills/react-migration/19.2-to-19.3/*.md
```

Expected: no structural errors. If the validator reports the skill as unexpected only under `--require-all`, that part is handled in the next step. Check the working-target counts before proceeding: `SKILL.md` <= 8,000 characters; each hop index <= 2,000; each checklist <= 4,000; each detail part <= 3,000.

- [ ] **Step 5: Register the ninth skill**

Update:

- `SKILL_MANIFEST` in `tools/validate-skills/skill-contract.ts` to include `react-migration`;
- the exact-skill fixture in `tools/validate-skills/tests/cli.test.ts`;
- the stale eight-skill comment in `tools/validate-skills/manifest.ts`;
- the four React package `skills` arrays in `frontend-skills-lock.json`;
- `skills/react/SKILL.md` with the narrow optional handoff for 19.1 and 19.2 projects, keeping the external upgrade guide as fallback;
- the ownership matrix and optional dependency edge without making either skill depend on the other.

Use the exact version-line rule in Interfaces. Add the `react-migration` row to `docs/authoring.md`'s version-gate table with only `React and React DOM 19.3.x` in the parsed Target baseline cell, and put hop lines only in prose after the table.

- [ ] **Step 6: Update current-facing documentation**

Update the files listed in Files so current-facing text, catalogs, integration recipes, ownership, authoring, tool guides, CI/PR checklists, sample output, and layout descriptions describe nine skills and root-level reference sets. Include the new shared module in `docs/tools/index.md`, the root-set drift behavior in `docs/tools/version-manifest.md`, the research row in `docs/index.md`, and the new tool/example behavior in `docs/tools/verify-examples.md` and `docs/tools/validate-docs.md`. Update counts that are hardcoded in examples or tool guides, or make them non-specific. Leave dated reports and completed plans as history.

- [ ] **Step 7: Recheck the windows and verify the atomic change**

First re-run `npm view` for each hop line and check the official release posts/changelog. If a new patch shipped since Task 1, update the research note, change inventory, coverage files, and both hop indexes, and rerun affected probes; or pin the verified target. Do not ship a stale window.

Run:

```bash
pnpm test
pnpm run typecheck
pnpm run validate:all
pnpm run verify:examples
pnpm run validate:manifest --text
wc -m skills/react-migration/SKILL.md skills/react-migration/19.1-to-19.2/*.md skills/react-migration/19.2-to-19.3/*.md
```

Expected: all commands exit 0; `validate:all` reports nine skills in direct and isolation runs; example verification reports no unlabeled/deprecated fences or failures; counts meet the working targets or the body explains any justified exception. Run the optional `--check-links` network source check only if the environment permits it; record any transient failure separately and do not make it a blocker.

- [ ] **Step 8: Commit**

Stage the skill, validator, manifest, ownership, and documentation files listed in Files. Commit:

```bash
git commit -m "feat(skills): add React migration hops"
```

Record the commands, nine-skill counts, patch-window recheck date, probe/verification date, working-target counts, and any network-check limitation in the body.

---

### Task 6: Final verification and plan closeout

**Files:**

- Modify: `.plan/REACT-MIGRATION-PLAN.md`
- Modify: `.plan/PLAN.md`

- [ ] **Step 1: Run the complete verification set**

Run from a clean tree:

```bash
pnpm test
pnpm run typecheck
pnpm run validate:all
pnpm run verify:examples
pnpm run validate:manifest --text
pnpm run lint:md
pnpm run format:check
```

Expected: every command exits 0. Inspect `git status --short` and confirm no generated files or temporary workspaces remain. If the npm registry is unavailable, record the exact failure and do not claim the verification passed.

- [ ] **Step 2: Review the skill against the design**

Read `docs/design/react-migration-skill-design.md` and confirm the delivered files cover every requirement, including:

- two-hop refusal, one-hop stopping, and no loading of both hop sets;
- verified patch windows, maintenance triggers, exact boundary probes, and source-verified-only markers where applicable;
- effective React resolution across workspaces and server/client roots, no overrides/forced resolutions, and framework published-support checks with the `nextjs-migration` boundary;
- tooling boundary, no compiler or optional lint adoption, and no unrelated diagnostics;
- non-green baselines, delta gate, verification floor, development Strict Mode, production, SSR/hydration, and atomic server/client/cache cutover;
- mandatory security-surface triage where unknown counts as present and configuration outside application code counts;
- ownership rules, coverage closeout with stable IDs and one owner per rule, deferred handoff without creating tracking files;
- complete rollback lifecycle and release-gate acceptance before the next hop;
- allowed loading combinations and context-efficiency working targets;
- no `references/` directory, flat references still valid, and both hop sets structurally valid.

If any design requirement is missing, fix it before continuing. Do not record a missing design requirement as a retained limitation. Retained limitations are only external environment/source gaps already recorded as blocked checks, and they must be explicit.

- [ ] **Step 3: Mark the plan complete**

Set every Progress row to `Done` and update `.plan/PLAN.md` by changing `**Active follow-on plan:**` to `**Completed follow-on plan:**` for the React Migration Skill link. If any task was re-scoped, record the final task result in this plan.

- [ ] **Step 4: Commit**

```bash
git add .plan/REACT-MIGRATION-PLAN.md .plan/PLAN.md
git commit -m "docs(plan): complete React migration skill"
```

Record the final command results and any environment limitation in the commit body.

## Post-completion re-scope (2027-01-01)

The shipped skill was extended beyond the initial two-step scope above to four independently shippable upgrade steps:
React 18.3.x → 19.0.x, 19.0.x → 19.1.x, 19.1.x → 19.2.x, and 19.2.x → 19.3.x. Each reference set now contains eight files;
the added `new-features.md` part records new APIs only to recognize and defer adoption, alongside the existing
checklist, concern parts, coverage inventory, and index. The original task records and validation evidence above remain
history. Current scope and evidence are recorded in `docs/design/react-migration-skill-design.md`,
`docs/research/react-migration.md`, and `skills/react-migration/SKILL.md`.

Follow-up review updates (2027-01-01): frontmatter descriptions across all nine skills are intentionally version-agnostic
trigger descriptions, with exact versions kept in `**Version:**` lines; this supersedes the Task 5 wording that named
specific upgrade lines in the `react-migration` description. Historical dated research snapshots
(`docs/research/conventions.md` and `docs/research/architecture.md`) keep their period-specific eight-skill counts as
history; current-facing docs carry nine skills. `tools/validate-skills/tests/react-migration-content.test.ts` enforces the
design working targets, and the reference validator ignores inline code spans when checking links.

## Hardening follow-up (2026-12-31)

A post-review hardening pass corrected all PR #8 review findings while keeping the supported scope at 18.3.x → 19.3.x:

- Added RSC advisory preflight (CVE-2025-55182, CVE-2025-55183, CVE-2025-55184, CVE-2025-67779, CVE-2026-23864), affected
  `react-server-dom-*` packages, fixed versions, and immediate-patch guidance to the skill, step security parts, research,
  and design.
- Corrected type-package guidance to match the React minor line, verify TypeScript support, and never pin type patches to
  runtime patches; removed nonexistent type-version checklist instructions.
- Corrected the 19.3 conditional `use()` warning to target bypassing `use()` after suspension, not conditional `use()`
  itself.
- Added `renderToNodeStream` and `React.unstable_act` removals, the 18.0–18.2 → 18.3.1 prerequisite handoff, and corrected
  the 19.3 “no source edit” wording.
- Added third-party peer-dependency compatibility checks, prohibited `--force`/`--legacy-peer-deps` workarounds, and
  documented the official React 19 and TypeScript codemods.
- Expanded verification to each used rendering mode, RSC Server Function round-trips, static prerender runtime checks,
  and CDN/edge/service-worker cache cutover.
- Added missing official changes: element-symbol rename, Suspense 300 ms throttle, microtask scheduling, `flushSync`,
  toggle batching, BigInt, DOM additions, RSC preload/log ordering, `preloadModule` nonces, `React.lazy` `.default`,
  data-block warning, stylesheet preload tracking, `useId` replay, and owner-stack limits.
- Fixed multi-backtick inline-code link parsing in the reference validator.

Source recheck (2026-12-31): `react`/`react-dom` latest `19.3.1`; line heads `18.3.1`, `19.0.9`, `19.1.10`, `19.2.9`,
`19.3.1`; latest types `@types/react` `19.3.4` and `@types/react-dom` `19.3.0`; per-line type heads unchanged; RSC
`react-server-dom-*` latest/backport tags unchanged; latest React release `v19.3.1`.

Validation: `pnpm test` 221/221 passed; `pnpm run typecheck` passed; `pnpm run validate:all` passed (9 skills, 121/121
references dated); `pnpm run verify:examples` passed (69 workspaces across 8 skills, 0 failures); `pnpm run
validate:manifest --text` passed (28 packages); `pnpm run lint:md` passed; `pnpm run format:check` passed.

Final whole-branch review fixes: checklist names `React.unstable_act` → `act`; coverage and checklist align the 19.3
post-suspension `use()` diagnosis and library handoff; advisory routing/ranges, peer stop conditions, static-prerender
runtime checks, service-worker/CDN cutover, the version-matrix type note, research `npm view`/probe commands, and their
regression assertions are complete.
