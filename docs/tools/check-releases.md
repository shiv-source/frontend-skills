# check-releases

Checks npm for newer stable versions of packages tracked in `frontend-skills-lock.json` and can open deduplicated GitHub
issues for tracked updates.

## Usage

```bash
pnpm run check:releases
pnpm run check:releases -- --create-issues --repo owner/name
pnpm exec tsx tools/check-releases/index.ts [--create-issues] [--repo owner/name]
```

### Flags

| Flag                | Effect                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------ |
| `--create-issues`   | Open GitHub issues for detected updates after all packages have been fetched and analyzed. |
| `--repo owner/name` | Repository for issue creation; defaults to `GITHUB_REPOSITORY` when omitted.               |
| `--help`            | Print usage and exit 0.                                                                    |

`--create-issues` requires `GITHUB_TOKEN`; the repository comes from `--repo` or `GITHUB_REPOSITORY`. Unknown flags
print `Unknown flag: <flag>` and exit 1.

## What it checks

- Queries the npm registry for each package’s full version list and ignores prereleases, build metadata, `v`-prefixed,
  and malformed versions.
- Detects the newest stable version inside the tracked `line` (`in-line`) and the newest stable version beyond it
  (`new-line`), including backport patches after a newer major line exists.
- Requests use aborting timeouts; registry failure exits 1 before any GitHub write.
- Issue planning combines lockstep packages by `group` and target version, dedupes against all open and closed issues
  using hidden markers, paginates all issues, guards pagination origins and loops, and creates the `version-watch` label
  when missing.
- Issue bodies use a Markdown table of affected packages with tracked line, verified version, target, kind, skills, and
  a link to each package's `releaseUrl`.

## Output and exit codes

- Dry run: prints each update as `<package>: <kind> <verified> -> <target> (line <line>)`, or
  `No newer package versions found`.
- With `--create-issues`: prints `Created issue #<number>: <title>` per issue, or `No new issues to create` when
  deduped.
- Exit `0` for successful runs (even when updates exist in dry-run mode); exit `1` on argument, environment, registry,
  GitHub, timeout, or pagination errors.

The scheduled `Release Watch` workflow (`.github/workflows/release-watch.yaml`) runs Sundays at 03:00 UTC and on manual
dispatch with `contents: read` and `issues: write` permissions. It runs `pnpm run check:releases -- --create-issues`
with `GITHUB_TOKEN` scoped to that step.

## Files and tests

- Entry: `tools/check-releases/index.ts`; CLI: `tools/check-releases/cli.ts`
- Analysis: `analyze.ts`, `issues.ts`, `registry.ts`, `github.ts`, `request.ts`
- Tests: `tools/check-releases/tests/*.test.ts`
- Workflow: `.github/workflows/release-watch.yaml`

## Related

- [Version manifest guide](../version-manifest.md)
- [Tool guides](index.md)
