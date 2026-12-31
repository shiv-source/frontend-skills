# Version Manifest Branch Review Summary

**Branch:** `feat/version-manifest`  
**Range reviewed:** `main` (`d70474f`) → `HEAD` (`18cc8d1`), 33 commits  
**Review type:** Independent read-only whole-branch review  
**Date:** 2026-12-30  
**Merge readiness:** With fixes — no Critical issues; 2 Important and 6 Minor findings.

## Branch summary

This branch replaces root `package.json` skill dependencies with a single version manifest,
`frontend-skills-lock.json`, and adds automated release monitoring.

### Manifest and validation

- `frontend-skills-lock.json` is an object keyed by package name (duplicates structurally impossible).
- Top-level fields: `$schema`, `schemaVersion`, `description`.
- Per-package fields: `line`, `verified`, `verifiedAt`, `releaseUrl`, `sourceUrl`, `skills`, optional `group`.
- `schemas/frontend-skills-lock.schema.json` validates the shape, package names, timestamp pattern,
  HTTPS URLs, and required fields.
- `tools/version-manifest/` validates semver-line consistency, real/non-future `verifiedAt`
  timestamps, HTTPS `releaseUrl`/`sourceUrl`, skill references, lockstep group consistency
  (`tailwind`, `next`, `axe`), generated deps exactness, root tooling drift, and docs/skill version drift.
- `docs/version-manifest.md` documents the manifest, fields, groups, workflows, generated deps, and
  release-watch behavior; it is linked from README and docs indexes.

### Dependency and example verification flow

- Root `package.json` is trimmed to repository tooling only: Prettier, TypeScript, tsx,
  markdownlint, YAML, ajv, semver, and types.
- `tools/verify-examples/deps/package.json` and its lockfile are generated from the manifest and
  pinned to exact versions.
- `verify:examples` resolves workspaces, binaries, type roots, and Tailwind/Next fixtures from
  that generated workspace.
- Both CI validation jobs install the generated deps workspace immediately after root `npm ci`
  and before tests.
- Hand-edited generated dependency files are rejected; generated deps scratch is excluded from
  typecheck, architecture, Markdown, and formatting scans.

### Release watch

- `tools/check-releases/` queries full npm version lists, ignores prereleases/build metadata,
  detects in-line patches and newer lines (including backports after a newer major), and uses
  aborting request timeouts.
- Issues are grouped by `group` or package, deduped against all open and closed issues by hidden
  markers, and include per-package release-note links.
- `.github/workflows/release-watch.yaml` runs Sundays at 03:00 UTC and on manual dispatch with
  minimal permissions, pinned actions, concurrency, timeout, and no persisted checkout credentials.

### Tests and docs

- New tool tests are split by concern; existing monolithic validate-skills and verify-examples
  tests were split into focused files without losing test names or assertions.
- `npm test`: 151 passing tests.
- `npm run validate:all`, `npm run verify:examples` (69 workspaces/8 skills), `npm run
  check:releases`, and `actionlint` pass.

## Independent review findings

### Strengths

- Manifest/schema coherence and thorough semantic validation.
- Generated dependency workspace is tightly checked and excludes extra scripts/metadata.
- Release analysis and issue dedupe cover the intended edge cases; workflow security posture is good.
- Clean-checkout CI ordering is fixed and tested.
- Docs are discoverable and accurate; all local validation is green.

### Critical

None.

### Important

1. **`sync:example-deps` does not refresh the installed `node_modules`, and the documented update
   workflow omits reinstalling it.** `validate:manifest` can pass against regenerated files while
   local tests/examples still run the old installed versions. Fix by reinstalling the generated
   workspace in the sync flow, documenting the install step, or detecting stale installed versions.

2. **`skills` mappings and drift checks are narrower than the dependent-skills contract.**
   Several references use tracked packages (e.g. Vitest in redux-toolkit/rtk-query/nextjs/accessibility,
   Testing Library in Redux testing references, React Redux/Playwright in debugging, Next.js in
   redux-toolkit) without those packages listing the skills. Release-watch issue affected-skill lists
   and drift coverage are therefore incomplete. Also, reference `**Version:**` lines and skills not
   present in any mapping are not checked. Fix by defining/populating `skills` from actual dependencies,
   extending drift checks to references or narrowing the documented contract, and covering every skill.

### Minor

1. `loadLock()` lets an entry `name` field override the JSON map key; `check:releases` skips schema
   validation. Construct entries with the key authoritative and/or reject unknown fields.
2. Root tooling validation checks only `devDependencies`; tracked packages in `dependencies`,
   `optionalDependencies`, or `peerDependencies` would pass.
3. GitHub pagination follows any `Link` URL with the bearer token; validate the origin and guard
   against loops.
4. Dry-run registry failure message says `before creating issues` even without `--create-issues`.
5. Missing CLI/error-path tests: version-manifest default validation/`--write`, issue-creation
   timeout/token redaction, PR filtering and `body: null` parsing.
6. Plan status/checkboxes are stale, and `docs/scripts.md` testing map omits `ci-workflow.test.ts`.

### Declined to judge

- Adding every package to `docs/research/version-matrix.md`.
- Moving semver/date/URL semantic checks into JSON Schema.
- Drift-checking prose version floors or standards versions.
- Individualizing `verifiedAt` or checking it against commit dates.
- Exit codes for dry-run updates; auto-assignment/closing; backward compatibility for the new manifest.
- Tracking removed ESLint tooling packages in the manifest.

## Recommended next steps

1. Fix the sync/install workflow gap so local verification cannot use stale generated deps.
2. Reconcile package `skills` mappings with skill/reference dependencies and extend drift checks.
3. Address loader authority/root dependency map hardening and add the missing failure-path tests.
4. Update plan status/checklists and the tooling test map before merge.
