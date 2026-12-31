---
title: Validation Scripts and Tooling Layout
description:
  TypeScript validator and example harness architecture, entry points, layout, and change workflow under tools/.
status: guide
updatedAt: '2027-01-01'
tags:
  - tooling
  - validation
  - typescript
  - examples
related:
  - docs/tools/index.md
  - docs/skill-architecture.md
  - docs/authoring.md
---

# Validation Scripts and Tooling Layout

Reference for contributors changing the TypeScript validators, example harness, or tests under `tools/`. Per-tool usage
and flags live in the [tool guides](tools/index.md). The skill contract and editorial rules remain owned by
[skill-architecture.md](skill-architecture.md) and [authoring.md](authoring.md).

## Entry points

The documented CLI paths stay stable for pnpm scripts, CI workflows, and docs. Each `tools/<name>/index.ts` is a thin
executable bootstrap; each tool's `cli.ts` owns its CLI orchestration. Tests live in `tools/<tool>/tests/`.

| Entry point                       | Command                                                 | Calls into `tools/`                            |
| --------------------------------- | ------------------------------------------------------- | ---------------------------------------------- |
| `tools/validate-skills/index.ts`  | `pnpm exec tsx tools/validate-skills/index.ts [paths]`  | `validate-skills/cli.ts` → validation/report   |
| `tools/validate-docs/index.ts`    | `pnpm exec tsx tools/validate-docs/index.ts`            | `validate-docs/cli.ts` → docs validator        |
| `tools/version-manifest/index.ts` | `pnpm exec tsx tools/version-manifest/index.ts [flags]` | `version-manifest/cli.ts` → manifest/freshness |
| `tools/verify-examples/index.ts`  | `pnpm exec tsx tools/verify-examples/index.ts`          | `verify-examples/cli.ts` → workspace verifier  |

## Module map

```text
tools/
  architecture.test.ts           # import boundaries + CLI bootstrap smoke guard
  validate-docs/
    index.ts                     # executable bootstrap only
    cli.ts                       # argument check + CLI output
    validator.ts                 # validateDocs orchestrator
    discover.ts                  # Markdown file discovery and exclusions
    markdown.ts                  # relative link + heading anchor parsing
    metadata.ts                  # frontmatter validation, status enums, tags, area mapping
    types.ts                     # docs validation result types
    tests/metadata.test.ts
    tests/validate-docs.test.ts
  validate-skills/
    index.ts                     # executable bootstrap only
    cli.ts                       # runCli orchestration
    args.ts                      # flag parsing + skill path resolution
    manifest.ts                  # skill directory listing + strict manifest check
    execution.ts                 # direct/isolated validation + error reporting
    reporting.ts                 # budget/freshness summaries + link-check dispatch
    skill-contract.ts            # skill manifest, allowlists, budgets, naming, source rules
    markdown.ts                  # frontmatter, headings, Markdown links, relative-link occurrences
    types.ts                     # baseline usage + skill result/option types
    content-rules.ts             # content check orchestrator
    typescript-fences.ts         # TypeScript safety + use-server export checks
    marker-rules.ts              # TODO/TBD/FIXME/placeholder marker rules
    diagram-rules.ts             # ASCII-art diagram rejection
    heading-rules.ts             # vague heading rejection
    example-rules.ts             # path-label + deprecated-API content rules
    example-path.ts              # example path naming conventions
    baseline-rules.ts            # stale baseline entry checks
    skill-validation.ts          # skill directory validation orchestrator
    frontmatter.ts               # frontmatter validation
    structure.ts                 # size, sections, version gate, frontmatter block
    route-table.ts               # route table validation
    skill-file.ts                # SKILL.md structure/routing/link checks
    reference-structure.ts       # reference headings/version/sources placement
    reference-sources.ts         # source dates + URL allowlist
    reference-file.ts            # role-aware reference validation orchestrator
    budget-report.ts             # soft budget warnings
    freshness-report.ts          # access-date freshness summary
    link-check.ts                # opt-in network source check
    reference-files.ts           # shared discovery absolute-path adapter
    tests/                      # frontmatter, structure, sources, code-examples, reference-sets, cli
  verify-examples/
    index.ts                     # executable bootstrap only
    cli.ts                       # runVerifyExamples orchestration
    args.ts                      # CLI flag parsing
    context.ts                   # dependency/baseline/version setup
    records.ts                   # collect runnable example records
    types.ts                     # workspace record/failure types
    workspace.ts                 # temp workspace setup, file/fallback writing, local issues
    workspace-config.ts          # tsconfig + ambient declarations
    typecheck.ts                 # Next typegen, tsc execution, diagnostics attribution
    vitest.ts                    # test fence selection, Vitest execution/failures
    runner.ts                    # workspace/skill verification orchestration
    fixtures.ts                  # Tailwind/Next build fixtures
    optional-fixtures.ts         # fixture orchestration for present skills
    baseline.ts                  # baseline maps, issue collection, update writing
    baseline-keys.ts             # stable baseline keys/sorting
    convention-debt.ts           # unlabeled/deprecated fence debt scanning for baseline comparisons
    report.ts                    # final result/report output
    tests/                      # baseline, integration, ci-workflow, tier3-ssr, tier3-runtime
  version-manifest/
    index.ts                     # executable bootstrap only
    cli.ts                       # validation + --write sync orchestration
    validate.ts                  # schema, semver line, root tooling checks
    deps.ts                      # generated example deps package/lockfile checks
    drift.ts                     # version matrix/authoring/skill drift checks
    report.ts                    # JSON report and checklist formatting
    tests/
  shared/
    cli.ts                       # CliStream, CliOptions, isEntryPoint
    markdown.ts                  # fence scanning (FENCE_RE, extractCodeFences)
    examples.ts                  # example baseline types, loading, and segment extraction
    example-conventions.ts       # path-label/deprecated-API conventions shared by both tools
    skill-references.ts          # flat references and root-level set discovery shared across tools
    version-manifest.ts          # frontend-skills-lock.json types + loader
    package-freshness.ts         # per-line npm freshness analysis
    npm-registry.ts              # npm registry version fetch + timeouts
    release-issues.ts            # freshness-based deduplicated issue planning
    github-issues.ts             # GitHub issue/label client and pagination guards
    tests/
```

