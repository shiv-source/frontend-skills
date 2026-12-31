# validate-docs

Checks relative Markdown links and heading anchors across repository documentation.

## Usage

```bash
pnpm run validate:docs
pnpm exec tsx tools/validate-docs/index.ts
```

### Flags

None. The validator accepts no flags or positional arguments; unknown flags print `Unknown flag: <flag>` and unexpected
arguments print `Unexpected argument: <arg>`, both exiting 1.

## What it checks

- Discovers root-level Markdown files, `docs/**/*.md`, `.plan/PLAN.md`, and the registered
  `.plan/REACT-MIGRATION-PLAN.md` explicitly; other `.plan/` history files are not added implicitly.
- Verifies relative link targets exist and `#fragment` anchors resolve to headings.
- Ignores links inside code fences and inline code, and skips excluded directories (`.agents`, `.claude`, `.plans`,
  `node_modules`, `.git`).

## Output and exit codes

- Exit `0`: `Validated N documentation file(s): no issues`
- Exit `1`: errors on stderr in the form `file: [rule] message`, followed by
  `Documentation validation failed with N error(s) in M file(s)`.

```text
Validated 30 documentation file(s): no issues
```

## Troubleshooting

- **Missing link target:** ensure relative paths are relative to the Markdown file containing the link and point at an
  existing file.
- **Broken `#fragment`:** add or correct the heading; validator anchors come from heading text.
- **Links inside examples:** fenced code blocks and inline code are intentionally ignored.

## Files and tests

- Entry: `tools/validate-docs/index.ts`; CLI: `tools/validate-docs/cli.ts`
- Validator: `tools/validate-docs/validator.ts`, `discover.ts`, `markdown.ts`
- Tests: `tools/validate-docs/tests/validate-docs.test.ts`

## Related

- [Documentation index](../index.md)
- [Tool guides](index.md)
