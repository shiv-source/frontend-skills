# Manifest JSON CLI and Freshness Issue Workflow Implementation Plan

**Status:** Tasks 1–8 implemented on `feat/version-manifest`; JSON-first `validate:manifest`, npm freshness, issue creation, shared modules, and tool docs are complete.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `validate:manifest` JSON-first, always check tracked packages against npm latest
per release line, and create one deduplicated GitHub issue per package/group and target version
from that same report.

**Architecture:** Promote npm freshness analysis, registry access, issue planning, and GitHub
client code into `tools/shared/`. `tools/version-manifest/` becomes the single CLI that emits a
versioned JSON report, optionally emits a human checklist, and optionally creates issues from
its own report. The weekly workflow runs `validate:manifest --create-issues`; the old
`check:releases` command becomes a thin alias.

**Tech Stack:** TypeScript ESM via tsx, Node.js ≥ 22.20, pnpm workspace, `semver`, `yaml`,
Node test runner, GitHub Actions, GitHub REST API.

**Spec:** Approved design in conversation on 2026-12-31 (JSON report shape, flags, one issue per
package/group and target version, no `--offline`); no separate spec file.

## Global Constraints

- `validate:manifest` outputs pretty-printed JSON by default; `--text` is the only human format.
- Freshness against npm is always checked; there is no `--offline` flag. Registry failure makes
  `checks.freshness.ok` false and exits 1; `--create-issues` creates nothing on any validation or
  freshness failure.
- Outdated packages do not fail by default (`outdatedCount` + `upToDate: false`); `--fail-on-outdated`
  makes them exit 1. Repository consistency failures and freshness failures always exit 1.
- Reference JSON shape:
  ```json
  {
    "schemaVersion": 1,
    "command": "validate:manifest",
    "manifest": "frontend-skills-lock.json",
    "valid": true,
    "upToDate": false,
    "packageCount": 28,
    "outdatedCount": 1,
    "checks": {
      "schema": { "ok": true, "errors": [] },
      "deps": { "ok": true, "errors": [] },
      "root": { "ok": true, "errors": [] },
      "drift": { "ok": true, "errors": [] },
      "freshness": { "ok": true, "errors": [] }
    },
    "packages": [],
    "errors": []
  }
  ```
- Each package entry has `name`, `line`, `verified`, `verifiedAt`, `latest`, `inLineLatest`,
  `status` (`current` | `outdated`), `updates` (`{ line, version, kind }[]`), `releaseUrl`,
  `sourceUrl`, `skills`, and optional `group`. `updates` contains the latest stable version for
  every `major.minor` line newer than `verified` (e.g. `19.3.2` in-line, `19.4.0` new-line,
  `20.0.0` new-line).
- Issues: one issue per package/group and target version; lockstep packages combine only for the
  same target version; hidden marker keyed by group/package + target version; dedupe against all
  open and closed issues; body uses a Markdown table with package/line/verified/target/kind/skills
  /release + source links and the existing checklist.
- Shared modules live in `tools/shared/`; tools never import another tool directory. Tests split
  by concern. One Conventional Commit per task with body; stage declared files explicitly; do not
  push/amend/rebase.
- Tool documentation lives under `docs/tools/<slug>.md`; this plan creates
  `docs/tools/version-manifest.md` and links it from the docs map.

## Review Focus

- Registry timeout, 5xx, or malformed JSON must produce JSON with `checks.freshness.ok = false`,
  exit 1, and no GitHub writes (Tasks 2, 4, 5).
- Publication should not be treated as behind itself (`react` verified `19.3.1` with only `19.3.1`,
  or only older stables, is `current` with empty `updates`) (Task 1).
- Packages behind on multiple lines (`19.3.2`, `19.4.0`, `20.0.0`) must all appear in `updates`
  and produce one issue per target version (Tasks 1, 3, 5).
- Existing closed issue markers must suppress re-creation for the same package/group + version,
  while a newer target version still plans a new issue (Tasks 3, 4, 5).
- Invalid manifest/setup errors with `--create-issues` must not fetch or write GitHub state and
  `--json` output must contain no human text on stdout (Tasks 4, 5).

---

### Task 1: Shared per-line freshness analyzer

