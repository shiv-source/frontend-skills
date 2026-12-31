---
name: frontend-skills-maintainer
description:
  Use when maintaining or contributing to the frontend-skills repository itself — editing docs or docs metadata
  frontmatter, changing validators and tooling under tools/, updating the version manifest or research, editing skills/
  content, or choosing the owning document before making repository changes.
---

# Frontend Skills Maintainer

Change the repository through its owner documents. Read the owning document before editing its area; do not duplicate
normative rules in this skill or elsewhere.

## Before editing

1. Confirm the requested scope and read the routed owner document and the existing files you will touch.
2. Check `git status --short` and preserve unrelated user changes.
3. Pick the matching validation checks before making the change; see
   [references/validation.md](references/validation.md).
4. Re-check official sources before changing version-sensitive claims.

## Route the task

| Task                                                                      | Read                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Edit docs Markdown, frontmatter, status values, tags, or related paths    | [docs/metadata.md](../../../docs/metadata.md)                                                                                                                                                                                  |
| Change skill ownership, boundaries, or the authored skill contract        | [docs/skill-architecture.md](../../../docs/skill-architecture.md)                                                                                                                                                              |
| Edit authored skill content, sources, version gates, or examples          | [docs/authoring.md](../../../docs/authoring.md)                                                                                                                                                                                |
| Change validators, the example harness, or tooling layout                 | [docs/scripts.md](../../../docs/scripts.md)                                                                                                                                                                                    |
| Use or change a CLI tool under `tools/`                                   | [docs/tools/index.md](../../../docs/tools/index.md)                                                                                                                                                                            |
| Update package versions, the manifest, or release-watch behavior          | [docs/version-manifest.md](../../../docs/version-manifest.md), [docs/research/version-matrix.md](../../../docs/research/version-matrix.md)                                                                                     |
| Check repository rules, allowed scope, formatting, evidence, or conflicts | [references/repository-rules.md](references/repository-rules.md), [AGENTS.md](../../../AGENTS.md)                                                                                                                              |
| Keep docs in sync or update the Repository map                            | [references/repository-rules.md](references/repository-rules.md), [AGENTS.md](../../../AGENTS.md), [docs/index.md](../../../docs/index.md)                                                                                     |
| Run validation or example verification                                    | [references/validation.md](references/validation.md), [docs/authoring.md](../../../docs/authoring.md)                                                                                                                          |
| Branch, commit, push, open a PR, or create an issue                       | Prefer repo-local `git-workflow` skill; if unavailable, follow [AGENTS.md](../../../AGENTS.md), [.husky/pre-commit](../../../.husky/pre-commit), and [scripts/protect-main-branch.sh](../../../scripts/protect-main-branch.sh) |

Read only the routed document needed for the task.

## Non-negotiables

- Implement only the task's declared scope; do not fold in unrelated changes.
- Do not modify or review vendored skills listed in `skills-lock.json` or their `.claude/skills` symlinks; never edit
  `skills-lock.json`.
- Do not copy rules from an owner document into another file; link to the owner instead.
- Never stage unrelated files, use bulk staging, or push unless explicitly requested.
- Never bypass pre-commit hooks with `--no-verify` or `HUSKY=0`; fix the failing check or create a feature branch.
- Keep docs in sync with code and update the Repository map in `AGENTS.md` whenever files or directories change.
- Report exact validation commands and outcomes; do not claim a check passed without running it.

## Rationalizations

| Excuse                                            | Required response                                                             |
| ------------------------------------------------- | ----------------------------------------------------------------------------- |
| "I'll copy the rule here so it's easier to find." | Link the owner document; do not duplicate normative rules.                    |
| "The change is small, validation can wait."       | Run the matching checks from `references/validation.md` before claiming done. |
| "This unrelated file also needs fixing."          | Leave it alone; stay within the active task's declared scope.                 |
| "`git add .` is faster."                          | Stage only the declared files explicitly.                                     |
| "I can push the branch for convenience."          | Push only when explicitly requested.                                          |
