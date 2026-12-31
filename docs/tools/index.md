---
title: Tool Guides
description: Reference index of CLI guides for the tools under tools/.
status: guide
updatedAt: '2027-01-01'
tags:
  - index
  - navigation
  - tooling
related:
  - docs/authoring.md
  - docs/scripts.md
  - docs/version-manifest.md
---

# Tool Guides

Reference guides for the command-line tools under `tools/`. Each tool has a thin `index.ts` entry point, a `cli.ts`
orchestrator, focused modules, and co-located tests.

| Tool                                                               | Command                                                     | Guide                                   |
| ------------------------------------------------------------------ | ----------------------------------------------------------- | --------------------------------------- |
| Skill validator                                                    | `pnpm run validate:skills`                                  | [validate-skills](validate-skills.md)   |
| Documentation link validator                                       | `pnpm run validate:docs`                                    | [validate-docs](validate-docs.md)       |
| Version manifest validator, freshness, issues, and dependency sync | `pnpm run validate:manifest` / `pnpm run sync:example-deps` | [version-manifest](version-manifest.md) |
| Example verification harness                                       | `pnpm run verify:examples`                                  | [verify-examples](verify-examples.md)   |

`pnpm run check:releases` is kept as a thin alias for `validate:manifest --text`.

For repository validation workflow and commands, see the [authoring guide](../authoring.md) and
[tooling layout](../scripts.md). For the manifest format itself, see the
[version manifest guide](../version-manifest.md).

## Running tools directly

All tools can be invoked through their pnpm scripts or directly with `tsx`:

```bash
pnpm exec tsx tools/validate-skills/index.ts skills/react
pnpm exec tsx tools/validate-docs/index.ts
pnpm exec tsx tools/version-manifest/index.ts
pnpm exec tsx tools/verify-examples/index.ts
```

Run `pnpm install --frozen-lockfile` first so both repository tooling and the generated example dependency workspace are
installed. Typical local sequence:

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm run validate:all
pnpm run verify:examples
```

## Shared tool modules

Reusable primitives live in `tools/shared/`:

- `cli.ts` — `CliOptions`, `CliStream`, and `isEntryPoint`
- `json.ts` — `JsonObject` type and `isJsonObject` guard for unknown JSON data
- `markdown.ts` — fenced-code extraction
- `examples.ts` — example baseline loading, hashing, and path-labeled segment extraction
- `example-conventions.ts` — shared example path and deprecated-API conventions
- `skill-references.ts` — shared flat-reference and root-level reference-set discovery
- `version-manifest.ts` — typed `frontend-skills-lock.json` loader and normalized packages
- `package-freshness.ts` — per-line npm freshness analysis
- `npm-registry.ts` — npm version fetch and request timeouts
- `release-issues.ts` — freshness-based issue planning and Markdown tables
- `github-issues.ts` — paginated, origin-checked GitHub issue client

Tools never import another tool directory; shared code is promoted to `tools/shared/` instead. The import boundaries are
enforced by `tools/architecture.test.ts`.
