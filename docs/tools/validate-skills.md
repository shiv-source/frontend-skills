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

| Flag            | Effect                                                                                                                                         |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `--require-all` | Requires the exact eight expected skill directories; fails on missing or unexpected skills.                                                    |
| `--isolation`   | Validates each skill in an isolated copy workspace to catch accidental dependencies on sibling files.                                          |
| `--check-links` | After offline validation passes, checks source URLs over the network, including `#fragment` anchors. Transient network failures are tolerated. |

Unknown flags print `Unknown flag: <flag>` to stderr and exit 1. Paths outside `skills/` are rejected.

## What it checks

- `SKILL.md` YAML frontmatter (`name`, `description`, allowed optional keys) and required sections in order, including
  `**Version:**` and `## Project check`.
- Route tables link every reference exactly once and keep relative links inside the skill.
- File budgets: 9,500-character/500-line hard caps with 8,800-character target warnings.
- Reference structure, `## Read this when`, `## Sources`, primary-source allowlist, access dates, and freshness
  summaries.
- TypeScript fence path labels and naming conventions, forbidden markers, deprecated APIs, ASCII diagrams, generic
  headings, and upgrade-path cues.
- Configurable known-failure baseline debt from `tools/verify-examples/verify-examples-baseline.json`.

## Output and exit codes

- Exit `0`: `Validated N skill(s): no issues` (plus budget target warnings and freshness summary when present).
- Exit `1`: validation errors printed to stderr with file/rule details and a failure summary.

```text
Freshness: 89/89 reference(s) dated; 0 stale (>180 days)
Validated 8 skill(s): no issues
```

## Files and tests

- Entry: `tools/validate-skills/index.ts`; CLI: `tools/validate-skills/cli.ts`
- Rules and validation modules: `tools/validate-skills/`
- Tests: `tools/validate-skills/tests/*.test.ts` (split by concern)

## Related

- [Authoring guide](../authoring.md)
- [Tool guides](index.md)
