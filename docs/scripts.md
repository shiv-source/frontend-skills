# Validation Scripts and Tooling Layout

Reference for contributors changing the TypeScript validators, example harness, or tests under `tools/`. The skill
contract and editorial rules remain owned by [skill-architecture.md](skill-architecture.md) and
[authoring.md](authoring.md).

## Entry points

The three documented CLI paths stay stable for npm scripts, CI workflows, and docs. `tools/validate-skills/index.ts` and
`tools/verify-examples/index.ts` are thin executable bootstraps; `tools/validate-docs/index.ts` is a self-contained
validator and CLI. Tests import pure functions from the owning modules under `tools/`, except documentation validation
which stays in `tools/validate-docs/index.ts`.

| Entry point                      | Command                                          | Calls into `tools/`                                 |
| -------------------------------- | ------------------------------------------------ | --------------------------------------------------- |
| `tools/validate-skills/index.ts` | `npx tsx tools/validate-skills/index.ts [paths]` | `validate-skills/cli.ts` → validation, reports      |
| `tools/validate-docs/index.ts`   | `npx tsx tools/validate-docs/index.ts`           | Self-contained document link/anchors validator      |
| `tools/verify-examples/index.ts` | `npx tsx tools/verify-examples/index.ts`         | `verify-examples/cli.ts` → harness, fixtures        |
| `tools/validate-skills/cli.ts`   | Invoked through `tools/validate-skills/index.ts` | Skill CLI flags, manifest, isolation, reports       |
| `tools/verify-examples/cli.ts`   | Invoked through `tools/verify-examples/index.ts` | Example workspace orchestration and baseline output |

`tools/validate-docs/index.ts` intentionally stays a single file: it validates one concern (relative Markdown links and
heading anchors) and has no shared tooling dependency. Do not split it into a wrapper plus separate modules unless it
grows a second responsibility.

## Module map

```text
tools/
  validate-docs/
    index.ts              # docs link/anchor validator and CLI
  validate-skills/
    index.ts              # executable bootstrap only
    cli.ts                # skill CLI parsing, manifest, isolation, validation orchestration
    skill-contract.ts     # skill manifest, allowlists, budgets, naming regexes, deprecated APIs
    content-rules.ts      # markers, diagrams, TS safety, deprecated APIs, stale baseline
    skill-validation.ts   # frontmatter, structure, routing, links, skill directory checks
    skill-reports.ts      # budget targets, source freshness, opt-in network link checks
  verify-examples/
    index.ts              # executable bootstrap only
    cli.ts                # example CLI args, workspace orchestration, baseline reporting
    harness.ts            # records, workspace files, tsconfig, tsc error parsing, keys
    fixtures.ts           # Tailwind compile and Next.js minimal build fixtures
  shared/
    cli.ts                # CliStream, CliOptions, isEntryPoint
    markdown.ts           # fences, frontmatter, links, headings, relative links
    examples.ts           # example baselines, segments, path conventions, convention debt
```

Every `tools/` file has one reason to change. Helpers are kept small and focused, with comments explaining non-obvious
behavior, ordering, and diagnostics. Entry files contain only bootstrap wiring.

## Dependency direction

Dependencies flow downward only:

```mermaid
flowchart TD
    entry["tools/*/index.ts bootstraps and tool CLIs"]
    feature["validate-skills: content-rules, skill-validation, skill-reports; verify-examples: cli"]
    harness["verify-examples: harness, fixtures"]
    shared["shared: markdown, skill-contract, examples, cli"]
    node["node:* and yaml"]

    entry --> feature
    feature --> harness
    feature --> shared
    harness --> shared
    shared --> node
```

Rules enforced by `tools/architecture.test.ts` and review:

- A non-entry tool module never imports another tool's `index.ts`; entry points are composition roots only.
- `verify-examples` imports shared primitives from `tools/shared/`; it never imports from `validate-skills/`.
- `tools/shared/markdown.ts` and `tools/shared/cli.ts` have no domain dependencies. `tools/shared/examples.ts` depends
  on `markdown.ts` and `skill-contract.ts`.
