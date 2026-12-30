# Frontend Skills Version Manifest Implementation Plan

**Status:** Awaiting approval — do not start.

**Goal:** Make `frontend-skills-lock.json` the single source of truth for the package versions
skills are written and verified against, keep the root `package.json` limited to repository
tooling, and add a weekly release-watch script that opens one issue per new package version.

**Architecture:** A root manifest validated by a JSON Schema in `schemas/` drives a generated
example-dependency workspace (`tools/verify-examples/deps/`) used by `verify:examples`. A
separate `tools/check-releases/` CLI checks npm for newer in-line and new-line stable versions
and creates deduplicated GitHub issues from the weekly workflow.

**Tech Stack:** TypeScript (ESM via tsx), Node.js ≥ 22.20, `ajv`, `semver`, Node test runner,
npm, GitHub Actions, GitHub REST API.

**Spec:** Approved design in conversation on 2026-12-30; design summary below.

## Design summary

- Root `frontend-skills-lock.json` has `schemaVersion: 1` and a `packages` array. Each entry:
  `name`, `line` (`X.Y.x`, the compatibility line), `verified` (exact stable version),
  `skills` (dependent skill directory names), and optional `group` for packages released in
  lockstep (the Tailwind packages).
- `schemas/frontend-skills-lock.schema.json` is JSON Schema draft 2020-12. `verified` must
  satisfy `line`; package names are unique; skill names must exist under `skills/`.
- The manifest is authoritative. Validation fails when the generated example dependency
  workspace, shared root tooling versions (`typescript`, `@types/node`), the version matrix,
  the authoring baseline table, or a skill's `**Version:**` line disagrees with it.
- `tools/verify-examples/deps/package.json` and its `package-lock.json` are generated from the
  manifest. `verify:examples` runs against that `node_modules`, not the root `node_modules`.
- `tools/check-releases/` reads the full npm version list for each tracked package, ignores
  prereleases, and reports the newest stable in `line` and the newest stable overall. A
  version newer than `verified` is either an `in-line` update or a `new-line` update.
- Issues are grouped by `group` when present, otherwise per package. Each issue carries a
  hidden marker for `(group-or-package, target version)`; dedupe checks all issues, open and
  closed, so a closed issue is never reopened and the same version is never filed twice.
- `.github/workflows/release-watch.yml` runs Sundays at 03:00 UTC (`cron: '0 3 * * 0'`) and on
  `workflow_dispatch`, with `contents: read` and `issues: write`.
- Non-goals: automatic version bumps, skill edits, issue assignment or auto-closing.

## Global Constraints

- Root `package.json` keeps only repository tooling: `prettier`, `typescript`, `tsx`,
  `markdownlint-cli2`, `yaml`, `ajv`, `semver`, `@types/semver`, `@types/node`.
- Every task is one Conventional Commit with a body; stage declared files explicitly; never
  amend, rebase, force-push, or push; check `git status --short` before and after committing.
- Do not reformat `docs/research/`, `.plan/`, `.agents/`, or `.claude/`.
- Authored Markdown uses Prettier `printWidth` 120 and passes `markdownlint-cli2`.
- GitHub Actions steps use the same SHA-pinned `actions/checkout` and `actions/setup-node`
  versions as `.github/workflows/ci.yaml`; `persist-credentials: false`.
- Release checks use only stable semver versions (no prereleases) and the `version-watch`
  issue label. Registry values are untrusted: validate as semver and escape before issue text.
- New tool directories under `tools/` follow the architecture rules: CLI in `index.ts`,
  importable logic in sibling modules, tests in `tools/<tool>/tests/*.test.ts`, shared helpers
  only from `tools/shared/`.
- Split tests by concern: each `*.test.ts` file covers one behavior area (for example schema
  validation vs manifest loading vs lockfile drift), not every test for a tool in one file.
  Keep test files focused; share fixtures through a small test helper local to the tool.

## Review Focus

- Registry timeout, 5xx, or malformed JSON during a run must fail the run without creating
  partial duplicate issues (Task 8 tests a failed registry fetch creates no issues).
- GitHub issue pagination across open and closed issues must complete before any create call
  (Task 7 tests a closed issue on page 2 suppresses a duplicate).
- Backport patches on a maintained line must still be detected after a newer major exists
  (Task 6 tests `19.3.2` detection while `20.0.0` is also published).
- Prereleases, build metadata, and malformed versions in registry responses must be ignored
  without throwing (Task 6 tests mixed and invalid version lists).
- Hand-edited generated dependency files or root tooling drift must fail validation
  (Tasks 2 and 4 test edited and stale fixtures).

---

### Task 1: Manifest schema, data, and validator

