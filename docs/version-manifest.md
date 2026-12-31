---
title: Frontend Skills Version Manifest
description: Manifest shape, field meanings, lockstep groups, update workflow, and release-watch issue behavior.
status: guide
updatedAt: '2027-01-01'
tags:
  - manifest
  - versioning
  - tooling
related:
  - docs/authoring.md
  - docs/research/version-matrix.md
  - docs/scripts.md
  - docs/tools/version-manifest.md
---

# Frontend Skills Version Manifest

[`frontend-skills-lock.json`](../frontend-skills-lock.json) at the repository root is the single source of truth for the
package versions the skills target and are verified against. Root `package.json` holds repository tooling only. Example
verification installs the generated workspace under `tools/verify-examples/deps/`, and the weekly release watch compares
npm releases with the manifest.

## Manifest shape

The file is a JSON object keyed by package name so a package cannot appear twice. Keys are sorted. This abbreviated
example shows a single-package entry and a lockstep group member:

```json
{
  "$schema": "./schemas/frontend-skills-lock.schema.json",
  "schemaVersion": 1,
  "description": "Tracks package versions targeted and verified by the frontend engineering skills.",
  "packages": {
    "react": {
      "line": "19.3.x",
      "verified": "19.3.1",
      "verifiedAt": "2026-12-30T18:03:07.000Z",
      "releaseUrl": "https://github.com/facebook/react/releases",
      "sourceUrl": "https://github.com/facebook/react",
      "skills": ["debugging", "nextjs", "react", "react-migration", "redux-toolkit", "rtk-query"]
    },
    "tailwindcss": {
      "line": "4.3.x",
      "verified": "4.3.5",
      "verifiedAt": "2026-12-30T18:03:07.000Z",
      "releaseUrl": "https://github.com/tailwindlabs/tailwindcss/releases",
      "sourceUrl": "https://github.com/tailwindlabs/tailwindcss",
      "skills": ["nextjs", "tailwind-css"],
      "group": "tailwind"
    }
  }
}
```

The schema lives at `schemas/frontend-skills-lock.schema.json` (JSON Schema draft 2020-12). `loadLock()` normalizes the
package object into a name-sorted array for the TypeScript tools, while validation reads the raw object.

## Fields

| Field                        | Required | Meaning                                                                                                                                                                              |
| ---------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `$schema`                    | No       | Path to the manifest JSON Schema for editor validation and autocomplete.                                                                                                             |
| `schemaVersion`              | Yes      | Manifest format version; currently `1`.                                                                                                                                              |
| `description`                | Yes      | Short human description of the manifest's purpose.                                                                                                                                   |
| `packages`                   | Yes      | Object whose keys are npm package names and whose values describe each tracked package.                                                                                              |
| `packages.<name>.line`       | Yes      | Compatibility line in `X.Y.x` form, such as `19.3.x`.                                                                                                                                |
| `packages.<name>.verified`   | Yes      | Exact stable version the skills and examples were verified against; must satisfy `line`.                                                                                             |
| `packages.<name>.verifiedAt` | Yes      | ISO 8601 UTC timestamp with milliseconds (`YYYY-MM-DDTHH:mm:ss.sssZ`, as produced by `Date.toISOString()`) when this package was last verified; must be a real non-future timestamp. |
| `packages.<name>.releaseUrl` | Yes      | Official HTTPS release-notes/changelog URL for the package, or its npm package page when upstream has no per-version release page.                                                   |
| `packages.<name>.sourceUrl`  | Yes      | Official HTTPS repository or documentation URL for the package.                                                                                                                      |
| `packages.<name>.skills`     | Yes      | Non-empty unique list of skills that reference or depend on this package. Every skill directory must appear in at least one package entry.                                           |
| `packages.<name>.group`      | No       | Lockstep release group used only for issue grouping.                                                                                                                                 |

`verified` is a single exact version, not a range. Bump that package's `verifiedAt` when you re-verify its version.
Validation rejects invalid or future timestamps, but cannot tell that you forgot to bump `verifiedAt`; treat it as a
review rule. `releaseUrl` and `sourceUrl` must be valid HTTPS URLs; `releaseUrl` is linked from release-watch issues.

## Lockstep groups

Some packages always release together, so the release watch opens one issue per group and target version instead of
separate issues for each package. `group` is optional; ungrouped packages behave as their own single-package group.
Every package sharing a group must have the same `line` and `verified` version; manifest validation rejects mismatches.

