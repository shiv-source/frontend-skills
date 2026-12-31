---
title: version-manifest
description:
  'CLI guide for version-manifest: usage, flags, checks, output, exit codes, and tests for the manifest validator and
  freshness tool.'
status: guide
updatedAt: '2027-01-01'
tags:
  - tooling
  - manifest
  - versioning
related:
  - docs/tools/index.md
  - docs/version-manifest.md
---

# version-manifest

Validates `frontend-skills-lock.json`, its generated pnpm workspace, repository version drift, and every tracked package
against npm. By default it emits a JSON report and can create deduplicated GitHub issues from that same report.

## Usage

```bash
pnpm run validate:manifest
pnpm run validate:manifest --text
pnpm run validate:manifest --fail-on-outdated
pnpm run validate:manifest --create-issues
pnpm run sync:example-deps
pnpm exec tsx tools/version-manifest/index.ts [flags]
```

`pnpm run check:releases` is a thin alias for `validate:manifest --text`.

### Flags

| Flag                 | Effect                                                                       |
| -------------------- | ---------------------------------------------------------------------------- |
| `--text`             | Print the human-readable checklist and freshness summary instead of JSON.    |
| `--fail-on-outdated` | Exit 1 when any tracked package is behind npm.                               |
| `--create-issues`    | Open deduplicated issues for behind packages and target versions.            |
| `--write`            | Regenerate and reinstall the example dependency workspace before validating. |
| `--help`             | Print text usage and exit 0.                                                 |

- Outdated packages are reported with `upToDate: false` and exit 0 unless `--fail-on-outdated` is set.
- `--create-issues` requires `GITHUB_TOKEN` and `GITHUB_REPOSITORY`; it creates one issue per package/group and target
  version only after consistency and freshness checks pass.
- `--write` is equivalent to `sync:example-deps`: it writes `tools/verify-examples/deps/package.json`, refreshes
  `pnpm-lock.yaml`, and runs `pnpm install --frozen-lockfile` before validating.
- There is no offline mode: freshness against npm is always checked. Unknown flags print `Unknown flag: <flag>` and
  exit 1.

## JSON report

Default stdout is pretty-printed JSON with one trailing newline and no human text mixed in:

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
  "packages": [
    {
      "name": "react",
      "line": "19.3.x",
      "verified": "19.3.1",
      "verifiedAt": "2026-12-30T18:03:07.000Z",
      "latest": "20.0.0",
      "inLineLatest": "19.3.2",
      "status": "outdated",
      "updates": [
        { "line": "19.3.x", "version": "19.3.2", "kind": "in-line" },
        { "line": "19.4.x", "version": "19.4.0", "kind": "new-line" },
        { "line": "20.0.x", "version": "20.0.0", "kind": "new-line" }
      ],
      "releaseUrl": "https://github.com/facebook/react/releases",
      "sourceUrl": "https://github.com/facebook/react",
      "skills": ["debugging", "nextjs", "react", "redux-toolkit", "rtk-query"]
    }
  ],
  "errors": []
}
```

Field semantics:

- `valid`: schema, generated dependencies, root tooling, and drift checks all passed.
- `upToDate`: freshness check succeeded and `outdatedCount` is 0.
- `checks`: each check has `ok` and `errors`; `errors` is flattened from the non-freshness checks.
- `packages`: one entry per manifest package in sorted name order; `updates` lists the latest stable version for each
  newer `major.minor` line (`in-line` for the tracked `line`, `new-line` for other lines). `latest` and `inLineLatest`
  are `null` when no stable version exists.
- `issues` (only with `--create-issues`): `{ "created": number[], "skipped": string[] }`, where `created` holds new
  GitHub issue numbers and `skipped` holds markers suppressed by existing open or closed issues:

  ```json
  "issues": {
    "created": [42, 43],
    "skipped": ["<!-- version-watch:pkg:react@19.3.2 -->"]
  }
  ```

## Checks

- Manifest schema and metadata: package-name keys, `line`, `verified`, `verifiedAt`, `releaseUrl`, `sourceUrl`,
  `skills`, optional `group`, top-level `description`, real non-future timestamps, HTTPS URLs.
- Semver lines, lockstep group consistency (`tailwind`, `next`, `axe`), skill references, and skill coverage.
- Generated `tools/verify-examples/deps/package.json` exact contents, the `tools/verify-examples/deps` importer in root
  `pnpm-lock.yaml`, and the root importer.
- Root `package.json` tooling allowlist, shared-version drift, and disallowed dependency maps.
- Version drift in `docs/research/version-matrix.md`, `docs/authoring.md`, skill `**Version:**` lines, and reference
  `**Version:**` lines, including root-level reference-set indexes and parts.
- npm freshness: full registry version list per tracked package, ignoring prereleases, build metadata, `v`-prefixed, and
  malformed versions. Registry/network failure sets `checks.freshness.ok` to `false` and exits 1.

## Exit codes

- `0`: consistency valid; freshness succeeded; either all packages current or behind packages reported without
  `--fail-on-outdated`.
- `1`: consistency failure, freshness failure, or outdated packages with `--fail-on-outdated`. On failure with
  `--create-issues`, `issues.created` is empty and no GitHub writes occur.
- `--help` always prints text usage and exits 0.

## Human output

`--text` prints a checklist and lists behind packages:

```text
Manifest valid: 28 packages
  ✓ Schema and metadata
  ✓ Generated example deps and pnpm lockfile importer
  ✓ Root tooling and pnpm root importer
  ✓ Skill, reference, and docs drift
  ⚠ npm freshness: 1 package(s) behind
    react: verified 19.3.1 (line 19.3.x); in-line 19.3.2; latest 20.0.0
