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

- Discovers root-level Markdown files, `docs/**/*.md`, and `.plan/PLAN.md`.
- Verifies relative link targets exist and `#fragment` anchors resolve to headings.
- Ignores links inside code fences and inline code, and skips excluded directories (`.agents`, `.claude`, `.plans`,
  `node_modules`, `.git`).

## Output and exit codes

- Exit `0`: `Validated N documentation file(s): no issues`
- Exit `1`: errors on stderr in the form `file: [rule] message`, followed by
  `Documentation validation failed with N error(s) in M file(s)`.

```text
Validated 28 documentation file(s): no issues
```

## Files and tests

- Entry: `tools/validate-docs/index.ts`; CLI: `tools/validate-docs/cli.ts`
- Validator: `tools/validate-docs/validator.ts`, `discover.ts`, `markdown.ts`
- Tests: `tools/validate-docs/tests/validate-docs.test.ts`

## Related

- [Documentation index](../index.md)
- [Tool guides](index.md)