**Files:**
- Create: `schemas/frontend-skills-lock.schema.json`
- Create: `frontend-skills-lock.json`
- Create: `tools/shared/version-manifest.ts`
- Create: `tools/version-manifest/validate.ts`
- Create: `tools/version-manifest/index.ts`
- Create: `tools/version-manifest/cli.ts`
- Test: `tools/version-manifest/tests/schema.test.ts`,
  `tools/version-manifest/tests/references.test.ts`,
  `tools/version-manifest/tests/load.test.ts`
- Modify: `package.json` (add `ajv`, `semver`, `@types/semver`; add `validate:manifest`)

**Interfaces:**
- Produces in `tools/shared/version-manifest.ts` (shared so every tool may import it without
  crossing tool boundaries): `LockPackage { name: string; line: string; verified: string;
  skills: string[]; group?: string }`, `FrontendSkillsLock { schemaVersion: 1; packages:
  LockPackage[] }`, `loadLock(root: string): FrontendSkillsLock`.
- Produces `validateLock(data: unknown, schema: unknown, skillNames: readonly string[]):
  string[]` in `validate.ts` (empty array means valid). `loadLock` reads the root JSON and
  returns the typed manifest for all tools.
- `tools/version-manifest/cli.ts` produces `runCli(args: string[], options: CliOptions):
  number`; `index.ts` wires it with `isEntryPoint`.

- [ ] **Step 1: Write failing tests** split by concern: `schema.test.ts` (valid manifest passes;
  `verified: "19.3.1"` with `line: "19.4.x"` fails naming package and line; missing
  `schemaVersion` fails), `references.test.ts` (duplicate package names fail; unknown skill
  names fail), and `load.test.ts` (`loadLock` parses the repository manifest).
- [ ] **Step 2: Run** `npx tsx --test tools/version-manifest/tests/*.test.ts` and confirm
  failure (module missing).
- [ ] **Step 3: Add the schema** at `schemas/frontend-skills-lock.schema.json`: draft 2020-12,
  `additionalProperties: false` at both levels, `line` pattern `^\d+\.\d+\.x$`, `verified`
  pattern `^\d+\.\d+\.\d+$`, non-empty `skills` array of unique strings, optional non-empty
  `group`. Add `semver` (`satisfies(verified, line, { includePrerelease: false })`) and `ajv`
  validator for schema errors.
- [ ] **Step 4: Create `frontend-skills-lock.json`** from the current verified versions in
  `docs/research/version-matrix.md` and `docs/authoring.md` for every package the skills
  version-gate or the example harness installs: React and DOM, React types, `@types/node`,
  Next.js, RTK, React Redux, all Tailwind packages, PostCSS, TypeScript,
  `babel-plugin-react-compiler`, Vitest, Testing Library packages, Playwright and
  `@next/playwright`, axe packages, and `web-vitals`. Use the `line` from the version matrix
  (`19.3.x` etc.), the exact matrix version for `verified`, and `group: "tailwind"` for the
  Tailwind packages that share a version. Set `skills` from the version-gate table.
- [ ] **Step 5: Implement CLI** accepting `--help` and rejecting unknown flags with
  `Unknown flag: <flag>` on stderr and exit 1 (matching the other tool CLIs). Default run
  validates `frontend-skills-lock.json` and exits 1 listing schema errors; exit 0 prints
  `Manifest valid: N packages`.
- [ ] **Step 6: Run** `npx tsx --test tools/version-manifest/tests/validate.test.ts`,
  `npm run typecheck`, and `npx tsx tools/version-manifest/index.ts`. Expected: tests pass,
  typecheck clean, manifest valid.
- [ ] **Step 7: Commit**

```bash
git add schemas/frontend-skills-lock.schema.json frontend-skills-lock.json \
  tools/shared/version-manifest.ts tools/version-manifest package.json package-lock.json
git commit -m "feat(manifest): add frontend skills lock manifest and schema" \
  -m "Introduce frontend-skills-lock.json as the version authority for packages the skills target or verify against, with a JSON Schema under schemas/ and a validator that checks shape, semver-line consistency, unique names, and skill references." \
  -m "Validation: npx tsx --test tools/version-manifest/tests/validate.test.ts; npm run typecheck; npx tsx tools/version-manifest/index.ts"
```

---

### Task 2: Generated example dependency workspace

**Files:**
- Create: `tools/version-manifest/deps.ts`
- Create: `tools/verify-examples/deps/package.json` (generated)
- Create: `tools/verify-examples/deps/package-lock.json` (generated)
- Modify: `tools/version-manifest/cli.ts`, `tools/version-manifest/index.ts`
- Test: `tools/version-manifest/tests/deps-package.test.ts`,
  `tools/version-manifest/tests/deps-lockfile.test.ts`
- Modify: `package.json` (`sync:example-deps` script, fold manifest check into `validate`)

**Interfaces:**
- Consumes: `FrontendSkillsLock`, `LockPackage`, `loadLock` from Task 1.
- Produces: `expectedDepsPackageJson(lock: FrontendSkillsLock): { name: string; private: true;
  dependencies: Record<string, string> }` with exact `verified` versions, names sorted.