- `validate-skills` feature modules depend on `tools/shared/` and `content-rules.ts`; `skill-validation.ts` composes
  `content-rules.ts` and shared primitives.
- Tests import pure functions from the owning module (for example `tools/validate-skills/skill-validation.ts`).
- `tools/validate-docs/index.ts` stays self-contained and imports only Node built-ins.

## Common change workflows

### Add or change a skill validation rule

1. Put constants, allowlists, patterns, or source predicates in `tools/validate-skills/skill-contract.ts`.
2. Put content rules (fences, markers, diagrams, TypeScript safety, deprecated APIs, baselines) in
   `tools/validate-skills/content-rules.ts`.
3. Put structural checks (frontmatter, required sections, routing tables, references, relative links) in
   `tools/validate-skills/skill-validation.ts`.
4. Add or update tests in `tools/validate-skills/tests/validate-skills.test.ts` before changing behavior.
5. Run `npx tsx --test tools/validate-skills/tests/validate-skills.test.ts && npm run typecheck`.

### Change example extraction or verification

- Markdown fence parsing lives in `tools/shared/markdown.ts`; path-labeled segment extraction, baselines, path naming,
  and convention debt live in `tools/shared/examples.ts`.
- Workspace assembly, strict TypeScript config, tsc diagnostics, and baseline keys live in
  `tools/verify-examples/harness.ts`.
- Tailwind and Next.js fixture runners live in `tools/verify-examples/fixtures.ts`.
- CLI flags, workspace orchestration, `--update-baseline`, and reporting live in `tools/verify-examples/cli.ts`.
- Keep the checked-in baseline path and JSON schema unchanged; the harness reads
  `tools/verify-examples/verify-examples-baseline.json`.
- Run `npx tsx --test tools/verify-examples/tests/verify-examples.test.ts` and
  `npx tsx --test tools/verify-examples/tests/tier3.test.ts`, then `npm run verify:examples`.

### Change documentation link validation

Edit `tools/validate-docs/index.ts` directly; keep it dependency-free beyond Node built-ins and update
`tools/validate-docs/tests/validate-docs.test.ts`. Run
`npx tsx --test tools/validate-docs/tests/validate-docs.test.ts && npm run validate:docs`.

### Add a new tool module

- Add one concern per file under the owning `tools/<tool>/` directory or `tools/shared/` with a named exported interface
  or function set.
- Keep CLI entry files at `tools/<tool>/index.ts` thin; only bootstrap wiring belongs there.
- Add comments for invariants, ordering constraints, and diagnostic rules; keep helper functions small.
- Update this document and, if boundaries change, `tools/architecture.test.ts`.
- Do not add npm dependencies; validation tooling runs with the existing pinned dev dependencies.

## Testing map

| Test file                                             | Covers                                                                   |
| ----------------------------------------------------- | ------------------------------------------------------------------------ |
| `tools/validate-skills/tests/validate-skills.test.ts` | Frontmatter, structure, references, content rules, CLI and reports       |
| `tools/validate-docs/tests/validate-docs.test.ts`     | Relative links, anchors, excluded directories, docs CLI behavior         |
| `tools/verify-examples/tests/verify-examples.test.ts` | Extraction, workspaces, baseline behavior, Tailwind/Next/Vitest fixtures |
| `tools/verify-examples/tests/tier3.test.ts`           | Runtime regression checks and harness fixture behavior                   |
| `tools/architecture.test.ts`                          | One-way imports, no validate-skills dependency, CLI bootstrap smoke      |

## Commands

- `npm test` — all Node tests via `tsx --test tools/*.test.ts tools/*/tests/*.test.ts`.
- `npm run typecheck` — strict `tsc --noEmit` over `tools/**/*.ts`.
- `npm run validate` — typecheck, docs links, existing skills, Markdown lint, Prettier check.
- `npm run validate:all` — strict eight-skill manifest, isolation check, docs links, lint, format.
- `npm run verify:examples` — strict TypeScript examples, Vitest test fences, Tailwind and Next.js fixtures.
- `npx tsx tools/validate-skills/index.ts --check-links` — opt-in network source status/fragment check.