| Group      | Packages                                                                                                                         | Behavior                                         |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `tailwind` | `tailwindcss`, `@tailwindcss/cli`, `@tailwindcss/postcss`, `@tailwindcss/turbopack`, `@tailwindcss/vite`, `@tailwindcss/webpack` | One issue lists every affected Tailwind package. |
| `next`     | `next`, `@next/playwright`                                                                                                       | One issue for the Next.js packages.              |
| `axe`      | `axe-core`, `@axe-core/playwright`                                                                                               | One issue for the axe packages.                  |

Do not add `group` to packages that release independently; a one-package group adds no value.

## Updating versions

1. Verify the change against official release notes and docs, then update the package's `line`, `verified`, and
   `verifiedAt` values in `frontend-skills-lock.json`.
2. Run `pnpm run sync:example-deps` to regenerate `tools/verify-examples/deps/package.json`, refresh its lockfile, and
   reinstall the generated workspace so local tests use the new versions.
3. Update the matching rows in `docs/research/version-matrix.md`, the baseline table in `docs/authoring.md`, and the
   affected skill `**Version:**` lines.
4. Run `pnpm run validate:manifest`, then `pnpm test` and `pnpm run verify:examples`.

`pnpm run validate:manifest` emits a JSON report by default. It checks the schema, package semver lines and `verifiedAt`
timestamps, skill references, release URLs, exact generated dependency files and root `pnpm-lock.yaml` importer, shared
root tooling versions, and drift in the version matrix, authoring table, skill version lines, and flat or root-set
reference version lines. It also checks every tracked package against npm, listing the latest stable version per newer
`major.minor` line (`updates`); see the [`version-manifest` CLI guide](tools/version-manifest.md). Root `package.json`
may only list repository tooling; a tracked skill package in root devDependencies fails.

## Generated example dependencies

`tools/verify-examples/deps/package.json` is the generated pnpm workspace package, and the root `pnpm-lock.yaml` records
its exact resolved versions under the `tools/verify-examples/deps` importer. Do not edit them by hand; validation fails
on extra fields, scripts, metadata, or mismatched versions. Install the workspace on a fresh clone before tests or
example verification:

```bash
pnpm install --frozen-lockfile
```

## Release watch

`pnpm run validate:manifest` reads every published version for each tracked package from npm and ignores prereleases,
build metadata, and malformed versions. Every package entry in its JSON report has `latest`, `inLineLatest`, `status`
(`current` or `outdated`), and `updates` with the latest stable version for each newer `major.minor` line. For example,
`react 19.3.1` against `19.3.2`, `19.4.0`, and `20.0.0` lists all three updates (`in-line`, `new-line`, `new-line`).
Behind packages are reported with `upToDate: false` and `outdatedCount`; add `--fail-on-outdated` to exit 1, or `--text`
for the human checklist. A registry failure sets `checks.freshness.ok` to `false` and exits 1.

The `Release Watch` workflow runs every Sunday at 03:00 UTC and on manual dispatch with `issues: write` permission. It
runs `pnpm run validate:manifest --create-issues`. After validation and freshness succeed, the CLI fetches all existing
issues (open and closed), plans one issue per package/group and target version, and writes only new plans. Validation or
freshness failure creates no issues. Each issue body uses a Markdown table with tracked line, verified
version/timestamp, target line/version, kind, skills, and release/source links, and ends with a hidden marker such as
`<!-- version-watch:pkg:react@19.3.2 -->` or `<!-- version-watch:group:tailwind@4.3.6 -->`. An existing open or closed
issue with that marker suppresses a duplicate, so closing an issue means "seen or decided"; a newer target version still
opens a new issue. Issues carry the `version-watch` label.

## Commands

| Command                                         | Purpose                                                                    |
| ----------------------------------------------- | -------------------------------------------------------------------------- |
| `pnpm run validate:manifest`                    | JSON validation report plus npm freshness per package/release line.        |
| `pnpm run validate:manifest --text`             | Human checklist and freshness summary.                                     |
| `pnpm run validate:manifest --fail-on-outdated` | Exit 1 when any tracked package is behind npm.                             |
| `pnpm run validate:manifest --create-issues`    | Open deduplicated issues; needs `GITHUB_TOKEN` and `GITHUB_REPOSITORY`.    |
| `pnpm run validate:manifest --write`            | Regenerate and install the example dependency workspace before validating. |
| `pnpm run sync:example-deps`                    | Regenerate the pinned example dependency workspace from the manifest.      |
| `pnpm run check:releases`                       | Alias for `validate:manifest --text`.                                      |