- Produces `validateDepsWorkspace(root: string, lock: FrontendSkillsLock): string[]` checking:
  generated `package.json` equals expected; lockfile root dependencies and each top-level
  `node_modules/<name>` version equal the manifest; no extra top-level dependencies.
- CLI flag `--write` regenerates `package.json` and runs `npm install --package-lock-only
  --ignore-scripts` in `tools/verify-examples/deps/`.

- [ ] **Step 1: Write failing tests** split by concern: `deps-package.test.ts` (expected
  package JSON uses exact versions sorted by name; a missing package in generated
  `package.json` reports a drift error) and `deps-lockfile.test.ts` (a stale lockfile version
  reports an error; an extra top-level lockfile dependency reports an error).
- [ ] **Step 2: Run** `npx tsx --test tools/version-manifest/tests/*.test.ts` and confirm
  failure.
- [ ] **Step 3: Implement** `deps.ts` and wire `validateDepsWorkspace` into the default CLI
  run. Implement `--write`: write `package.json`, spawn npm to refresh the lockfile, then
  validate. Report spawn failures on stderr and exit 1.
- [ ] **Step 4: Generate the workspace** with `npx tsx tools/version-manifest/index.ts --write`.
  Write the generated `package.json` with 2-space indentation and a trailing newline (so
  Prettier passes) and confirm the lockfile resolves all manifest packages at exact versions
  with no root `devDependencies` block.
- [ ] **Step 5: Add scripts** `"sync:example-deps": "tsx tools/version-manifest/index.ts
  --write"` and include `npm run validate:manifest` in `validate`/`validate:all`.
- [ ] **Step 6: Run** `npx tsx --test tools/version-manifest/tests/*.test.ts`, `npm run
  validate:manifest`, `npm run typecheck`. Expected: pass.
- [ ] **Step 7: Commit**

```bash
git add tools/version-manifest/deps.ts tools/version-manifest/cli.ts \
  tools/version-manifest/index.ts tools/version-manifest/tests/deps-package.test.ts \
  tools/version-manifest/tests/deps-lockfile.test.ts \
  tools/verify-examples/deps/package.json tools/verify-examples/deps/package-lock.json \
  package.json package-lock.json
git commit -m "feat(verify-examples): generate pinned deps workspace from manifest" \
  -m "Derive tools/verify-examples/deps/package.json and its lockfile from frontend-skills-lock.json, add a --write sync command, and fail manifest validation when committed generated files drift from the manifest. This gives example verification exact versions without keeping them in the root package.json." \
  -m "Validation: npx tsx --test tools/version-manifest/tests/*.test.ts; npm run validate:manifest; npm run typecheck"
```

---

### Task 3: Run example verification from the manifest dependency workspace

**Files:**
- Modify: `tools/verify-examples/context.ts`, `tools/verify-examples/fixtures.ts`,
  `tools/verify-examples/workspace.ts`, `tools/verify-examples/typecheck.ts`,
  `tools/verify-examples/vitest.ts`, `tools/verify-examples/tests/verify-examples.test.ts`,
  `tools/verify-examples/tests/tier3.test.ts`
- Modify: `.github/workflows/ci.yaml` (install generated deps workspace before verification)
- Modify: `tsconfig.json`, `tools/architecture.test.ts` (exclude the generated deps
  `node_modules` from typecheck and architecture scans); `.markdownlint-cli2.jsonc`,
  `.prettierignore` (ignore generated deps `node_modules` and `.superpowers` scratch)

**Interfaces:**
- Consumes: generated `tools/verify-examples/deps/node_modules` from Task 2.
- Produces: a single exported helper `exampleNodeModules(root: string): string` returning
  `<root>/tools/verify-examples/deps/node_modules`, used for all workspace symlinks and binary
  paths (`tsc`, `next`, `vitest`).

- [ ] **Step 1: Update the harness** to resolve `node_modules`, binaries, and dependency
  metadata only through the generated workspace: add `exampleNodeModules(root)` in
  `context.ts`; use it in `context.ts`, `fixtures.ts` (`runTailwindFixture`,
  `runNextFixture`), and `workspace.ts`. `hasNextDependency` and `readTypeScriptVersion`
  must read `<root>/tools/verify-examples/deps/package.json` (not root `package.json`), since
  root will no longer list Next.js. Missing installations report `run npm ci --prefix
  tools/verify-examples/deps first`.
- [ ] **Step 2: Update tests** that create fixture workspaces (`verify-examples.test.ts`,
  `tier3.test.ts`): create a symlink at `<fixture>/tools/verify-examples/deps/node_modules`
  pointing to the repository's generated deps `node_modules`, write the fixture's
  `tools/verify-examples/deps/package.json` where the harness reads dependency metadata, and
  assert the harness does not resolve root `node_modules`. `tier3.test.ts` currently imports
  `react` and `react-dom/server` directly; load them with `createRequire` rooted at the
  repository's generated deps `node_modules` (structural types, no root import) or run the SSR
  snippet as a subprocess in a workspace with the deps symlink.
