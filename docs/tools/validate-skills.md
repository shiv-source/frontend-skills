---
title: validate-skills
description:
  'CLI guide for validate-skills: usage, flags, checks, output, exit codes, and tests for the skill validator.'
status: guide
updatedAt: '2027-01-01'
tags:
  - tooling
  - validation
  - skills
  - markdown
related:
  - docs/tools/index.md
  - docs/skill-architecture.md
  - docs/authoring.md
---

# validate-skills

Validates the standalone Agent Skills under `skills/` against the repository skill contract, content rules, source
policy, and optional network link checks.

## Usage

```bash
pnpm run validate:skills
pnpm exec tsx tools/validate-skills/index.ts [paths]
```

Pass one or more skill paths inside `skills/` to validate a subset while iterating:

```bash
pnpm exec tsx tools/validate-skills/index.ts skills/react skills/nextjs
```

### Flags

| Flag            | Effect                                                                                |
| --------------- | ------------------------------------------------------------------------------------- |
| `--require-all` | Require the exact nine expected skill directories.                                    |
| `--isolation`   | Validate each skill in an isolated workspace to catch sibling-file coupling.          |
| `--check-links` | Check source URLs and `#fragment` anchors over the network after offline checks pass. |

Transient network failures during `--check-links` are tolerated. Unknown flags print `Unknown flag: <flag>` to stderr
and exit 1. Paths outside `skills/` are rejected.

## What it checks

- `SKILL.md` YAML frontmatter (`name`, `description`, allowed optional keys) and required sections in order, including
  `**Version:**` and `## Project check`.
- Shared discovery for flat `references/*.md` references and root-level `<major>.<minor>-to-<major>.<minor>/` sets
  containing `index.md` plus flat parts; invalid layouts (missing index, no parts, nested directories, non-Markdown set
  files, unexpected top-level files or directories) fail with the `layout` rule.
- Route tables link every standalone entry (flat reference or set index) exactly once and never link directly to a set
  part; relative links resolve inside the skill and stay limited to routes and set-index-to-own-part links.
- Set indexes link only their own parts, each exactly once, with bare relative paths and no query or fragment; parts and
  flat references contain no relative links.
- File budgets: 9,500-character/500-line hard caps with 8,800-character target warnings. Freshness, budget, and source
  link reporting use every discovered flat and set file, not a separate flat glob.
- Reference, index, and part structure, `## Read this when`, `## Sources`, primary-source allowlist, access dates, and
  freshness summaries.
- TypeScript fence path labels and naming conventions, forbidden markers, deprecated APIs, ASCII diagrams, generic
  headings, and upgrade-path cues.
- Configurable known-failure baseline debt from `tools/verify-examples/verify-examples-baseline.json`.

## Output and exit codes

- Exit `0`: `Validated N skill(s): no issues` (plus budget target warnings and freshness summary when present).
- Exit `1`: validation errors printed to stderr with file/rule details and a failure summary.

```text
Freshness: 121/121 reference(s) dated; 0 stale (>180 days)
Validated 9 skill(s): no issues
```

## Troubleshooting

- **Budget target warning:** non-failing; tighten the reference or split it into focused files before exceeding the
  9,500-character/500-line hard cap.
- **Stale baseline entry:** remove or refresh `tools/verify-examples/verify-examples-baseline.json` with
  `pnpm exec tsx tools/verify-examples/index.ts --update-baseline`.
- **Network link failures:** rerun with `--check-links`; transient 403/429/5xx responses are reported as warnings and
  tolerated.

## Files and tests

- Entry: `tools/validate-skills/index.ts`; CLI: `tools/validate-skills/cli.ts`
- Rules and validation modules: `tools/validate-skills/`
- Tests: `tools/validate-skills/tests/*.test.ts` (split by concern)

## Related

- [Authoring guide](../authoring.md)
- [Tool guides](index.md)
