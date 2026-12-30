# Validation Scripts and Tooling Layout

Reference for contributors changing the TypeScript validators, example harness, or tests under `scripts/` and `tests/`.
The skill contract and editorial rules remain owned by [skill-architecture.md](skill-architecture.md) and
[authoring.md](authoring.md).

## Entry points

The three documented CLI paths stay stable for npm scripts, CI workflows, and docs. `validate-skills.ts` and
`verify-examples.ts` are thin executable bootstraps; `validate-docs.ts` is a self-contained validator and CLI. Tests
import pure functions from the owning `lib/` modules, except documentation validation which stays in `validate-docs.ts`.

| Entry point                       | Command                                      | Calls into `lib/`                                   |
| --------------------------------- | -------------------------------------------- | --------------------------------------------------- |
| `scripts/validate-skills.ts`      | `npx tsx scripts/validate-skills.ts [paths]` | `skills-cli.ts` → validation, reports, contract     |
| `scripts/validate-docs.ts`        | `npx tsx scripts/validate-docs.ts`           | Self-contained document link/anchors validator      |
| `scripts/verify-examples.ts`      | `npx tsx scripts/verify-examples.ts`         | `example-verifier.ts` → harness, fixtures, examples |
| `scripts/lib/skills-cli.ts`       | Invoked through `validate-skills.ts`         | Skill CLI flags, manifest, isolation, reports       |
| `scripts/lib/example-verifier.ts` | Invoked through `verify-examples.ts`         | Example workspace orchestration and baseline output |

`scripts/validate-docs.ts` intentionally stays a single 216-line file: it validates one concern (relative Markdown links
and heading anchors) and has no shared tooling dependency. Do not split it into a wrapper plus `lib/docs-validator.ts`
unless it grows a second responsibility.

## Module map

```text
scripts/
  validate-skills.ts        # executable bootstrap only
  validate-docs.ts          # docs link/anchor validator and CLI
  verify-examples.ts        # executable bootstrap only
  lib/
    cli.ts                  # CliStream, CliOptions, isEntryPoint
    markdown.ts             # fences, frontmatter, links, headings, relative links
    skill-contract.ts       # manifest, allowlists, budgets, naming regexes, deprecated APIs
    examples.ts             # example baselines, segments, path conventions, convention debt
    content-rules.ts        # markers, diagrams, TS safety, deprecated APIs, stale baseline
    skill-validation.ts     # frontmatter, structure, routing, links, skill directory checks
    skill-reports.ts        # budget targets, source freshness, opt-in network link checks
    skills-cli.ts           # skill CLI parsing, manifest, isolation, validation orchestration
    example-harness.ts      # records, workspace files, tsconfig, tsc error parsing, keys
    example-fixtures.ts     # Tailwind compile and Next.js minimal build fixtures
    example-verifier.ts     # example CLI args, workspace orchestration, baseline reporting
```

Every `lib/` file has one reason to change. Functions are kept small and focused, with comments explaining non-obvious
behavior, ordering, and diagnostics. Tests import the owning modules directly, and entry files contain only bootstrap
wiring.

## Dependency direction

Dependencies flow downward only:

```mermaid
flowchart TD
    entry["scripts entry points / lib CLIs"]
    feature["content-rules, skill-validation, skill-reports, example-verifier, example-harness"]
    shared["markdown, skill-contract, examples"]
    node["node:* and yaml"]

    entry --> feature
    feature --> shared
    shared --> node
```

Rules enforced by `tests/architecture.test.ts` and review:

- A `scripts/lib/*.ts` module never imports an entry file (`../validate-skills.ts`, `../validate-docs.ts`, or
  `../verify-examples.ts`).
- `verify-examples` imports shared primitives from `examples.ts` and `markdown.ts`; it never imports from
  `validate-skills.ts`.
- Shared primitives (`markdown.ts`, `skill-contract.ts`) do not depend on feature validators. `examples.ts` depends on
  `markdown.ts` and `skill-contract.ts`; `content-rules.ts` depends on `examples.ts`; `skill-validation.ts` depends on
  `content-rules.ts` and `examples.ts`.
- Tests import pure functions from the module that owns them (for example `validateSkillDir` from
  `scripts/lib/skill-validation.ts`), except `validate-docs.ts` which owns its own validator in one file.

## Common change workflows

### Add or change a skill validation rule

1. Put constants, allowlists, patterns, or source predicates in `scripts/lib/skill-contract.ts`.
2. Put content rules (fences, markers, diagrams, TypeScript safety, deprecated APIs, baselines) in
   `scripts/lib/content-rules.ts`.
3. Put structural checks (frontmatter, required sections, routing tables, references, relative links) in
   `scripts/lib/skill-validation.ts`.
4. Add or update tests in `tests/validate-skills.test.ts` before changing behavior.
5. Run `npx tsx --test tests/validate-skills.test.ts && npm run typecheck`.

### Change example extraction or verification

- Markdown fence parsing lives in `scripts/lib/markdown.ts`; path-labeled segment extraction, baselines, path naming,
  and convention debt live in `scripts/lib/examples.ts`.
- Workspace assembly, strict TypeScript config, tsc diagnostics, and baseline keys live in
  `scripts/lib/example-harness.ts`.
- Tailwind and Next.js fixture runners live in `scripts/lib/example-fixtures.ts`.
- CLI flags, workspace orchestration, `--update-baseline`, and reporting live in `scripts/lib/example-verifier.ts`.
- Keep the checked-in baseline path and JSON schema unchanged; the harness reads
  `scripts/verify-examples-baseline.json`.
- Run `npx tsx --test tests/verify-examples.test.ts tests/tier3.test.ts && npm run verify:examples`.

### Change documentation link validation

Edit `scripts/validate-docs.ts` directly; keep it dependency-free beyond Node built-ins and update
`tests/validate-docs.test.ts`. Run `npx tsx --test tests/validate-docs.test.ts && npm run validate:docs`.

### Add a new script module

- Add one concern per file under `scripts/lib/` with a named exported interface or function set.
- Keep CLI entry files at `scripts/` thin; only bootstrap wiring belongs there.
- Add comments for invariants, ordering constraints, and diagnostic rules; keep helper functions small.
- Update this document and, if boundaries change, `tests/architecture.test.ts`.
- Do not add npm dependencies; validation tooling runs with the existing pinned dev dependencies.

## Testing map

| Test file                       | Covers                                                                    |
| ------------------------------- | ------------------------------------------------------------------------- |
| `tests/validate-skills.test.ts` | Frontmatter, structure, references, content rules, CLI and reports        |
| `tests/validate-docs.test.ts`   | Relative links, anchors, excluded directories, docs CLI behavior          |
| `tests/verify-examples.test.ts` | Extraction, workspaces, baseline behavior, Tailwind/Next/Vitest fixtures  |
| `tests/tier3.test.ts`           | Runtime regression checks and harness fixture behavior                    |
| `tests/architecture.test.ts`    | One-way imports: `lib/` never imports entry files; no validate-skills dep |

## Commands

- `npm test` — all Node tests via `tsx --test tests/*.test.ts`.
- `npm run typecheck` — strict `tsc --noEmit` over `scripts/**/*.ts` and `tests/**/*.ts`.
- `npm run validate` — typecheck, docs links, existing skills, Markdown lint, Prettier check.
- `npm run validate:all` — strict eight-skill manifest, isolation check, docs links, lint, format.
- `npm run verify:examples` — strict TypeScript examples, Vitest test fences, Tailwind and Next.js fixtures.
- `npx tsx scripts/validate-skills.ts --check-links` — opt-in network source status/fragment check.
