# Validation and Verification

## Read this when

Use when choosing validation commands, running example verification, or before claiming work is complete.

## Fresh clone

Run `pnpm install --frozen-lockfile` before tests or example verification. This runs `prepare`, installs Husky, and
enables the tracked `.husky/pre-commit` hook.

## Pre-commit and CI

- The pre-commit hook runs `scripts/protect-main-branch.sh`, the `git-workflow` branch-name guard, and the local checks:
  `pnpm test`, `typecheck`, `validate:docs`, `validate:skills`, `lint:md`, and `format:check`.
- Never bypass hooks with `--no-verify` or `HUSKY=0`.
- CI runs the full suite, adding `pnpm run validate:all` and `pnpm run verify:examples`; run them before opening a PR.

## Choose checks by change

| Change area                        | Minimum checks                                                                                           |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Docs-only or policy Markdown       | `pnpm run validate:docs`, `pnpm run lint:md`, `pnpm run format:check`                                    |
| Authored skill content             | `pnpm run validate:all`; add `pnpm run verify:examples` when code examples or fences change              |
| Validators or tooling under tools/ | `pnpm test`, `pnpm run typecheck`, `pnpm run validate`                                                   |
| Manifest or version updates        | `pnpm run validate:manifest`, `pnpm run sync:example-deps` when dependencies change, `pnpm run validate` |
| Any change before completion       | `pnpm test`, `pnpm run validate`                                                                         |

## Commands

- `pnpm test` — validator unit tests.
- `pnpm run typecheck` — TypeScript typecheck for tools/.
- `pnpm run validate` — typecheck, docs links and metadata, manifest checks, existing skills, Markdown lint, and
  Prettier check.
- `pnpm run validate:all` — strict nine-skill validation, isolation smoke check, docs validation (links and metadata),
  lint, and formatting.
- `pnpm run validate:manifest` — manifest/drift validation plus npm freshness; use `--text`, `--fail-on-outdated`, or
  `--create-issues` with `GITHUB_TOKEN` and `GITHUB_REPOSITORY`.
- `pnpm run sync:example-deps` — regenerate `tools/verify-examples/deps/` from the manifest after a version change.
- `pnpm run check:releases` — alias for `validate:manifest --text`.
- `pnpm run lint:md` — Markdown lint.
- `pnpm run format:check` — Prettier format check; `pnpm run format` fixes files.
- `pnpm exec tsx tools/validate-skills/index.ts <skill-path>` — validate one skill.
- `pnpm run verify:examples` — strict TypeScript example harness checks.

## Example verification

For code-bearing skill tasks, run the example verification procedure in
[docs/authoring.md](../../../../docs/authoring.md) and record the results in the commit body.

## Reporting

Report the exact commands run and their outcomes. If a check was not run, say so and explain why. Do not claim work is
complete until the relevant checks pass.