**Files:**
- Create: `tools/shared/package-freshness.ts`
- Test: `tools/shared/tests/package-freshness.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type UpdateKind = 'in-line' | 'new-line'
  export interface FreshnessUpdate { line: string; version: string; kind: UpdateKind }
  export interface PackageFreshness {
    name: string; line: string; verified: string; verifiedAt: string
    releaseUrl: string; sourceUrl: string; skills: string[]; group?: string
    latest: string | null; inLineLatest: string | null
    status: 'current' | 'outdated'; updates: FreshnessUpdate[]
  }
  export function analyzePackageFreshness(pkg: LockPackage, versions: readonly string[]): PackageFreshness
  ```
- Filter to exact stable versions (`semver.valid(v) === v`, no prerelease), group by
  `major.minor` from `semver.parse`, take the max per line; emit updates sorted by version where
  the line max is greater than `verified`. `kind` is `in-line` when the version satisfies `pkg.line`
  else `new-line`. `inLineLatest` is `semver.maxSatisfying(stable, pkg.line)` or `null`; `latest`
  is the overall max stable or `null`; `status` is `outdated` iff `updates.length > 0`.

- [x] **Step 1: Write failing tests** covering: verified current version with older versions is
  `current`; `19.3.1` with `19.3.2` gives one `in-line` update; `19.3.1` with `19.3.2`, `19.4.0`,
  `20.0.0` gives three updates in order with kinds `in-line`, `new-line`, `new-line`; prereleases,
  build metadata, `v`-prefixed, malformed, and lower versions are ignored; `latest` and
  `inLineLatest` are computed correctly (including null for empty input).
- [x] **Step 2: Run** `pnpm exec tsx --test tools/shared/tests/package-freshness.test.ts` and
  confirm failure.
- [x] **Step 3: Implement** the shared analyzer. Leave the legacy `tools/check-releases/`
  implementation untouched until Task 7 retires it.
- [x] **Step 4: Run** the new test and `pnpm run typecheck`. Expected: pass.
- [x] **Step 5: Commit**

```bash
git add tools/shared/package-freshness.ts tools/shared/tests/package-freshness.test.ts
git commit -m "feat(shared): add per-line package freshness analysis" \
  -m "Compute latest stable versions per major.minor line and mark in-line and new-line updates for manifest freshness reporting." \
  -m "Validation: pnpm exec tsx --test tools/shared/tests/package-freshness.test.ts; pnpm run typecheck"
```

---

### Task 2: Shared npm registry client

**Files:**
- Create: `tools/shared/npm-registry.ts`
- Create: `tools/shared/tests/npm-registry.test.ts` (adapt cases from the legacy registry tests)

**Interfaces:**
- Produces in `tools/shared/npm-registry.ts`:
  `REQUEST_TIMEOUT_MS = 30_000`, `timeoutSignal(timeoutMs?: number): AbortSignal`,
  `fetchPackageVersions(name: string, fetchImpl?: typeof fetch, timeoutMs?: number): Promise<string[]>`.
  Preserve exact current behavior: URL-encode package names, non-2xx/invalid JSON/missing versions
  map throw, request signal aborts on timeout.

- [x] **Step 1: Write failing tests** (moved/adapted from existing registry tests) for version
  keys, scoped URL encoding, non-2xx, invalid JSON, missing versions map, and aborting timeout
  signal.
- [x] **Step 2: Run** the new test and confirm failure.
- [x] **Step 3: Move implementation** into `tools/shared/npm-registry.ts`; leave the legacy
  `tools/check-releases/` files untouched until Task 7 retires that tool.
- [x] **Step 4: Run** `pnpm exec tsx --test tools/shared/tests/npm-registry.test.ts`,
  `pnpm run typecheck`. Expected: pass.
- [x] **Step 5: Commit**

```bash
git add tools/shared/npm-registry.ts tools/shared/tests/npm-registry.test.ts
git commit -m "refactor(shared): promote npm registry fetching" \
  -m "Add shared registry access and request timeout helpers for the manifest CLI without changing the legacy release tool yet." \
  -m "Validation: pnpm exec tsx --test tools/shared/tests/npm-registry.test.ts; pnpm run typecheck"
```

---

### Task 3: Shared freshness issue planner with Markdown tables

