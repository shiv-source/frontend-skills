---
title: Code Review Skill Design
description: Design record for the repository-local code-review skill and its pr-review and branch-review commands.
status: approved
updatedAt: '2027-01-01'
tags:
  - design
  - skills
  - validation
related:
  - docs/skill-architecture.md
  - docs/authoring.md
  - docs/design/index.md
---

# Code Review Skill Design

## Intent

Add a repository-local `code-review` skill plus two thin shared commands: `/pr-review` for open pull requests and
`/branch-review` for the current branch against `main`.

The command source lives under `.agents/commands/` and is symlinked into both harness command directories so OpenCode
and Claude Code expose the same `/pr-review` and `/branch-review` commands from one source. The skill owns one shared
review contract, report template, severity model, and read-only rules; the commands only resolve their target and route
into the skill.

`branch-review` reviews the current branch against `main` and includes committed changes, staged changes, unstaged
changes, and untracked files. `pr-review` reviews the checked-out PR or an explicitly named PR through the GitHub CLI.
Neither command edits files, commits, pushes, or posts review comments unless the user explicitly asks afterward.

Implemented at [.agents/skills/code-review/SKILL.md](../../.agents/skills/code-review/SKILL.md), with canonical commands
at [.agents/commands/pr-review.md](../../.agents/commands/pr-review.md) and
[.agents/commands/branch-review.md](../../.agents/commands/branch-review.md).

## Goals

- Provide one reusable review skill for PR reviews and local branch reviews without duplicating the review rubric.
- Keep `/pr-review` and `/branch-review` as thin shared command templates that pass the target into the skill.
- Use one Markdown report template for both modes, with a single top-level verdict and no duplicated assessment section.
- Make `branch-review` include committed, staged, unstaged, and untracked changes against `main`.
- Require every finding to cite `file:line`, explain why it matters, and include evidence and a concrete fix.
- Require a clear verdict (`Ready to merge? Yes | No | With fixes`), strengths, and a list of declined-to-judge items.
- Run both commands in a dedicated read-only subagent only; the parent session relays the report without reviewing
  inline.
- When a review is judged too large for one reviewer in one pass, split it across **2–5 non-overlapping read-only
  reviewer subagents**, collect their findings, and synthesize one final report.
- Keep the review read-only and report-only by default.
- Stay standalone: the skill works without the global superpowers plugin or another repository skill.

## Non-goals

- Authoring a consumer skill under `skills/` or adding it to `frontend-skills-lock.json`.
- Replacing repository validators, tests, or `pnpm run verify:examples`.
- Automatically fixing findings, committing, opening a PR, or posting GitHub review comments.
- Reviewing vendored skills listed in `skills-lock.json` or their `.claude/skills` symlinks.
- Performing a full security audit or penetration test beyond findings visible in the reviewed diff.

## Anti-goals

The skill fails if it:

- edits or stages files during a review;
- performs the review inline in the parent session instead of delegating to a read-only subagent;
- uses fewer than two or more than five reviewers for a large review, or fails to synthesize one final report;
- posts a GitHub review, comment, or approval without an explicit user request;
- skips uncommitted or untracked files in branch mode;
- gives vague feedback without `file:line` evidence or feedback on files it did not read;
- duplicates the verdict or assessment in multiple report sections;
- marks nitpicks as Critical or rubber-stamps a change without checking it;
- depends on a global skill or plugin to cover the shared cut-off or reporting rules;
- reviews or modifies vendored skill content listed in `skills-lock.json`.

## Constraints

- Repository-local skills live under `.agents/skills/`; `.claude/skills/` holds discovery symlinks following the
  existing `git-workflow` and `frontend-skills-maintainer` pattern. OpenCode discovers `.agents/skills/` directly.
- Canonical Markdown commands live under `.agents/commands/` and use the common subset of OpenCode and Claude Code
  command frontmatter: `description` plus `$ARGUMENTS` in the body. Harness-specific fields stay out of the canonical
  files.
- Per-file symlinks expose the commands in `.opencode/commands/` and `.claude/commands/`; the canonical file is the only
  source of truth. If a harness does not follow file symlinks, stop and report before duplicating command files.
- Commands must not use OpenCode `!` shell blocks because those run outside the agent's tool permission flow and can
  interpolate untrusted arguments.
- Branch mode resolves its base as `main` by default, falling back to `origin/main` when local `main` is missing. An
  explicit base argument overrides the default after validating that it resolves to a commit.
- Branch mode compares the working tree and commits against the merge-base with the resolved base, then reads untracked
  files from `git ls-files --others --exclude-standard`; ignored files are excluded.