```

## Issue creation

`--create-issues` requires `GITHUB_TOKEN` and `GITHUB_REPOSITORY`; missing values produce an error report (JSON by
default) with `valid: false`, empty `issues`, exit 1, and no network calls. After all registry calls and analysis
succeed, it lists all open and closed issues, plans one issue per package/group and target version, creates the
`version-watch` label if needed, and creates only new plans. Group members combine only when they share the same target
version. Issue bodies use a Markdown table with package, tracked line, verified version/timestamp, target line/version,
kind, skills, and release/source links. Registry, pagination, origin, loop, and timeout errors prevent issue writes.

The scheduled `Release Watch` workflow runs Sundays at 03:00 UTC and on manual dispatch with
`pnpm run validate:manifest --create-issues`.

## Generated dependency workspace

`pnpm run sync:example-deps` writes `tools/verify-examples/deps/package.json`, runs
`pnpm install --lockfile-only --ignore-scripts --no-frozen-lockfile` and `pnpm install --frozen-lockfile`, then
validates the workspace. Do not hand-edit generated files.

## Troubleshooting

- **Generated deps drift:** run `pnpm run sync:example-deps` and review the generated files and lockfile diff.
- **Version drift:** update the manifest, version matrix, authoring baseline, and skill/reference `**Version:**` lines
  together.
- **Registry failure:** check `checks.freshness.errors`; validation exits 1 and `--create-issues` creates nothing when
  npm is unavailable.
- **Missing issue token/repo:** set `GITHUB_TOKEN` and `GITHUB_REPOSITORY` before running `--create-issues`.

## Files and tests

- Entry: `tools/version-manifest/index.ts`; CLI: `tools/version-manifest/cli.ts`
- Report formatting: `tools/version-manifest/report.ts`
- Validation: `validate.ts`, `deps.ts`, `drift.ts`
- Shared modules: `tools/shared/package-freshness.ts`, `npm-registry.ts`, `release-issues.ts`, `github-issues.ts`,
  `version-manifest.ts`
- Tests: `tools/version-manifest/tests/*.test.ts`, `tools/shared/tests/*.test.ts`
- Format guide: [version manifest guide](../version-manifest.md)

## Related

- [Version manifest guide](../version-manifest.md)
- [Version matrix](../research/version-matrix.md)
- [Tool guides](index.md)