**Files:**
- Create: `tools/shared/release-issues.ts`
- Test: `tools/shared/tests/release-issues.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface ExistingIssue { number: number; state: 'open' | 'closed'; body: string | null }
  export interface PlannedUpdate { package: PackageFreshness; update: FreshnessUpdate }
  export interface IssuePlan {
    marker: string; title: string; body: string; labels: string[]; updates: PlannedUpdate[]
  }
  export function issueMarker(key: string, version: string): string
  export function planFreshnessIssues(
    packages: readonly PackageFreshness[],
    existing: readonly ExistingIssue[],
  ): IssuePlan[]
  ```
- For every package and every item in `updates`, key is `group:<group>` when `group` exists else
  `pkg:<name>`; group plans by `key + '@' + update.version` (one issue per group/package and target
  version). Title `Version update: <group-or-package> <targetVersion>`. Marker
  `<!-- version-watch:<key>@<version> -->`. Dedupe by exact marker across all existing issues
  regardless of state. Sort plans by title. Body has a Markdown table with columns
  `Package | Tracked line | Verified | Verified at | Target line | Target | Kind | Skills | Links`,
  where Links contains `[release notes](releaseUrl) · [source](sourceUrl)`, plus the checklist
  (sync, update manifest/docs/skills, validate, verify) and marker. Escape `|`/newlines in cells.

- [x] **Step 1: Write failing tests** covering: one issue per package/target version for multiple
  updates (`19.3.2`, `20.0.0`); lockstep group packages at the same target version combine into
  one issue; same target version deduped by an open or closed marker; a different target version
  still plans; table header/row and links present; skills formatted as `skills/<name>`; sorted
  titles; labels include `version-watch`.
- [x] **Step 2: Run** the new test and confirm failure.
- [x] **Step 3: Implement** the shared planner; leave the legacy `tools/check-releases/` planner
  untouched until Task 7.
- [x] **Step 4: Run** `pnpm exec tsx --test tools/shared/tests/release-issues.test.ts`,
  `pnpm run typecheck`. Expected: pass.
- [x] **Step 5: Commit**

```bash
git add tools/shared/release-issues.ts tools/shared/tests/release-issues.test.ts
git commit -m "refactor(shared): plan issues per package and target version" \
  -m "Add a freshness-based issue planner that combines lockstep group members at the same target version, dedupes all past issues by marker, and formats affected packages as a Markdown table." \
  -m "Validation: pnpm exec tsx --test tools/shared/tests/release-issues.test.ts; pnpm run typecheck"
```

---

### Task 4: Shared GitHub issues client

**Files:**
- Create: `tools/shared/github-issues.ts`
- Create: `tools/shared/tests/github-issues.test.ts`, `tools/shared/tests/fixtures.ts`
  (adapt cases/fixtures from legacy GitHub tests; keep legacy check-releases fixtures in place)

**Interfaces:**
- Produces in `tools/shared/github-issues.ts` (moved behavior, accepting any plan with
  `title/body/labels` so both old and new planners work):
  - `listExistingIssues(repo, token, fetchImpl?, timeoutMs?): Promise<ExistingIssue[]>` — no label
    filter, all states, pagination origin must start with `https://api.github.com/`, loop
    detection, timeout signal, skip PR entries, accept `body: null`.
  - `ensureLabel(repo, token, fetchImpl?, timeoutMs?)`
  - `createIssue(repo, token, plan, fetchImpl?, timeoutMs?): Promise<number>`
  - shared error messages/headers unchanged. `ExistingIssue` type imported from
    `tools/shared/release-issues.ts`.

- [x] **Step 1: Write failing tests** (move/adapt existing github tests) for pagination, headers,
  timeout signal, PR/null-body filtering, external pagination URL rejection, loop rejection,
  label creation/idempotence, issue creation/error.
- [x] **Step 2: Run** the new test and confirm failure.
- [x] **Step 3: Move implementation** into `tools/shared/github-issues.ts`; leave the legacy
  `tools/check-releases/` files untouched until Task 7.
- [x] **Step 4: Run** `pnpm exec tsx --test tools/shared/tests/github-issues.test.ts`,
  `pnpm run typecheck`. Expected: pass.
- [x] **Step 5: Commit**

