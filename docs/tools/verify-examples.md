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

| Flag                | Effect                                                                                                                                                                                       |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--update-baseline` | Rewrites `tools/verify-examples/verify-examples-baseline.json` with current unlabeled fences, deprecated-API fences, and known example failures, then reports whether the baseline is clean. |
| `--help`            | Not currently supported; use this guide or `tools/verify-examples/args.ts`.                                                                                                                  |

Unknown flags print `Unknown flag: <flag>`; positional arguments print `Unexpected argument: <arg>` and exit 1.

## What it checks

- Requires `tools/verify-examples/deps/node_modules` (installed by the pnpm workspace) and reads the known-failure
  baseline.
- Extracts runnable `ts`/`tsx` fences (excluding `anti-pattern`, `migration`, `fragment`, and `text` fences), assembles
  path-labeled multi-file examples in temporary workspaces outside the repository, and symlinks the generated
  `node_modules`.
- Runs strict `tsc --noEmit` with TypeScript 7.1.2 and React JSX; for `nextjs` runs `next typegen` first so generated
  route types are checked.
- Executes `ts test` fences with Vitest.
- Runs Tailwind CSS CLI compilation and a minimal Next.js build fixture when the corresponding skills are present.
- Scans convention debt (unlabeled/deprecated fences) and compares failures with the baseline; stale baseline entries
  fail so the baseline ratchets down.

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