- [ ] **Step 3: Run** `npm run verify:examples` before installing the deps workspace to confirm
  the new missing-install message, then run `npm ci --prefix tools/verify-examples/deps` and
  confirm `npm run verify:examples` passes.
- [ ] **Step 4: Exclude generated deps** from repository scans: skip `node_modules`
  directories in `walkTypeScriptFiles` (`tools/architecture.test.ts`), add
  `"exclude": ["node_modules", "tools/**/node_modules"]` to `tsconfig.json`, and ignore
  `tools/verify-examples/deps/node_modules/**` in `.markdownlint-cli2.jsonc` and
  `.prettierignore` (plus `.superpowers/**` scratch in both).
- [ ] **Step 5: Update CI** in both `validate` and `validate-min-node` jobs: after root
  `npm ci`, run `npm ci --prefix tools/verify-examples/deps` before `npm run verify:examples`.
- [ ] **Step 6: Run** `npm test`, `npm run validate:all`, `npm run verify:examples`. Expected:
  all pass.
- [ ] **Step 7: Commit**

```bash
git add tools/verify-examples/context.ts tools/verify-examples/fixtures.ts \
  tools/verify-examples/workspace.ts tools/verify-examples/typecheck.ts \
  tools/verify-examples/vitest.ts tools/verify-examples/tests/verify-examples.test.ts \
  tools/verify-examples/tests/tier3.test.ts .github/workflows/ci.yaml tsconfig.json \
  tools/architecture.test.ts .plan/VERSION-MANIFEST-PLAN.md
git commit -m "refactor(verify-examples): use manifest deps workspace for examples" \
  -m "Resolve example workspaces, tool binaries, and dependency metadata from tools/verify-examples/deps instead of root node_modules, including Next.js fixture gating and the Tier 3 React SSR tests, and install that workspace in CI." \
  -m "Validation: npm test; npm run validate:all; npm run verify:examples"
```

---

### Task 4: Trim root package.json to repository tooling

**Files:**
- Modify: `package.json`, `package-lock.json`
- Modify: `tools/version-manifest/validate.ts`, `tools/version-manifest/cli.ts`
- Test: `tools/version-manifest/tests/root-drift.test.ts`
- Modify: `tools/architecture.test.ts` (new CLI entries in the unknown-flag check)

**Interfaces:**
- Consumes: `loadLock`, `FrontendSkillsLock` from Task 1.
- Produces: `validateRootTooling(rootPackage: unknown, lock: FrontendSkillsLock):
  string[]` in `validate.ts`: every manifest package that also appears in root
  `devDependencies` must equal its `verified` version, and the root devDependencies set must
  be a subset of the allowed tooling list plus those shared packages.

- [ ] **Step 1: Write failing tests** in `root-drift.test.ts`: root `typescript` at `7.1.1`
  while manifest says `7.1.2` fails naming both; a removed example package (`react`, `next`,
  `tailwindcss`, etc.) passing as root devDependency fails; allowed tooling passes.
- [ ] **Step 2: Run** the test and confirm failure.
- [ ] **Step 3: Remove** all manifest-owned packages from root `devDependencies` and run
  `npm install --package-lock-only --ignore-scripts` to refresh the root lockfile. Keep only
  `ajv`, `semver`, `@types/semver`, `typescript`, `tsx`, `prettier`, `markdownlint-cli2`,
  `yaml`, and `@types/node`. If any package you were about to remove is imported by `tools/`
  or loaded by a root script, keep it in the allowed tooling list with a justification in the
  commit body instead.
- [ ] **Step 4: Implement** `validateRootTooling` and call it from the default CLI run. Add
  the new CLIs to the unknown-flag test in `architecture.test.ts`.
- [ ] **Step 5: Verify from a clean install.** Run `npm ci` in the root (this replaces
  `node_modules`, so stale packages cannot mask missing root deps), then `npm ci --prefix
  tools/verify-examples/deps`, then `npm test`, `npm run validate:all`, and `npm run
  verify:examples`. Expected: pass with root deps trimmed.
- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json tools/version-manifest/validate.ts \
  tools/version-manifest/cli.ts tools/version-manifest/tests/root-drift.test.ts \
  tools/architecture.test.ts
git commit -m "chore(deps): limit root package.json to repository tooling" \
  -m "Remove skill-tracking packages from root devDependencies now that examples install from the generated manifest workspace, and add validation that root tooling versions shared with the manifest cannot drift." \
  -m "Validation: npm test; npm run validate:all; npm run verify:examples"