- PR mode uses the GitHub CLI (`gh`) to resolve an open PR in the current repository, its base/head OIDs, diff, commits,
  checks, body, and state. If `gh` is unavailable or unauthenticated, it reports the limitation and offers
  `/branch-review` instead of guessing. Findings are based on local files only when `HEAD` matches `headRefOid` and the
  worktree is clean; otherwise the report uses immutable PR objects and records the mismatch as a coverage limit.
- Large-review mode is judgment-based with no fixed file or line threshold. The coordinator splits an oversized review
  into 2–5 non-overlapping read-only reviewer subagents, collects and deduplicates their findings, and synthesizes one
  final report without reviewing inline; missing reviewer coverage is recorded under `Coverage limits`.
- Canonical code-review Markdown under `.agents/skills/` and `.agents/commands/` follows Prettier and
  `markdownlint-cli2` like other maintained Markdown. Docs under `docs/` follow
  [documentation metadata](../metadata.md). Symlink adapters must not be linted or formatted as duplicate sources;
  adjust tool ignores only if needed after verification.
- No `docs/` link or design metadata may point at a file that does not exist yet; implementation links are added only
  after the target files exist.

## Approaches considered

1. **One `code-review` skill plus two thin commands. Chosen.** The skill owns the shared rubric, severity model, report
   template, and read-only rules; target-specific collection lives in two references; commands only resolve their target
   and invoke the skill.
2. **Two separate skills, `pr-review` and `branch-review`.** Rejected: duplicates the shared review contract and
   severity/output rules, and contradicts wanting one code-review skill.
3. **Commands only, with the whole checklist embedded in each command.** Rejected: no reusable review process for
   non-command use and the two command prompts would drift apart.

## Skill structure

```text
.agents/skills/code-review/
  SKILL.md
  references/
    pr-review.md
    branch-review.md
    large-review.md
    review-report-template.md
.claude/skills/code-review -> ../../.agents/skills/code-review
.agents/commands/
  pr-review.md
  branch-review.md
.opencode/commands/
  pr-review.md -> ../../.agents/commands/pr-review.md
  branch-review.md -> ../../.agents/commands/branch-review.md
.claude/commands/
  pr-review.md -> ../../.agents/commands/pr-review.md
  branch-review.md -> ../../.agents/commands/branch-review.md
```

| File                                   | Responsibility                                                                                                             |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `code-review/SKILL.md`                 | Shared review contract, severity definitions, report template routing, read-only rules, route table, and fallback.         |
| `references/pr-review.md`              | Resolve a PR target, collect PR metadata/diff/checks, and review changed files against the PR claims and repository rules. |
| `references/branch-review.md`          | Resolve the base and merge-base, collect committed + staged + unstaged + untracked changes, and review the branch scope.   |
| `references/large-review.md`           | Judgment-based large-review coordination across 2–5 reviewer subagents, including collection, merge, and final synthesis.  |
| `references/review-report-template.md` | Canonical Markdown report template used by both review modes.                                                              |
| `.agents/commands/pr-review.md`        | Canonical thin command template that supplies the optional PR target and routes into PR mode.                              |
| `.agents/commands/branch-review.md`    | Canonical thin command template that supplies the optional base and routes into branch mode.                               |
| `.opencode/commands/*.md`              | OpenCode discovery symlinks to the canonical `.agents/commands/` files.                                                    |
| `.claude/commands/*.md`                | Claude Code discovery symlinks to the canonical `.agents/commands/` files.                                                 |

## Command layout

- Canonical command Markdown lives under `.agents/commands/` and is the only edited source.
- `.opencode/commands/` and `.claude/commands/` contain per-file symlinks to the canonical files, matching the existing
  `.claude/skills/<name>` symlink convention instead of symlinking whole directories.
- Canonical commands use only shared frontmatter (`description`) and shared placeholders (`$ARGUMENTS`), so one file
  works in both harnesses without tool-specific branches.
- If either harness fails to discover a symlinked command, report the failure; do not silently create divergent copies
  unless the user approves separate per-harness command files.

## Report template

`references/review-report-template.md` owns the exact Markdown shape. Required sections, in order:

1. Title plus a top metadata block: `Review mode`, a single `Ready to merge?` verdict, and finding counts.
2. `Summary` — two or three sentences with the verdict rationale.
3. `Scope` — compact table with target, base/head, changes, reviewers, working-tree handling, checks, exclusions, and
   coverage limits.
4. `Strengths` — specific strengths with `file:line` references.
5. `Issues` — grouped as `Critical (Must Fix)`, `Important (Should Fix)`, and `Minor (Nice to Have)`; each finding
   carries `Where`, `Problem`, `Impact`, `Evidence`, and `Fix`; empty groups show `_None._` and findings use `C1`/`I1`/
   `M1` IDs.