`tools/verify-examples/deps/` is generated from `frontend-skills-lock.json`; do not edit it by hand. The architecture
and typecheck scans exclude its installed `node_modules`. See the [version manifest guide](version-manifest.md) for the
manifest fields, lockstep groups, and update workflow.

Every file has one reason to change. Helpers are kept small and focused, with comments explaining non-obvious behavior,
ordering, and diagnostics. Entry files contain only bootstrap wiring.

## Shared code policy

`tools/shared/` contains only primitives genuinely used by multiple tools:

- `cli.ts` — CLI stream/options types and `isEntryPoint`, used by all tools.
- `markdown.ts` — fence scanning (`FENCE_RE`, `extractCodeFences`) shared by `validate-skills` and `verify-examples`.
- `examples.ts` — baseline types/loading and path-labeled segment extraction shared by `validate-skills` and
  `verify-examples`.
- `example-conventions.ts` — path-label, fence-label, and deprecated-API conventions shared by `validate-skills` and
  `verify-examples`.
- `skill-references.ts` — shared discovery for flat `references/*.md` files and root-level reference sets, used by skill
  validation/reporting, version drift, and example convention checks.

Skill-specific contract rules, frontmatter/heading/link parsing, example path naming, validation rules, reports,
workspace orchestration, and fixtures stay inside their owning tool. `validate-docs` owns its doc-specific Markdown
parsing under `validate-docs/markdown.ts` and frontmatter validation under `validate-docs/metadata.ts`.

## Dependency direction

Dependencies flow downward only:

```mermaid
flowchart TD
    entry["tools/*/index.ts bootstraps"]
    cli["tools/*/cli.ts orchestrators"]
    feature["tool feature modules"]
    shared["tools/shared common primitives"]
    node["node:* and yaml"]

    entry --> cli
    cli --> feature
    feature --> shared
    shared --> node
```

Rules enforced by `tools/architecture.test.ts` and review:

- Tool modules may import only their own tool, `tools/shared/`, Node built-ins, and external packages.
- Non-entry tool modules never import another tool's `index.ts`; entry points are composition roots only.
- `verify-examples` imports shared primitives from `tools/shared/`; it never imports from `validate-skills/`.
- `tools/shared/` modules never import from a tool directory.
- Cross-tool dependencies must be promoted to `tools/shared/` only when more than one tool genuinely uses them.
- Tests import pure functions from the owning module (for example `tools/validate-skills/skill-validation.ts`).

## Common change workflows

### Add or change a skill validation rule

1. Put constants, allowlists, patterns, or source predicates in `tools/validate-skills/skill-contract.ts`.
2. Put content rules in their focused module: `typescript-fences.ts`, `marker-rules.ts`, `diagram-rules.ts`,
   `heading-rules.ts`, `example-rules.ts`, `example-path.ts`, or `baseline-rules.ts`.
