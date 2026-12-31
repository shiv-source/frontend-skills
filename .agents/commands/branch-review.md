---
description: Review the current branch against main
---

# Branch Review

Use the repository-local `code-review` skill in branch mode (`.agents/skills/code-review/SKILL.md`, route
`references/branch-review.md`).

Base: $ARGUMENTS

If Base is empty or not supplied, use `main`, falling back to `origin/main` when local `main` is missing. If Base does
not resolve to a commit or has no merge-base with `HEAD`, stop with a clear message.

Review committed changes since the merge-base plus staged, unstaged, and untracked changes against that base. Never
edit, stage, commit, reset, switch branches, or push. Follow the skill's read-only contract, scope exclusions, and
report template at `.agents/skills/code-review/references/review-report-template.md`.

Run the review in a subagent only; the parent session must not perform the review inline. If the review is judged too
large for one reviewer in one pass, split it across 2–5 non-overlapping read-only reviewer subagents, collect their
findings, and synthesize one final report using the large-review rules in the skill.