6. `Declined to judge` — considered behavior and the reason it was set aside.
7. `Recommendations` — optional non-blocking improvements.
8. `Open questions` — assumptions or author questions; omitted when none.

There is no separate bottom `Assessment` section; the top `Ready to merge?` line and `Summary` carry the verdict and
reasoning once.

## Review contract

- **Read-only:** never edit, stage, commit, switch branches, push, or post review comments during the review.
- **Subagent only:** run the review in a dedicated read-only subagent; the parent session does not perform the review
  inline and only relays the returned report. If no subagent capability is available, stop with a clear message instead
  of reviewing inline.
- **Large review:** when the review is judged too large for one reviewer in one pass, coordinate 2–5 non-overlapping
  read-only reviewer subagents, collect and deduplicate their findings, and synthesize one final report; the parent
  never adds inline findings.
- **Evidence first:** read the changed files and relevant surrounding code, tests, docs, and configuration before
  reporting; every finding cites `file:line`.
- **Scope exclusions:** do not review vendored skills listed in `skills-lock.json`, their `.claude/skills` symlinks, or
  ignored scratch paths such as `.superpowers/`; summarize lockfile-only or generated-file changes without treating
  vendored content as review target.
- **Severity calibration:** Critical for bugs, security issues, data loss, or broken functionality; Important for
  architecture problems, missing features, weak error handling, or test gaps; Minor for polish and style. Do not inflate
  nitpicks.
- **Report shape:** use `references/review-report-template.md` exactly as structured, with one top-level verdict and no
  duplicate assessment section.
- **Honest limits:** use `references/large-review.md` when the review is judged too large for one reviewer in one pass;
  record remaining coverage gaps, and when there are no findings, say so without inventing issues.
- **No automatic follow-up:** fixing findings is a separate task only after the user explicitly asks.

## Command behavior

### `/pr-review [PR]`

1. If an argument is present, treat it as a PR number or URL and verify it with `gh`; otherwise resolve the open PR for
   the current branch.
2. Stop with a clear message when no matching open PR exists, when `gh` is unavailable/unauthenticated, or when the PR
   base/head cannot be read; suggest `/branch-review` instead of creating or guessing a PR.
3. Collect PR title/body, base/head refs, commits, checks/validation evidence, and the resolved PR's diff with
   `gh pr diff "<pr>"`.
4. Review the PR diff against its stated claims and the repository's owner documents, applying the shared contract and
   report template.
5. When judged too large for one reviewer in one pass, coordinate 2–5 non-overlapping reviewer subagents per
   `references/large-review.md` and synthesize one final report.
6. Report only; never post comments or approve the PR unless explicitly asked afterward.

### `/branch-review [base]`

1. If an argument is present, validate it as a commit-ish; otherwise use `main`, falling back to `origin/main`.
2. Resolve the merge-base with `HEAD`; stop clearly if the base cannot be resolved or has no common ancestor.
3. Collect the commit list, `git status --short`, the tracked diff from merge-base to the working tree (covering
   committed, staged, and unstaged changes), and the untracked file list; read untracked files except binary/large ones
   and list skips.
4. Review the combined branch and working-tree change set, explicitly noting any untracked files that affect the review.
5. When judged too large for one reviewer in one pass, coordinate 2–5 non-overlapping reviewer subagents per
   `references/large-review.md` and synthesize one final report.
6. Report only using the shared template; never edit, stage, commit, or push.

## Documentation and validation

- `AGENTS.md`, `README.md`, `docs/index.md`, `docs/skill-architecture.md`, `docs/authoring.md`, and the maintainer
  repository rules document the canonical `.agents/commands/` files, the `.claude/commands/` and `.opencode/commands/`
  symlink adapters, and the lint/format exclusions that keep symlink adapters from being checked as duplicate sources.
- `docs/design/index.md` lists this record as approved, and this record links the implemented skill and canonical
  command files.
- Validation passed with `pnpm run validate` and `pnpm test` (227 tests). Command templates were checked for canonical
  targets, symlink resolution, shared frontmatter, `$ARGUMENTS` placement, subagent-only and large-review wording, and
  absence of `!` shell blocks. Branch review collection was smoke-tested against a temporary repository with committed,
  staged, unstaged, and untracked changes; a live GitHub PR review was not exercised in this workspace.

## Implementation status

- Created the `code-review` skill, its two mode references, the report template, and the `.claude/skills/code-review`
  symlink.
- Created the canonical commands under `.agents/commands/` and the per-file symlinks under `.opencode/commands/` and
  `.claude/commands/`.
- Updated repository map, layout, navigation docs, maintainer rules, and lint/format ignores for symlink adapters.
- Added judgment-based large-review coordination in `references/large-review.md`, routed from the skill and both
  commands, with a `Reviewers` row in the report template.