```

---

### Task 5: Drift checks for docs and skills, wired into validation

**Files:**
- Create: `tools/version-manifest/drift.ts`
- Test: `tools/version-manifest/tests/drift-version-matrix.test.ts`,
  `tools/version-manifest/tests/drift-authoring.test.ts`,
  `tools/version-manifest/tests/drift-skill-version.test.ts`
- Modify: `tools/version-manifest/cli.ts`, `tools/version-manifest/index.ts`,
  `frontend-skills-lock.json` if a skill mentions a tracked package missing from its `skills`
- Modify: `docs/authoring.md`, `docs/research/version-matrix.md` only if a check reveals a
  genuine mismatch (record old/new value in the commit body)

**Interfaces:**
- Produces `validateDocDrift(root: string, lock: FrontendSkillsLock): string[]` using pure
  parsers `parseVersionMatrix(text: string): Map<string, { current: string }>` and
  `parseAuthoringVersionGates(text: string): Map<string, string[]>`.
- Checks, matching how the docs actually format versions:
  - `docs/research/version-matrix.md`: every manifest package whose backticked name appears in
    the first column of the "Runtime and framework baseline" or "Testing and quality tooling
    observed" tables has its exact current stable cell equal to `verified`. Standards rows and
    Node.js are ignored.
  - `docs/authoring.md` version-gates table: for rows whose baseline cell contains one or
    more `X.Y.x` tokens, every token must be a manifest `line` for some package listed under
    that skill (so a stale row such as `React 19.2.x` fails). The reverse is not required,
    because rows list primary baselines only; rows without `X.Y.x` (standards, performance,
    debugging) are skipped.
  - Skill `**Version:**` lines (read from the marker through the next blank line, since
    Prettier wraps prose): every stable semver token on the line must be the `verified`
    version of at least one manifest package whose `skills` includes that skill. A stale or
    unknown exact version fails; standards-only lines with no package semver pass.

- [ ] **Step 1: Write failing tests** in `drift.test.ts` with inline Markdown fixtures: a
  version-matrix row with a different exact version fails; an authoring row with `19.4.x` for
  a manifest `19.3.x` package fails; a skill `**Version:**` line with `19.3.0` for manifest
  `19.3.1` fails; a wrapped `**Version:**` continuation line is read; matching fixtures pass;
  standards rows (`WCAG 2.2 AA`, `WAI-ARIA 1.2`) and the debugging/performance authoring rows
  are skipped without error.
- [ ] **Step 2: Run** the tests and confirm failure.
- [ ] **Step 3: Implement** table parsers that split cells by `|` and trim markdown/backticks,
  not line-position checks, so Prettier column padding is tolerated. Errors name file,
  package, expected, and found. Call `validateDocDrift` from the default CLI run.
- [ ] **Step 4: Run** `npm run validate:manifest` against the real repo and resolve any real
  drift in the docs/skills (not by weakening the check). Run `npm test`,
  `npm run validate:all`.
- [ ] **Step 5: Commit** — stage only the specific doc/skill files that actually changed in
  Step 4, not whole directories.

```bash
git add tools/version-manifest/drift.ts \
  tools/version-manifest/tests/drift-version-matrix.test.ts \
  tools/version-manifest/tests/drift-authoring.test.ts \
  tools/version-manifest/tests/drift-skill-version.test.ts \
  tools/version-manifest/cli.ts tools/version-manifest/index.ts \
  frontend-skills-lock.json
git add docs/authoring.md docs/research/version-matrix.md skills/<changed-skill>/SKILL.md
git commit -m "feat(manifest): validate version drift in docs and skills" \
  -m "Fail manifest validation when the version matrix, authoring baseline table, or listed skills disagree with frontend-skills-lock.json so the manifest remains the single version authority." \
  -m "Validation: npx tsx --test tools/version-manifest/tests/*.test.ts; npm run validate:manifest; npm run validate:all"
```

(If Step 4 finds the docs and skills are already consistent, omit the second `git add` line
and the `docs/authoring.md`/`docs/research/version-matrix.md`/`skills/...` paths.)

---

### Task 6: Release analysis for in-line and new-line updates

**Files:**
- Create: `tools/check-releases/analyze.ts`
- Test: `tools/check-releases/tests/analyze.test.ts`

**Interfaces:**
- Consumes: `LockPackage` type from `tools/shared/version-manifest.ts` (Task 1; shared
  module, allowed across tool boundaries).
- Produces:
  `type UpdateKind = 'in-line' | 'new-line'`,
  `interface PackageUpdate { name: string; line: string; verified: string; targetVersion:
  string; kind: UpdateKind; skills: string[]; group?: string }`,
  `analyzePackage(pkg: LockPackage, versions: readonly string[]): PackageUpdate[]`.

- [ ] **Step 1: Write failing tests** in `analyze.test.ts`: `19.3.1` with versions
  `["19.3.0","19.3.1","19.3.2"]` returns one `in-line` update to `19.3.2`; `19.3.1` with
  `["19.3.2","20.0.0"]` returns both `19.3.2` (`in-line`) and `20.0.0` (`new-line`); no newer
  version returns `[]`; prereleases (`20.0.0-rc.1`), build metadata, `v`-prefixed and
  malformed versions are ignored; a lower stable version is ignored; `19.3.1` matching its
  line is not an update.
- [ ] **Step 2: Run** `npx tsx --test tools/check-releases/tests/analyze.test.ts` and confirm
  failure.
- [ ] **Step 3: Implement** using `semver.valid`, `semver.prerelease`, `semver.satisfies`,
  `semver.gt`, and `semver.rsort` (or `maxSatisfying`). Newest in-line = maximum stable
  satisfying `line`; newest overall = maximum stable across all versions. Emit `new-line`
  only when the newest overall is newer than `verified` and does not satisfy `line`.
- [ ] **Step 4: Run** the test and `npm run typecheck`. Expected: pass.
- [ ] **Step 5: Commit**

```bash
git add tools/check-releases/analyze.ts tools/check-releases/tests/analyze.test.ts
git commit -m "feat(release-check): analyze in-line and new-line package releases" \
  -m "Compute newest stable releases both inside a skill's tracked compatibility line and beyond it from full npm version lists, so backport patches are detected even after a newer major ships and prereleases are ignored." \
  -m "Validation: npx tsx --test tools/check-releases/tests/analyze.test.ts; npm run typecheck"
