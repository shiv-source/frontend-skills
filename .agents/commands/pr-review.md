---
description: Review an open pull request
---

# PR Review

Use the repository-local `code-review` skill in PR mode (`.agents/skills/code-review/SKILL.md`, route
`references/pr-review.md`).

Target: $ARGUMENTS

If Target is empty or not supplied, resolve the open pull request for the current branch. Verify an explicit PR number
or URL with `gh`; require an open PR in the current repository. Never create a pull request, post review comments, or
approve it. If no matching open PR exists or `gh` is unavailable or unauthenticated, stop with a clear message and
suggest `/branch-review`.

Run the review in a subagent only; the parent session must not perform the review inline.

Follow the skill's read-only contract, scope exclusions, and report template at
`.agents/skills/code-review/references/review-report-template.md`.
