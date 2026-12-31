---
title: verify-examples
description:
  'CLI guide for verify-examples: usage, flags, checks, output, and tests for the TypeScript example harness.'
status: guide
updatedAt: '2027-01-01'
tags:
  - tooling
  - examples
  - typescript
related:
  - docs/tools/index.md
  - docs/authoring.md
  - docs/scripts.md
---

# verify-examples

Verifies runnable TypeScript examples embedded in authored skill references against the pinned example dependency
workspace.

## Usage

```bash
pnpm install --frozen-lockfile
pnpm run verify:examples
pnpm exec tsx tools/verify-examples/index.ts [--update-baseline]
```

### Flags

| Flag                | Effect                                                                                |
| ------------------- | ------------------------------------------------------------------------------------- |
| `--update-baseline` | Rewrite the known-failure baseline from current convention debt and example failures. |

`--update-baseline` exits 1 without modifying the baseline when unattributed workspace failures exist; otherwise it
writes the sorted baseline entries and exits 0. There is no `--help` flag; unknown flags print `Unknown flag: <flag>`
and positional arguments print `Unexpected argument: <arg>`, both exiting 1.

## What it checks

- Requires `tools/verify-examples/deps/node_modules` (installed by the pnpm workspace) and reads the known-failure
  baseline.
- Recursively scans every Markdown file under `skills/`, including root-level reference sets and their parts; extracts
  runnable `ts`/`tsx` fences (excluding `anti-pattern`, `migration`, `fragment`, and `text` fences), assembles
  path-labeled multi-file examples in temporary workspaces outside the repository, and symlinks the generated
  `node_modules`.
- Runs strict `tsc --noEmit` with the generated workspace's TypeScript version and React JSX; for `nextjs` runs
  `next typegen` first so generated route types are checked.
- Executes `ts test` fences with Vitest.
- Runs Tailwind CSS CLI compilation and a minimal Next.js build fixture when the corresponding skills are present.
- Scans convention debt (unlabeled/deprecated fences) across the same recursive skill Markdown, including root-set
  files, and compares failures with the baseline; stale baseline entries fail so the baseline ratchets down.

## Output and exit codes

- Prints `Verified Tailwind 4.3.5 compile fixture` and/or `Verified Next.js minimal build fixture` when fixtures pass.
- Prints the baseline summary and `Verified N example workspace(s) across M skill(s) with strict TypeScript <version>`,
  or failure details for unbaselined failures, unlabeled fences, or stale entries.
- Exit `0` when all checks pass or all failures are baselined; exit `1` for missing installations, unbaselined failures,
  stale baseline entries, or invalid arguments.

```text
Verified Tailwind 4.3.5 compile fixture
Verified Next.js minimal build fixture
Known-failure baseline: 0 unlabeled fence(s), 0 deprecated-API fence(s), 0 example failure(s); 0 example failure(s) currently observed
Verified 69 example workspace(s) across 8 skill(s) with strict TypeScript 7.1.2
```

## Troubleshooting

- **Missing installation:** run `pnpm install --frozen-lockfile`; example binaries come from
  `tools/verify-examples/deps/node_modules`.
- **Unbaselined failure:** fix the example, or refresh the baseline with `--update-baseline` after reviewing the diff.
- **Stale baseline entry:** remove the stale entry or update the baseline; stale entries fail so the baseline only
  ratchets down.

## Files and tests

- Entry: `tools/verify-examples/index.ts`; CLI: `tools/verify-examples/cli.ts`
- Records/workspaces/typecheck/Vitest/fixtures: `tools/verify-examples/`
- Baseline: `tools/verify-examples/verify-examples-baseline.json`
- Tests: `tools/verify-examples/tests/*.test.ts` (baseline, integration, CI workflow, Tier 3)
- Generated deps workspace: `tools/verify-examples/deps/`

## Related

- [Authoring guide](../authoring.md)
- [Version manifest guide](../version-manifest.md)
- [Tool guides](index.md)
