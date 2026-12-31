# Pull Request Review

## Read this when

Use when the review target is an open pull request, including `/pr-review`.

## Resolve the PR

- Resolve repository identity with `gh repo view --json nameWithOwner` and use the current repository for all `gh`
  calls.
- With an argument, treat it as a PR number or URL and read
  `gh pr view "<pr>" --json number,state,url,title,body,baseRefName,baseRefOid,headRefName,headRefOid,commits,statusCheckRollup`.
  Require `state` to be `OPEN` and the PR to belong to the current repository; stop clearly on closed, merged, non-open,
  or cross-repository targets.
- Without an argument, resolve one open PR for the current branch in the current repository; require exactly one match.
- Stop with a clear message when no matching open PR exists, when `gh` is unavailable or unauthenticated, or when the PR
  base/head OIDs cannot be read. Suggest `/branch-review` instead of creating or guessing a PR.
- Never create a PR, post a review, add comments, or approve the PR unless the user explicitly asks after the report.

## Collect evidence

- Record the PR URL and `baseRefOid` ... `headRefOid` in the report Scope.
- Read PR title, body, base/head refs, commits, checks/validation evidence, and the resolved PR's diff with
  `gh pr diff "<pr>"`.
- Compare `git rev-parse HEAD` with `headRefOid` and inspect `git status --short` for staged, unstaged, and untracked
  changes.
- Read local changed files and surrounding code only when the checkout matches `headRefOid` and the worktree is clean.
  If `HEAD` differs or the worktree is dirty, do not base findings on local files; review immutable PR diff/objects and
  state the mismatch as a coverage limit.
- Check PR claims and validation statements against the diff, observed checks, and repository rules; never tick or trust
  a check that was not run or observed.

## Review and report

- Apply the shared contract in [../SKILL.md](../SKILL.md), including exclusions, severity calibration, and standalone
  fallback.
- If the scope is judged too large for one reviewer in one pass, follow [large-review.md](large-review.md) to coordinate
  2–5 non-overlapping read-only reviewer subagents and synthesize the final report.
- Produce the report using [review-report-template.md](review-report-template.md) with `Review mode` set to `PR review`.
- Report only; leave the working tree and GitHub state unchanged.