```bash
git add tools/shared/github-issues.ts tools/shared/tests/github-issues.test.ts \
  tools/shared/tests/fixtures.ts
git commit -m "refactor(shared): promote GitHub issue client" \
  -m "Add the hardened GitHub issue client in tools/shared so the manifest CLI can create issues from its JSON report without cross-tool imports." \
  -m "Validation: pnpm exec tsx --test tools/shared/tests/github-issues.test.ts; pnpm run typecheck"
```

---

### Task 5: JSON-first `validate:manifest` with npm freshness

**Files:**
- Modify: `tools/version-manifest/cli.ts` (possibly split report/formatting helpers into
  `report.ts` if needed), `tools/version-manifest/tests/cli.test.ts`,
  `tools/verify-examples/tests/ci-workflow.test.ts` only if command output expectations change.
- Modify: `docs/version-manifest.md`? Documentation task is Task 8; keep code/docs accurate only
  where tests require.

**Interfaces:**
- `ManifestCliOptions` extends `CliOptions` with `fetchImpl?: typeof fetch`, `timeoutMs?: number`,
  `runPnpm?: CommandRunner`, `env?: Record<string, string | undefined>` (only for flags added in
  Task 6; keep optional now).
- `runCli(argv, options): Promise<number>` becomes async (index entry uses top-level await or
  promise exit). Default output is `JSON.stringify(report, null, 2) + '\n'`.
- `ManifestReport` exactly as in Global Constraints; `checks.schema` = `validateLock(rawLock,
  schema, skillNames)`; `checks.deps` = `validateDepsWorkspace`; `checks.root` =
  `validateRootTooling` + `validateRootLockfile`; `checks.drift` = `validateDocDrift`;
  `checks.freshness` = registry/freshness errors. `valid` is all non-freshness checks ok; `errors`
  is flattened consistency errors; `packages` contains one `PackageFreshness` per manifest package
  in sorted name order; `outdatedCount` counts `status === 'outdated'`; `upToDate` true only when
  freshness ok and outdatedCount 0. Any non-freshness errors or freshness errors → exit 1; if
  only outdated and no errors → exit 0 unless `--fail-on-outdated`.
- Flags: `--text` prints human checklist/freshness summary; `--fail-on-outdated`; `--write`;
  `--help`; reject unknown flags; remove old behavior where default text was `Manifest valid`.
  No `--offline`; default output is JSON (no separate `--json` flag is required).
- On file read/parse/setup failure before checks, emit JSON report with `valid:false`, all checks
  `ok:false`/relevant error, `errors:[message]`, empty packages, exit 1 (and `--text` prints
  errors). `--help` remains text.

- [x] **Step 1: Write failing tests** in `tools/version-manifest/tests/cli.test.ts` using a fake
  fetch: test default stdout parses as JSON with exact top-level keys and `packages` entries
  (current and outdated, per-line updates, `inLineLatest`, `latest`, timestamps/URLs untouched);
  `--text` prints checklist and outdated summary; `--fail-on-outdated` exits 1; validation error
  exits 1 with JSON `valid:false`; freshness fetch failure exits 1 with
  `checks.freshness.ok:false`; `--help` still plain text; `--write` still calls the existing
  sync behavior via injected runner. Use fake versions derived from the manifest so tests never
  hit the network.
- [x] **Step 2: Run** `pnpm exec tsx --test tools/version-manifest/tests/*.test.ts` and confirm
  failure.
- [x] **Step 3: Implement** async CLI/report/format helpers, wire shared registry + freshness,
  update cli tests and any existing tests expecting the old `Manifest valid` output.
- [x] **Step 4: Run** `pnpm exec tsx --test tools/version-manifest/tests/*.test.ts`,
  `pnpm test`, `pnpm run typecheck`, `pnpm run validate:manifest` (real registry JSON output).
  Expected: pass and valid JSON.
- [x] **Step 5: Commit**

```bash
git add tools/version-manifest/cli.ts tools/version-manifest/tests/cli.test.ts \
  tools/verify-examples/tests/ci-workflow.test.ts
git commit -m "feat(manifest): make validate:manifest JSON-first with freshness" \
  -m "Return a stable JSON manifest report by default, check every tracked package against npm per release line, add --text/--fail-on-outdated, and preserve --write and --help." \
  -m "Validation: pnpm exec tsx --test tools/version-manifest/tests/*.test.ts; pnpm test; pnpm run typecheck; pnpm run validate:manifest"
```

