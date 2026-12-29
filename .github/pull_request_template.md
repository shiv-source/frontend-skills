# Pull Request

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

<!-- Help reviewers spend time where it matters most. -->

### Start here

<!-- The 1-3 files a reviewer should read first. -->

1.
2.

### Skip

<!-- Generated, lock, or vendored files that do not need line-by-line review. -->

- `package-lock.json` when only dependency metadata changed

### Suggested review order

| Order | Files | Why it matters |
| ----- | ----- | -------------- |
| 1     |       |                |
| 2     |       |                |

**Risk areas to scrutinize:** <!-- e.g. technical claims, version gates, ownership boundaries, security -->

## Skill contract checklist

<!-- Keep only when this PR changes files under skills/. -->

- [ ] Skill frontmatter (`name`, `description`), `**Version:**` line, and required sections are current
- [ ] Route tables link every reference directly; each reference covers one concern
- [ ] File budgets pass (9,500 characters and 500 lines per file)
- [ ] No reference-to-reference or cross-skill links; optional handoffs name companions and show a fallback
- [ ] Deprecated/experimental APIs appear only in labeled migration or anti-pattern notes
- [ ] Type guidance stays beside its API/workflow (no standalone TypeScript-only reference)
- [ ] Diagrams use Mermaid fenced blocks, not ASCII art
- [ ] `docs/research/` and `docs/research/version-matrix.md` are corrected in this PR if official sources changed

## Validation

<!-- Paste commands and outcomes. Do not check a box you did not run. -->

- [ ] `npm test`
- [ ] `npm run typecheck`
- [ ] `npm run validate` for general changes
- [ ] `npx tsx scripts/validate-skills.ts skills/<name>` for each changed skill
- [ ] `npm run validate:all` (strict eight-skill manifest, isolation, docs links, lint, format)
- [ ] Example verification procedure completed and recorded in the commit body (code-bearing skill tasks)
- [ ] `npm run lint:md` and `npm run format:check` pass

```bash
npm test
npm run typecheck
npm run validate:all
```

## Repository checks

- [ ] Diff contains only declared scope files plus `.plan/PLAN.md` status/plan updates (and verified research
      corrections)
- [ ] `.agents/skills/`, `.claude/skills`, and `skills-lock.json` are untouched
- [ ] No secrets, credentials, tokens, or unrelated changes are included
- [ ] Commits follow Conventional Commits and each task is independently reviewable
- [ ] Relative links resolve and no placeholder or temporary markers remain

## Notes for reviewers

<!-- Trade-offs, decisions/rulings, follow-ups, or intentionally out-of-scope items. -->

## Author pre-review checklist

- [ ] PR title follows Conventional Commits and base/head branches are correct
- [ ] Reviewer guide highlights the highest-risk files and skippable generated files
- [ ] Validation results above were run on this exact branch state