3. Put structural checks in `frontmatter.ts`, `structure.ts`, `route-table.ts`, `skill-file.ts`,
   `reference-structure.ts`, `reference-sources.ts`, or `reference-file.ts`.
4. Add or update the focused test file under `tools/validate-skills/tests/` (`frontmatter`, `structure`, `sources`,
   `code-examples`, or `cli`) before changing behavior.
5. Run `pnpm exec tsx --test tools/validate-skills/tests/*.test.ts && pnpm run typecheck`.

### Change example extraction or verification

- Markdown fence parsing lives in `tools/shared/markdown.ts`; baseline loading/types and path-labeled segment extraction
  live in `tools/shared/examples.ts`; conventions live in `tools/shared/example-conventions.ts`; debt scanning lives in
  `tools/verify-examples/convention-debt.ts`.
- Workspace setup and file writing live in `tools/verify-examples/workspace.ts`; tsconfig helpers live in
  `workspace-config.ts`; Next typegen/tsc attribution lives in `typecheck.ts`; Vitest handling lives in `vitest.ts`.
- Tailwind/Next fixture runners live in `fixtures.ts`; `optional-fixtures.ts` orchestrates them.
- CLI parsing lives in `args.ts`, setup in `context.ts`, workspace orchestration in `runner.ts`, baselines in
  `baseline.ts`, and final reporting in `report.ts`.
- The canonical checked-in baseline path is `tools/verify-examples/verify-examples-baseline.json`; keep its JSON schema
  unchanged.
- Run `pnpm exec tsx --test tools/verify-examples/tests/*.test.ts`, then `pnpm run verify:examples`.

### Change documentation validation

Edit `tools/validate-docs/validator.ts`, `markdown.ts`, `metadata.ts`, or `discover.ts`; keep dependencies limited to
Node built-ins and the pinned `yaml` dev dependency, and update `tools/validate-docs/tests/validate-docs.test.ts` or
`tools/validate-docs/tests/metadata.test.ts`. Run
`pnpm exec tsx --test tools/validate-docs/tests/*.test.ts && pnpm run validate:docs`.

### Add a new tool module

- Add one concern per file under the owning `tools/<tool>/` directory; keep `index.ts` as bootstrap only.
- Put code in `tools/shared/` only when at least two tools use it; never import a tool from `shared/`.
- Add comments for invariants, ordering constraints, and diagnostic rules; keep helper functions small.
- Update this document and, if boundaries change, `tools/architecture.test.ts`.
- Do not add npm dependencies; validation tooling runs with the existing pinned dev dependencies.

## Testing map

| Test file                                | Covers                                                                  |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| `tools/validate-skills/tests/*.test.ts`  | Frontmatter, structure, sources, code examples, reference sets, CLI     |
| `tools/validate-docs/tests/*.test.ts`    | Links, anchors, frontmatter metadata, status enums, CLI                 |
| `tools/verify-examples/tests/*.test.ts`  | Baseline, integration, reference sets, CI workflow, Tier 3 regressions  |
| `tools/version-manifest/tests/*.test.ts` | Manifest schema, drift (flat and reference sets), CLI, issues, workflow |
| `tools/shared/tests/*.test.ts`           | Skill reference discovery, freshness, registry, issue planning, GitHub  |
| `tools/architecture.test.ts`             | One-way imports, no validate-skills dependency, CLI bootstrap smoke     |

## Commands

- `pnpm test` — all Node tests via `tsx --test tools/*.test.ts tools/*/tests/*.test.ts`.
- `pnpm run typecheck` — strict `tsc --noEmit` over `tools/**/*.ts`.
- `pnpm run validate` — typecheck, docs links and metadata, existing skills, Markdown lint, Prettier check.
- `pnpm run validate:all` — strict nine-skill manifest, isolation check, docs links and metadata, lint, format.
- `pnpm run validate:manifest` — validate the manifest, generated deps, root tooling, drift, and npm freshness; `--text`
  selects the checklist, `--fail-on-outdated` fails on behind packages, `--create-issues` opens issues.
- `pnpm run sync:example-deps` — regenerate `tools/verify-examples/deps/` from the manifest.
- `pnpm run check:releases` — alias for `validate:manifest --text`.
- `pnpm run verify:examples` — strict TypeScript examples, Vitest test fences, Tailwind and Next.js fixtures against
  `tools/verify-examples/deps/node_modules`.
- `pnpm exec tsx tools/validate-skills/index.ts --check-links` — opt-in network source status/fragment check.
