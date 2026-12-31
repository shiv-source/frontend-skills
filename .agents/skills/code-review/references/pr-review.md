# Pull Request Review

## Read this when

Use when the review target is an open pull request, including `/pr-review`.

## Resolve the PR

- With an argument, treat it as a PR number or URL and verify it with `gh`.
- Without an argument, resolve the open PR for the current branch with `gh`; require one matching open PR.
- Stop with a clear message when no matching open PR exists, when `gh` is unavailable or unauthenticated, or when the PR
  base/head cannot be read. Suggest `/branch-review` instead of creating or guessing a PR.
- Never create a PR, post a review, add comments, or approve the PR unless the user explicitly asks after the report.

## Collect evidence

- Read PR title, body, base/head refs, commits, checks/validation evidence, and `gh pr diff`.
- Verify the checked-out branch matches the PR head; if it does not, state the mismatch as a coverage limit.
- Read the changed files and relevant surrounding code, tests, docs, and configuration.
- Check PR claims and validation statements against the diff, observed checks, and repository rules; never tick or trust
  a check that was not run or observed.

## Review and report

- Apply the shared contract in [../SKILL.md](../SKILL.md), including exclusions, severity calibration, and standalone
  fallback.
- Produce the report using [review-report-template.md](review-report-template.md) with `Review mode` set to `PR review`.
- Report only; leave the working tree and GitHub state unchanged.
