# Frontend Skills Version Manifest

[`frontend-skills-lock.json`](../frontend-skills-lock.json) at the repository root is the single source of truth for the
package versions the skills target and are verified against. Root `package.json` holds repository tooling only. Example
verification installs the generated workspace under `tools/verify-examples/deps/`, and the weekly release watch compares
npm releases with the manifest.

**Related:** [Authoring guide](authoring.md), [version matrix](research/version-matrix.md),
[tooling layout](scripts.md), [`version-manifest` CLI guide](tools/version-manifest.md).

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
      "skills": ["debugging", "nextjs", "react", "redux-toolkit", "rtk-query"]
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

`pnpm run validate:manifest` checks the schema, package semver lines and `verifiedAt` timestamps, skill references,
release URLs, exact generated dependency files and root `pnpm-lock.yaml` importer, shared root tooling versions, and
drift in the version matrix, authoring table, skill version lines, and reference version lines. Root `package.json` may
only list repository tooling; a tracked skill package in root devDependencies fails.

## Generated example dependencies

`tools/verify-examples/deps/package.json` is the generated pnpm workspace package, and the root `pnpm-lock.yaml` records
its exact resolved versions under the `tools/verify-examples/deps` importer. Do not edit them by hand; validation fails
on extra fields, scripts, metadata, or mismatched versions. Install the workspace on a fresh clone before tests or
example verification:

```bash
pnpm install --frozen-lockfile
```

## Release watch

`pnpm run check:releases` reads every published version for each tracked package from npm and ignores prereleases, build
metadata, and malformed versions. For each package it reports:

- **In-line update:** a newer stable version inside `line` (for example `19.3.1` to `19.3.2`), including backport
  patches published after a newer major line exists. Verify the skill and bump `verified`.
- **New-line update:** the newest stable version outside `line` (for example `20.0.0`). Decide whether the skill's
  baseline should move, including any breaking-change review.

The `Release Watch` workflow runs every Sunday at 03:00 UTC and on manual dispatch with `issues: write` permission. With
`--create-issues` it fetches and analyzes every package before any write, lists all issues open and closed, and opens
one issue per group or ungrouped package and target version. Each issue body ends with a hidden marker such as
`<!-- version-watch:pkg:react@19.3.2 -->` or `<!-- version-watch:group:tailwind@4.3.6 -->`; an existing open or closed
issue with that marker suppresses a duplicate, so closing an issue means "seen or decided". A newer target version still
opens a new issue. Issues carry the `version-watch` label and render affected packages as a Markdown table with each
package's manifest `releaseUrl` linked for upstream release notes.

## Commands

| Command                                      | Purpose                                                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `pnpm run validate:manifest`                 | Validate the manifest, schema, generated deps, root tooling, and docs/skill drift.             |
| `pnpm run sync:example-deps`                 | Regenerate the pinned example dependency workspace from the manifest.                          |
| `pnpm run check:releases`                    | Report newer in-line and new-line package versions without changing GitHub.                    |
| `pnpm run check:releases -- --create-issues` | Open deduplicated issues; needs `GITHUB_TOKEN` and `GITHUB_REPOSITORY` or `--repo owner/name`. |