---

### Task 6: Create issues from the JSON report and update weekly workflow

**Files:**
- Modify: `tools/version-manifest/cli.ts`, `tools/version-manifest/tests/cli.test.ts`
- Modify: `.github/workflows/release-watch.yaml`,
  `tools/check-releases/tests/workflow.test.ts` (move to
  `tools/version-manifest/tests/workflow.test.ts` if check-releases is retired in Task 7)
- Modify: `package.json` (`validate:manifest` default JSON; add `--create-issues` support via
  script args only)

**Interfaces:**
- Add `--create-issues`; with it, output JSON includes:
  `issues: { created: number[]; skipped: string[] }` (present only when requested; `skipped`
  contains markers of existing issues suppressed by dedupe). Requires `GITHUB_TOKEN` and
  `GITHUB_REPOSITORY`; missing env produces JSON error report (`valid:false`, `errors` contains
  the message, no network calls) and exit 1. Never create issues when consistency/freshness
  failed; with `--create-issues` and no outdated packages, `issues.created` is `[]`.
- On success, call `listExistingIssues`, `planFreshnessIssues(freshnessPackages, existing)`,
  `ensureLabel`, then create each plan; do all registry/analysis before any write. Use shared
  `github-issues.ts` and `release-issues.ts`; propagate timeouts/repo/token.
- `.github/workflows/release-watch.yaml` step command becomes
  `pnpm run validate:manifest -- --create-issues` with `GITHUB_TOKEN` env (and existing
  permissions); update workflow tests to assert the new command, pnpm setup/install ordering,
  pinned actions, and no `check:releases` or npm usage.

- [x] **Step 1: Write failing tests** for: `--create-issues` creates one issue per package/group
  and target version and prints created numbers/skipped markers; existing open/closed marker
  suppresses; group packages at same target version combine; missing token/repo exits 1 JSON with
  no network; validation/freshness failure exits 1 with `issues` absent/created empty and zero
  GitHub writes; workflow YAML test expects `pnpm run validate:manifest -- --create-issues`.
- [x] **Step 2: Run** targeted tests and confirm failure.
- [x] **Step 3: Implement** issue flag/env handling, issue planning/creation, JSON `issues`
  output; update workflow YAML and workflow test.
- [x] **Step 4: Run** targeted tests, `pnpm test`, `pnpm run typecheck`, `actionlint
  .github/workflows/*.yaml`. Expected: pass.
- [x] **Step 5: Commit**

```bash
git add tools/version-manifest/cli.ts tools/version-manifest/tests/cli.test.ts \
  tools/version-manifest/tests/workflow.test.ts tools/check-releases/tests/workflow.test.ts \
  .github/workflows/release-watch.yaml
git commit -m "feat(release-watch): create issues from manifest freshness report" \
  -m "Create one deduplicated issue per package/group and target version from validate:manifest --create-issues, and switch the Sunday workflow to the same JSON-first command." \
  -m "Validation: pnpm exec tsx --test tools/version-manifest/tests/*.test.ts; pnpm test; pnpm run typecheck; actionlint .github/workflows/*.yaml"
```

---

### Task 7: Retire the duplicate check-releases CLI and alias its script

**Files:**
- Delete: `tools/check-releases/` directory (remaining files/tests) once shared modules/tests
  and workflow tests are migrated.
- Modify: `package.json` (`check:releases` → `tsx tools/version-manifest/index.ts --text`, preserving
  passed args), `tools/architecture.test.ts` CLI list, `docs/scripts.md` module/test map and
  commands, `README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/version-manifest.md` if needed.
- Modify: `tools/version-manifest/tests/cli.test.ts` if alias/help docs assertions change.

**Interfaces:**
- `pnpm run check:releases` remains a thin legacy alias running the manifest CLI in `--text`
  mode (passing additional flags through), but `validate:manifest` is the documented primary
  command; `validate:manifest --create-issues` is what the workflow uses.
- No cross-tool imports remain; `tools/check-releases/` is removed; architecture tests list only
  current CLIs.

