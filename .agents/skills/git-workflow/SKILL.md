---
name: git-workflow
description:
  Use when starting or continuing state-changing Git work in this repository, including creating branches, committing,
  pushing, or opening pull requests.
---

# Git Workflow

Every change starts from up-to-date `main` on a descriptively named branch, lands as a Conventional Commit with a real
body, and is pushed only when explicitly requested. `main` is never pushed.

## Route the task

| Task                                                      | Read                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------ |
| Start or continue a branch from `main`                    | [references/branching.md](references/branching.md)           |
| Stage or commit; amend a local commit                     | [references/commits.md](references/commits.md)               |
| Push a branch; force-push a feature branch                | [references/push.md](references/push.md)                     |
| Create/update a PR, fill the template, refresh an open PR | [references/pull-requests.md](references/pull-requests.md)   |
| Create a GitHub issue (only when requested)               | [references/issue-creation.md](references/issue-creation.md) |

Read only the references needed for the task; read the routed reference before acting.

## Non-negotiable rules

- **Never push `main`**: no `HEAD:main`, `refs/heads/main`, `--all`, `--mirror`, or force-pushing `main`.
- **Start new work from `origin/main`** on a clean tree after `git fetch --prune origin`; never branch from the current
  feature branch. Continue the current task's branch only if its name passes `valid_branch`.
- **Branch format:** `<type>/<kebab-case-summary>`, lower-case kebab, 2–5 words, at most 50 characters.
- **Commit contract:** `<type>[(scope)][!]: <imperative lowercase summary>` (no period, ≤72 chars) + required body
  explaining what and why + real `Validation:` line + applicable footers. Breaking changes need `!` and/or
  `BREAKING CHANGE:`.
- **Stage explicit files only**; never `git add -A/--all/-u/.`, wildcards, or `git commit -a/--all`.
- **Push only when explicitly requested**, only the current valid feature branch via `HEAD:refs/heads/<branch>`.
  Force-push only an explicitly requested feature branch with `--force-with-lease`; never plain `--force`.
- **Amend/rebase only when explicitly requested**; never rewrite `main`; check pushed state before amend.
- **PRs only when requested:** current `.github/pull_request_template.md`, Conventional title, base `main`, feature
  branch head; after every push to an open PR branch update its body/title; if `gh` fails, do not claim it updated.
- **Issues:** create only when explicitly requested after duplicate search; apply verified type/priority labels when
  present; never invent labels or numbers; `Refs #N` for partial work, `Closes #N` only when fully resolved; do not
  claim closure before merge to the default branch.

## Branch guard

Canonical guard (references repeat it inline so every snippet is self-contained):

```bash
valid_branch() {
  local branch="$1"
  [[ "$branch" =~ ^(feat|fix|docs|refactor|test|chore|ci|build|perf|style|revert)/[a-z0-9]+(-[a-z0-9]+){1,4}$ ]] &&
    (( ${#branch} <= 50 ))
}
```

## Rationalizations

| Excuse                                                    | Required response                                                                                   |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| "It's a one-line fix; commit on `main` and push it."      | Create a branch from `origin/main`; push only that branch; never commit or push `main`.             |
| "We're already on a feature branch; branch from here."    | Only continue it if it owns the task and passes `valid_branch`; new work starts from `origin/main`. |
| "The message `update` is obvious; write the body later."  | Write a Conventional Commit header and body now.                                                    |
| "`git add -A`/`-u` is faster; stage everything."          | Stage only declared files; leave unrelated changes untouched.                                       |
| "Force-push `main` or use `--all` just this once."        | Refuse; `main` is never pushed and `--all`/`--mirror` are forbidden.                                |
| "The PR template is too long; a short summary is enough." | Use the current template; keep applicable sections; do not tick unrun boxes.                        |
| "Fetch failed; I'll branch from local `main`."            | Stop and report; do not guess from stale state.                                                     |
| "I'll update the PR later; a comment is enough."          | Update the PR description immediately after pushing to its branch.                                  |
| "I'll file an issue for this too."                        | Create an issue only when explicitly requested; otherwise report the idea.                          |
| "Issue #N looked right; close it now."                    | Verify the real number; use `Closes` only when fully resolved; never claim closure before merge.    |
| "I'll use `priority: P1` without checking labels."        | Use only exact verified labels; if the priority label is missing, ask; never invent labels.         |

Red flags: "just this once", "we're in a hurry", "the user explicitly asked for main" (still never), "stage everything",
"force it", "skip the body", "template overkill", and "update the PR later".