```

---

### Task 7: Deduplicated issue planning

**Files:**
- Create: `tools/check-releases/issues.ts`
- Test: `tools/check-releases/tests/issues.test.ts`

**Interfaces:**
- Consumes: `PackageUpdate`, `UpdateKind` from Task 6.
- Produces:
  `interface ExistingIssue { number: number; state: 'open' | 'closed'; body: string | null }`,
  `interface IssuePlan { marker: string; title: string; body: string; labels: string[];
  updates: PackageUpdate[] }`,
  `issueMarker(key: string, version: string): string`
  (`<!-- version-watch:<key>@<version> -->`),
  `planIssues(updates: readonly PackageUpdate[], existing: readonly ExistingIssue[]):
  IssuePlan[]`.

- [ ] **Step 1: Write failing tests** in `issues.test.ts`: an ungrouped package to `19.3.2`
  produces one issue with marker `<!-- version-watch:pkg:react@19.3.2 -->`; a package with
  `group: "tailwind"` at the same target version across three packages produces one issue
  whose update list has all three and marker `group:tailwind@<version>`; an existing open
  issue with the same marker suppresses it; an existing closed issue with the same marker also
  suppresses it; a different version still produces a plan; issue title names the package or
  group and target version; body includes line, verified, kind, affected skills, checklist,
  and the marker.
- [ ] **Step 2: Run** the test and confirm failure.
- [ ] **Step 3: Implement** grouping by `group ?? package name`, dedupe by exact marker across
  all existing issues regardless of state, and sort output by title for deterministic tests.
  Escape no markdown from untrusted data except manifest values, which are validated by
  schema/semver.
- [ ] **Step 4: Run** the test and `npm run typecheck`. Expected: pass.
- [ ] **Step 5: Commit**

```bash
git add tools/check-releases/issues.ts tools/check-releases/tests/issues.test.ts
git commit -m "feat(release-check): plan deduplicated tracked-version issues" \
  -m "Build one GitHub issue per release group and target version with a hidden marker, suppressing versions that already have an open or closed issue and combining lockstep packages into one issue." \
  -m "Validation: npx tsx --test tools/check-releases/tests/issues.test.ts; npm run typecheck"
```

---

### Task 8: `check:releases` CLI and GitHub integration

**Files:**
- Create: `tools/check-releases/registry.ts`
- Create: `tools/check-releases/github.ts`
- Create: `tools/check-releases/cli.ts`
- Create: `tools/check-releases/index.ts`
- Test: `tools/check-releases/tests/registry.test.ts`,
  `tools/check-releases/tests/github.test.ts`,
  `tools/check-releases/tests/cli.test.ts`,
  `tools/check-releases/tests/fixtures.ts`
- Modify: `package.json` (`check:releases` script), `tools/architecture.test.ts`

**Interfaces:**
- Produces injectable functions:
  `fetchPackageVersions(name: string, fetchImpl?: typeof fetch): Promise<string[]>`
  (registry `https://registry.npmjs.org/<encoded name>`, reads `versions` keys, throws on
  non-2xx/invalid JSON),
  `listExistingIssues(repo: string, token: string, fetchImpl?: typeof fetch):
  Promise<ExistingIssue[]>` (paginates all pages with `state=all&per_page=100`, no label
  filter, so dedupe still works if the `version-watch` label was removed from an issue),
  `createIssue(repo: string, token: string, plan: IssuePlan, fetchImpl?: typeof fetch):
  Promise<number>`, `ensureLabel(repo: string, token: string, fetchImpl?: typeof fetch):
  Promise<void>`.
