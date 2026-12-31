# Branch Review

## Read this when

Use when the review target is the current branch or working tree against a base branch, including `/branch-review`.

## Resolve the base

- With an argument, validate it with `git rev-parse --verify "<base>^{commit}"` and record the resulting commit SHA as
  `<base-sha>`.
- Without an argument, resolve `main` to a commit SHA; if local `main` is missing, resolve `origin/main`; record it as
  `<base-sha>`.
- Resolve the merge-base with `git merge-base HEAD "<base-sha>"`, and use the quoted `<base-sha>` in all later commands.
  Stop clearly when the base does not resolve to a commit or shares no merge-base with `HEAD`.

## Collect scope

The review scope includes both committed and uncommitted work against the merge-base:

- List commits with `git log --oneline "<merge-base>"..HEAD`.
- Record working-tree state with `git status --short`, distinguishing staged, unstaged, and untracked paths.
- Read the tracked diff from the merge-base to the working tree with `git diff "<merge-base>"`; this covers committed,
  staged, and unstaged changes for tracked files.
- List untracked files with `git ls-files --others --exclude-standard` and read all of them except binaries or files too
  large to inspect; list skipped paths under `Exclusions` or `Coverage limits`. Ignored files are not in scope.
- Skip vendored skills listed in `skills-lock.json`, their `.claude/skills` symlinks, and ignored scratch paths such as
  `.superpowers/`.

## Review and report

- Review the combined branch and working-tree change set, explicitly noting untracked files that affect the review.
- Apply the shared contract in [../SKILL.md](../SKILL.md), including exclusions, severity calibration, and standalone
  fallback.
- If the scope is judged too large for one reviewer in one pass, follow [large-review.md](large-review.md) to coordinate
  2–5 non-overlapping read-only reviewer subagents and synthesize the final report.
- Produce the report using [review-report-template.md](review-report-template.md) with `Review mode` set to
  `Branch review`.
- Report only; never edit, stage, commit, reset, switch branches, or push.
