# Pull Request

<!-- Fill the sections that apply and delete unused ones; keep this proportional to the PR size. -->

## Summary

<!-- One or two sentences: what changed and why. Link the plan task or issue. -->

- **Task:** <!-- e.g. T04 / N/A -->
- **Type:** <!-- docs / feat / fix / chore / ci / test / refactor -->
- **Scope:** <!-- No production runtime code? Skill docs? Tooling? -->

## Changes

<!-- Group the main changes by area. Call out files reviewers can skip (lockfile, generated output). -->

-
-

## Reviewer guide

<!-- Help reviewers spend time where it matters most. Delete this section for trivial PRs. -->

### Start here

<!-- The 1-3 files a reviewer should read first. -->

1.
2.

### Skip

<!-- Delete items that do not apply. -->

- `pnpm-lock.yaml` when only dependency metadata changed
- Generated files and vendored skills that were not edited

### Suggested review order

| Order | Files                       | Why it matters                                      |
| ----- | --------------------------- | --------------------------------------------------- |
| 1     | `path/to/high-risk-file.md` | Highest-risk claim, boundary, or behavior to verify |
| 2     | `path/to/related-file.md`   | Supporting detail or second risk area               |

**Risk areas to scrutinize:** <!-- e.g. technical claims, version gates, ownership boundaries, security -->

## Skill contract checklist

<!-- Keep only when this PR changes files under skills/. -->

- [ ] Skill frontmatter (`name`, `description`), `**Version:**` line, and required sections are current
- [ ] Route tables link every reference directly; each reference covers one concern
- [ ] File budgets pass per `docs/skill-architecture.md` (enforced by the validator)
- [ ] No reference-to-reference or cross-skill links; optional handoffs name companions and show a fallback
- [ ] Deprecated/experimental APIs appear only in labeled migration or anti-pattern notes
- [ ] Type guidance stays beside its API/workflow (no standalone TypeScript-only reference)
- [ ] Diagrams use Mermaid fenced blocks, not ASCII art
- [ ] `docs/research/` and `docs/research/version-matrix.md` are corrected in this PR if official sources changed

## Validation

<!-- Paste commands and outcomes. If a check is not applicable or was not run, explain why instead of checking it. -->

- [ ] `pnpm test`
- [ ] `pnpm run validate:all` (typecheck, docs links and metadata, strict nine-skill manifest, isolation, lint, format)
- [ ] `pnpm exec tsx tools/validate-skills/index.ts skills/<name>` for changed skills while iterating (optional subset)
- [ ] Example verification procedure completed and recorded in the commit body (code-bearing skill tasks)

```bash
pnpm test
pnpm run validate:all
```

## Repository checks

- [ ] Diff contains only declared scope files (and verified research corrections)
- [ ] Vendored skills in `skills-lock.json`, their `.claude/skills` symlinks, and `skills-lock.json` are untouched;
      declared repo-local `.agents/skills/` or `.claude/skills` changes are in scope
- [ ] No secrets, credentials, tokens, or unrelated changes are included
- [ ] Commits follow Conventional Commits and each task is independently reviewable
- [ ] Relative links resolve and forbidden markers (`TODO:`, `TBD`, `FIXME`, `[PLACEHOLDER]`, `{{...}}`) are absent

## Notes for reviewers

<!-- Trade-offs, decisions/rulings, follow-ups, or intentionally out-of-scope items. -->

- **Compatibility/rollback:** <!-- optional: impact on contributors/consumers and how to revert -->

## Author pre-review checklist

- [ ] PR title follows Conventional Commits and base/head branches are correct
- [ ] PR is scoped to one layer or task; stacked PRs are listed if the work was split
- [ ] Reviewer guide highlights the highest-risk files and skippable generated files
- [ ] Validation results above were run on this exact branch state
