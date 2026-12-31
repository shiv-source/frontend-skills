# Large Review Coordination

## Read this when

Use when a review target is judged too large for one reviewer to cover in a single pass. The decision is judgment-based;
there is no fixed file or line threshold.

## Decide and partition

- The coordinator judges whether one read-only reviewer can cover the full scope with evidence, based on diff breadth,
  independent areas, required review depth, and any reviewer-reported coverage gaps.
- When too large, split the review across **2–5 non-overlapping read-only reviewer subagents**: never fewer than two in
  large-review mode, never more than five.
- Assign every in-scope changed file to exactly one reviewer, grouping by subsystem, directory, or explicit file list.
  Keep vendored and ignored paths out of scope, and record binary/large or skipped files under `Coverage limits`.
- If the scope cannot be covered within five reviewers, record the uncovered areas under `Coverage limits` rather than
  exceeding five reviewers or falling back to an inline review.
- The coordinator must not review code inline; it may collect target evidence and partition scopes.

## Dispatch reviewers

- Give each reviewer the skill path, the target reference, the report template, target/base/head evidence, its exact
  non-overlapping scope, and the shared exclusions and severity rules.
- Each reviewer is read-only, reviews only its assigned scope, does not dispatch further subagents, and returns a
  fragment containing reviewed files, Strengths, Issues with `Where`/`Problem`/`Impact`/`Evidence`/`Fix`, Declined to
  judge, and Coverage limits.
- If a reviewer fails or returns no usable report, retry once or record its entire scope under `Coverage limits`. Never
  replace missing coverage with inline parent review.

## Collect and synthesize

- Wait for all reviewers, then deduplicate findings by `file:line` or root cause, merging evidence and keeping the
  highest justified severity when duplicate findings conflict.
- Combine strengths and declined items, remove duplicates, and aggregate coverage limits and exclusions.
- Compute the final finding counts and single top `Ready to merge?` verdict from the merged Critical, Important, and
  Minor issues. Produce one final report with [review-report-template.md](review-report-template.md), filling the Scope
  `Reviewers` row with the reviewer count and scopes (for example `3 subagents: docs/, tools/, skills/`).
- The parent session only merges and formats the returned findings; it must not add new inline findings. Report only;
  never edit, stage, commit, reset, switch branches, push, or post review comments.