- Consumes: `loadLock` and `LockPackage` from `tools/shared/version-manifest.ts`.
- `runCli(args: string[], options: CliOptions & { env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch }): Promise<number>` in `cli.ts`; flags: `--create-issues`,
  `--repo owner/name` optional (defaults to `GITHUB_REPOSITORY`).
- `package.json`: `"check:releases": "tsx tools/check-releases/index.ts"`.

- [ ] **Step 1: Write failing tests** in `cli.test.ts` using a fake fetch: default run prints
  updates and makes no write requests; `--create-issues` creates each planned issue once and
  skips versions found in existing issues; a registry failure exits 1 and creates zero
  issues; a paginated `Link: <...>; rel="next"` response reads the closed issue on page two
  and creates no duplicate; an existing issue whose label was removed still suppresses its
  marker; missing `GITHUB_TOKEN` or repository with `--create-issues` exits 1 before network
  calls; unknown flag exits 1 with `Unknown flag:`.
- [ ] **Step 2: Run** the test and confirm failure.
- [ ] **Step 3: Implement** registry, GitHub client, and CLI. Use `Authorization: Bearer` and
  `Accept`/`X-GitHub-Api-Version: 2022-11-28` headers; never log the token. `--create-issues`
  lists existing issues first, then ensures the `version-watch` label exists, then creates
  only planned issues. Fetch and analyze every tracked package before any create call so a
  registry failure cannot leave partial issues. Default mode prints each package/update kind
  without mutating GitHub.
- [ ] **Step 4: Add** the CLI to `architecture.test.ts` unknown-flag cases and run
  `npx tsx --test tools/check-releases/tests/*.test.ts`, `npm test`,
  `npm run check:releases` (dry run against live registry if network is available; otherwise
  report that only fixture tests ran).
- [ ] **Step 5: Commit**

```bash
git add tools/check-releases/registry.ts tools/check-releases/github.ts \
  tools/check-releases/cli.ts tools/check-releases/index.ts \
  tools/check-releases/tests/fixtures.ts tools/check-releases/tests/registry.test.ts \
  tools/check-releases/tests/github.test.ts tools/check-releases/tests/cli.test.ts \
  package.json tools/architecture.test.ts .plan/VERSION-MANIFEST-PLAN.md
git commit -m "feat(release-check): add check:releases CLI with GitHub issue creation" \
  -m "Add a locally runnable release checker that reads the manifest, queries npm for tracked packages, and with --create-issues opens deduplicated issues via the GitHub REST API after paginating all existing issues." \
  -m "Validation: npx tsx --test tools/check-releases/tests/*.test.ts; npm test; npm run typecheck"
```

---

### Task 9: Weekly release-watch workflow

**Files:**
- Create: `.github/workflows/release-watch.yaml` (`.yaml` so the existing `actionlint
  .github/workflows/*.yaml` step in `ci.yaml` covers it)
- Test: `tools/check-releases/tests/workflow.test.ts` (reads workflow YAML with `yaml`)

**Interfaces:**
- Consumes: `npm run check:releases -- --create-issues` from Task 8.
- Produces: workflow triggers, permissions, and commands asserted by the test.

- [ ] **Step 1: Write failing test** in `workflow.test.ts` asserting: schedule is exactly
  `0 3 * * 0` and includes `workflow_dispatch`; permissions are `contents: read` and
  `issues: write`; checkout uses `persist-credentials: false`; Node setup uses
  `.nvmrc`; steps run `npm ci` and `npm run check:releases -- --create-issues` with
  `GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}`; concurrency group is present; all `uses:` refs
  are pinned to a 40-character commit SHA with a version comment.
- [ ] **Step 2: Create** `.github/workflows/release-watch.yaml` modeled on `ci.yaml` and
  `freshness.yml`, using the same SHA-pinned `actions/checkout` and `actions/setup-node`
  references, `timeout-minutes: 15`, and the test's exact values.
- [ ] **Step 3: Run** `npx tsx --test tools/check-releases/tests/workflow.test.ts` and
  `npx tsx --test tools/check-releases/tests/*.test.ts`. If `actionlint` and `zizmor` are
  installed locally, run them on `.github/workflows/release-watch.yaml`; otherwise state that
  in the commit body.
- [ ] **Step 4: Commit**

```bash
git add .github/workflows/release-watch.yaml tools/check-releases/tests/workflow.test.ts
git commit -m "ci: schedule weekly release watch workflow" \
  -m "Run check:releases every Sunday at 03:00 UTC and on manual dispatch with minimal permissions so new versions in frontend-skills-lock.json open deduplicated GitHub issues automatically." \
  -m "Validation: npx tsx --test tools/check-releases/tests/workflow.test.ts; actionlint/zizmor if available"
```

---

### Task 10: Document the manifest, commands, and release watch

**Files:**
- Modify: `docs/authoring.md` (version gates and maintenance sections),
  `docs/index.md`, `docs/scripts.md`, `README.md`, `CLAUDE.md`, `AGENTS.md` if command lists change