- [x] **Step 1: Update package/docs/tests** for alias and current commands; remove stale
  `check:releases` CLI references and update `docs/scripts.md` module/test map (include shared
  freshness/registry/release-issues/github-issues modules and tests).
- [x] **Step 2: Delete remaining check-releases files** after verifying no imports remain
  (`grep -rn "check-releases" tools package.json .github docs`).
- [x] **Step 3: Run** `pnpm test`, `pnpm run typecheck`, `pnpm run validate:all`,
  `pnpm run verify:examples` (installed workspace), `pnpm run check:releases`, `actionlint
  .github/workflows/*.yaml`. Expected: pass.
- [x] **Step 4: Commit**

```bash
git add package.json tools/architecture.test.ts tools/version-manifest/tests \
  tools/check-releases docs/scripts.md README.md AGENTS.md CLAUDE.md docs/version-manifest.md
git commit -m "refactor(manifest): retire duplicate check-releases CLI" \
  -m "Keep check:releases as a thin alias to validate:manifest --text, remove the duplicate release tool, and align docs, tests, and architecture checks with the JSON-first manifest CLI and issue workflow." \
  -m "Validation: pnpm test; pnpm run typecheck; pnpm run validate:all; pnpm run verify:examples; pnpm run check:releases; actionlint .github/workflows/*.yaml"
```

---

### Task 8: Document the JSON report, freshness, and issue workflow

**Files:**
- Create: `docs/tools/version-manifest.md` (dedicated tool documentation for the
  `version-manifest` CLI; `docs/tools/<slug>.md` convention for tool guides)
- Modify: `docs/version-manifest.md`, `docs/index.md`, `docs/scripts.md`, `README.md`,
  `AGENTS.md`, `CLAUDE.md`, `.plan/MANIFEST-JSON-CLI-PLAN.md` (mark status/checkboxes if desired).

**Interfaces:**
- Consumes: final JSON report shape, flags, failure/exit behavior, issue granularity, and
  weekly workflow from Tasks 1–7.

- [x] **Step 1: Create `docs/tools/version-manifest.md`** as the canonical CLI guide: usage,
  default JSON example and field/check table, `packages[].updates` semantics, exit-code rules,
  `--text`, `--fail-on-outdated`, `--create-issues`, `--write`, `--help`, freshness failure
  behavior, shared modules, and links to `docs/version-manifest.md` / `tools/version-manifest/`.
  Link it from `docs/index.md` and `docs/scripts.md`; keep `docs/version-manifest.md` focused on
  manifest format/workflow and point it to the tool guide.
- [x] **Step 2: Update `docs/version-manifest.md`** with the default JSON report example/field
  table, `--text`, `--fail-on-outdated`, `--create-issues`, `--write`, `--help`, exit-code rules,
  per-line `updates`, registry failure behavior, and one issue per package/group and target
  version. Remove `--offline`/old human-default descriptions; keep generated deps/pnpm workflow
  accurate.
- [x] **Step 3: Update README/AGENTS/CLAUDE/docs/scripts** command lists and workflow summary
  (`validate:manifest` primary, `check:releases` alias, `validate:manifest --create-issues` in
  release-watch).
- [x] **Step 4: Run full verification** `pnpm test`, `pnpm run typecheck`, `pnpm run
  validate:all`, `pnpm run verify:examples`, `pnpm run check:releases`, `actionlint
  .github/workflows/*.yaml`. Expected: pass.
- [x] **Step 5: Commit**

```bash
git add docs/tools/version-manifest.md docs/version-manifest.md docs/index.md docs/scripts.md \
  README.md AGENTS.md CLAUDE.md .plan/MANIFEST-JSON-CLI-PLAN.md
git commit -m "docs: document JSON-first manifest validation and release issues" \
  -m "Add docs/tools/version-manifest.md for the CLI contract, document the default JSON report, freshness tracking per release line, CLI flags and exit behavior, and the validate:manifest --create-issues workflow, and link the tool guide from the docs map." \
  -m "Validation: pnpm test; pnpm run typecheck; pnpm run validate:all; pnpm run verify:examples; pnpm run check:releases; actionlint .github/workflows/*.yaml"
```
