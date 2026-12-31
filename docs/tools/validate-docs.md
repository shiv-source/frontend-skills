---
title: validate-docs
description:
  'CLI guide for validate-docs: usage, checks, output, exit codes, and tests for the relative link, anchor, and metadata
  validator.'
status: guide
updatedAt: '2027-01-01'
tags:
  - tooling
  - validation
  - markdown
  - links
related:
  - docs/tools/index.md
  - docs/scripts.md
---

# validate-docs

Checks relative Markdown links, heading anchors, and YAML frontmatter metadata across repository documentation.

## Usage

```bash
pnpm run validate:docs
pnpm exec tsx tools/validate-docs/index.ts
```

### Flags

None. The validator accepts no flags or positional arguments; unknown flags print `Unknown flag: <flag>` and unexpected
arguments print `Unexpected argument: <arg>`, both exiting 1.

## What it checks

- Discovers root-level Markdown files and `docs/**/*.md`.
- Verifies relative link targets exist and `#fragment` anchors resolve to headings.
- Validates YAML frontmatter on every `docs/**/*.md` file: required and allowed fields, `title`/H1 match, per-directory
  `status` enum, quoted ISO dates, tag vocabulary and count, and resolving `related` paths.
- Ignores links inside code fences and inline code, and skips excluded directories (`.agents`, `.claude`,
  `node_modules`, `.git`).

## Output and exit codes

- Exit `0`: `Validated N documentation file(s): no issues`
- Exit `1`: errors on stderr in the form `file: [rule] message`, followed by
  `Documentation validation failed with N error(s) in M file(s)`.

```text
Validated N documentation file(s): no issues
```

## Troubleshooting

- **Missing link target:** ensure relative paths are relative to the Markdown file containing the link and point at an
  existing file.
- **Broken `#fragment`:** add or correct the heading; validator anchors come from heading text.
- **Links inside examples:** fenced code blocks and inline code are intentionally ignored.
- **Metadata error:** fix the reported frontmatter field, status enum, quoted date, tag, or `related` path according to
  [Documentation metadata](../metadata.md).
- **Broken `related` path:** use repo-root-relative paths such as `docs/authoring.md` and point at an existing file.

## Files and tests

- Entry: `tools/validate-docs/index.ts`; CLI: `tools/validate-docs/cli.ts`
- Validator: `tools/validate-docs/validator.ts`, `discover.ts`, `markdown.ts`
- Metadata validation: `tools/validate-docs/metadata.ts` (status enums, tag vocabulary, frontmatter checks)
- Tests: `tools/validate-docs/tests/validate-docs.test.ts`, `tools/validate-docs/tests/metadata.test.ts`

## Related

- [Documentation index](../index.md)
- [Tool guides](index.md)