- Test: docs validation only (`npm run validate:docs`, `npm run lint:md`)

**Interfaces:**
- Consumes: commands and files from Tasks 1–9.

- [ ] **Step 1: Update `docs/authoring.md`** version-gates/maintenance: the manifest is the
  authority; run `npm run sync:example-deps` after changing a version; run `npm run
  validate:manifest` before commits; mention the weekly `release-watch` workflow and its
  issue meaning.
- [ ] **Step 2: Update `docs/index.md`, `README.md`, `CLAUDE.md`, and `AGENTS.md`** where they
  list scripts or version files: add `frontend-skills-lock.json`,
  `schemas/frontend-skills-lock.schema.json`, `npm run validate:manifest`, `npm run
  sync:example-deps`, and `npm run check:releases`. Keep `CLAUDE.md` and `AGENTS.md` in sync
  as they mirror each other, preserve existing structure/style, and do not duplicate
  normative rules.
- [ ] **Step 3: Run** `npm run format`, `npm run validate:all`, `npm run verify:examples`,
  and `npm test`. Expected: all pass. Review `git diff --stat` to ensure only intended files
  changed.
- [ ] **Step 4: Commit**

```bash
git add docs/authoring.md docs/index.md docs/scripts.md README.md CLAUDE.md AGENTS.md \
  .plan/VERSION-MANIFEST-PLAN.md
git commit -m "docs: document version manifest and release watch" \
  -m "Explain that frontend-skills-lock.json is the single source of truth for tracked skill versions, document the sync and validate commands, and describe the Sunday release-watch workflow and its issue labels." \
  -m "Validation: npm run validate:all; npm run verify:examples; npm test"
```

---

### Task 11: Split monolithic tool tests by concern

**Files:**
- Create: `tools/validate-skills/tests/helpers.ts`
- Create: `tools/validate-skills/tests/frontmatter.test.ts`,
  `tools/validate-skills/tests/structure.test.ts`,
  `tools/validate-skills/tests/sources.test.ts`,
  `tools/validate-skills/tests/code-examples.test.ts`,
  `tools/validate-skills/tests/cli.test.ts`
- Delete: `tools/validate-skills/tests/validate-skills.test.ts`
- Create: `tools/verify-examples/tests/helpers.ts`
- Create: `tools/verify-examples/tests/baseline.test.ts`,
  `tools/verify-examples/tests/integration.test.ts`,
  `tools/verify-examples/tests/tier3-ssr.test.ts`,
  `tools/verify-examples/tests/tier3-runtime.test.ts`
- Delete: `tools/verify-examples/tests/verify-examples.test.ts`,
  `tools/verify-examples/tests/tier3.test.ts`
- Split if not already split: `tools/version-manifest/tests/validate.test.ts` into
  `schema.test.ts`, `references.test.ts`, `load.test.ts`; `deps.test.ts` into
  `deps-package.test.ts`, `deps-lockfile.test.ts`
- Modify: `docs/scripts.md` (test map and commands reference the split files)

**Interfaces:**
- Preserves every existing test name and assertion; only file placement and shared fixture
  helpers change. Helpers stay inside each tool's `tests/` directory and are not production
  code.

- [ ] **Step 1: Extract shared fixtures** into `tools/validate-skills/tests/helpers.ts`
  (`defaultReference`, `defaultSkillMd`, `createTempRepo`, `writeSkill`, `rulesFor`) and
  `tools/verify-examples/tests/helpers.ts` (fixture repo creation and run helpers), exporting
  only what the split files use. Remove duplicated helpers from the new test files.
- [ ] **Step 2: Split `validate-skills.test.ts`** by concern into the five files listed above:
  frontmatter/sections/triggers; budgets/links/route table/headings; sources/dates;
  code fences/TypeScript/deprecated APIs/baselines; CLI flags and reports. Move each existing
  test unchanged (name + assertions) into the matching file.
- [ ] **Step 3: Split verify-examples tests** into baseline (baseline and update-baseline
  cases), integration (Next.js/Vitest/Tailwind fixtures), Tier 3 SSR, and Tier 3
  runtime/regression files, moving existing tests unchanged and reusing the shared helper.
- [ ] **Step 4: Confirm no test file is a catch-all and no tests were lost:**
  run `grep -c "^test("` before and after to compare total counts, then run `npm test`,
  `npm run typecheck`, and `npm run validate:all`. Expected: same number of tests, all pass.
- [ ] **Step 5: Commit**

```bash
git add tools/validate-skills/tests tools/verify-examples/tests docs/scripts.md \
  .plan/VERSION-MANIFEST-PLAN.md
git commit -m "refactor(tests): split monolithic tool tests by concern" \
  -m "Split the validate-skills and verify-examples test suites into focused files with shared local helpers, preserving every existing test name and assertion so failures remain easy to locate." \
  -m "Validation: npm test; npm run typecheck; npm run validate:all"
```
