# Push

## Read this when

Use when pushing commits, deciding whether a push is allowed, or handling a force-push request.

## Rules

- Push only when explicitly requested, or when an explicit PR creation request requires pushing its feature branch; push
  only the current valid feature branch.
- Never push `main`: no `git push origin main`, `HEAD:main`, `refs/heads/main`, `--all`, `--mirror`, or force-pushing
  `main`.
- **Asked to push `main`:** never run a command targeting `main`. If on a valid feature branch, explain that `main` is
  not pushed and stop; push that feature branch only after the user confirms. If on `main`, if the tree is dirty, or if
  local `main` has commits not on `origin/main`, run no push and stop and ask; never create a branch, reset,
  cherry-pick, or force as a substitute.
- **Asked for `--all`, `--mirror`, or a force-push that includes `main`:** run no push command, even to another branch.
  Explain that `main` is never pushed, then offer a guarded feature-branch push and wait for the user to confirm.
- Force-push only an explicitly requested feature branch, only with `--force-with-lease`; never plain `--force`.
- After pushing to a branch with an open PR, refresh that PR using the combined push + PR route in `SKILL.md`; if `gh`
  fails, do not claim it was updated.

## Guarded push from a feature branch

```bash
branch="$(.agents/skills/git-workflow/scripts/require-feature-branch.sh)" || exit 1
git push -u origin "HEAD:refs/heads/$branch" ||
  { echo "Push failed; do not claim pushed" >&2; exit 1; }
```

## Explicit feature-branch force-push only

```bash
branch="$(.agents/skills/git-workflow/scripts/require-feature-branch.sh)" || exit 1
git push --force-with-lease origin "HEAD:refs/heads/$branch" ||
  { echo "Force-push failed; do not claim pushed" >&2; exit 1; }
```

Never use `--all`, `--mirror`, plain `--force`, or any refspec targeting `main`.

## Validation

- The push command names the current feature branch via an explicit refspec and never targets `main`.
- A request targeting `main` never pushes `main`; any redirect to a feature branch waits for user confirmation, and
  `main`/dirty/diverged cases stop without creating or rewriting a branch.
- For `--all`/`--mirror`/force-main requests, no push ran until the user confirmed a feature-branch push.
- Push failures report that nothing was pushed; force-pushes use `--force-with-lease` and were explicitly requested for
  that feature branch.
- After a push to an open PR branch, the PR body/title matches the pushed head.
