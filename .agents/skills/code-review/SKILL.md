---
name: code-review
description:
  Use when reviewing a pull request, reviewing a branch or working-tree diff, running /pr-review or /branch-review, or
  performing a read-only code review.
---

# Code Review

Review changes for bugs, regressions, missing tests, and documentation drift without editing files. Read the changed
files, relevant surrounding code, and repository rules before reporting.

## Non-negotiables

- **Read-only:** never edit, stage, commit, switch branches, push, or post review comments during the review.
- **Subagent only:** run the review in a dedicated read-only subagent; the parent session must not review inline and
  only relays the returned report. If the harness cannot spawn a subagent, stop with a clear message and do not fall
  back to an inline review. The subagent reads this skill, the target reference, and the report template, then returns
  the final report. When the review is judged too large for one reviewer in one pass, coordinate **2–5 non-overlapping
  read-only reviewer subagents** and synthesize one final report following
  [references/large-review.md](references/large-review.md).
- **Evidence first:** read the changed files and surrounding context before reporting; every finding cites `file:line`,
  explains why it matters, and includes evidence and a fix.
- **Scope exclusions:** do not review vendored skills listed in `skills-lock.json`, their `.claude/skills` symlinks, or
  ignored scratch paths such as `.superpowers/`; summarize vendored or generated changes without treating them as review
  targets.
- **One report shape:** use [references/review-report-template.md](references/review-report-template.md) exactly,
  including its single top-level `Ready to merge?` verdict and required sections in order.
- **Honest limits:** use [references/large-review.md](references/large-review.md) when the review is judged too large
  for one reviewer in one pass; record any remaining coverage gaps, and when there are no findings, say so without
  inventing issues.
- **No automatic follow-up:** fixing findings is a separate task only after the user explicitly asks.

## Route the task

| Task                                                                | Read                                                       |
| ------------------------------------------------------------------- | ---------------------------------------------------------- |
| Review an open pull request or the current branch's PR              | [references/pr-review.md](references/pr-review.md)         |
| Review the current branch, including committed and uncommitted work | [references/branch-review.md](references/branch-review.md) |
| Coordinate a review judged too large for one reviewer in one pass   | [references/large-review.md](references/large-review.md)   |

Read the target reference, [references/large-review.md](references/large-review.md) when splitting a large review, and
[references/review-report-template.md](references/review-report-template.md) before reporting.

## Severity calibration

- **Critical (Must Fix):** bugs, security issues, data loss, or broken functionality.
- **Important (Should Fix):** architecture problems, missing features, weak error handling, or test gaps.
- **Minor (Nice to Have):** style, optimization opportunities, or documentation polish. Do not inflate nitpicks.

## Standalone fallback

This skill is self-contained and does not require the global superpowers plugin or another repository skill. If target
resolution or evidence collection cannot complete, stop and report the limitation and what remains unreviewed instead of
guessing.
