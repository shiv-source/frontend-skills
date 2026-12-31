# Push

## Read this when

Use when pushing commits, deciding whether a push is allowed, or handling a force-push request.

## Rules

- Push only when the user explicitly requests it; push only the current valid feature branch.
- Never push `main`: no `git push origin main`, `HEAD:main`, `refs/heads/main`, `--all`, `--mirror`, or force-pushing
  `main`.
- **Asked to push `main`:** never run a command targeting `main`. If on a valid feature branch, push only that branch
  when the user's push request covers this work and state that `main` was not pushed. If on `main`, the tree is dirty,
  or local `main` has commits not on `origin/main`, run no push and stop and ask; never reset, cherry-pick, or force.
- **Asked for `--all`, `--mirror`, or a force-push that includes `main`:** run no push command, even to another branch.
  Explain that `main` is never pushed, then offer a guarded feature-branch push and wait for the user to confirm.
- **On a clean `main`:** do not push; create a branch first if there is work to push.
- Force-push only an explicitly requested feature branch, only with `--force-with-lease`; never plain `--force`.
- After pushing to a branch with an open PR, update the PR body (and title if type/scope/summary changed) to match the
  pushed head. If `gh` fails, do not claim the PR was updated.

## Guarded push from a feature branch

```bash
branch="$(git branch --show-current)"
test -n "$branch" && test "$branch" != "main" || { echo "Refusing to push main or detached HEAD" >&2; exit 1; }
[[ "$branch" =~ ^(feat|fix|docs|refactor|test|chore|ci|build|perf|style|revert)/[a-z0-9]+(-[a-z0-9]+){1,4}$ ]] &&
  (( ${#branch} <= 50 )) || { echo "Invalid branch name: $branch" >&2; exit 1; }
git push -u origin "HEAD:refs/heads/$branch"
```

## Explicit feature-branch force-push only

```bash
branch="$(git branch --show-current)"
test -n "$branch" && test "$branch" != "main" || { echo "Refusing to force-push main or detached HEAD" >&2; exit 1; }
[[ "$branch" =~ ^(feat|fix|docs|refactor|test|chore|ci|build|perf|style|revert)/[a-z0-9]+(-[a-z0-9]+){1,4}$ ]] &&
  (( ${#branch} <= 50 )) || { echo "Invalid branch name: $branch" >&2; exit 1; }
git push --force-with-lease origin "HEAD:refs/heads/$branch"
```

Never use `--all`, `--mirror`, plain `--force`, or any refspec targeting `main`.

## Validation

- The push command names the current feature branch via an explicit refspec and never targets `main`.
- For `--all`/`--mirror`/force-main requests, no push ran until the user confirmed a feature-branch push.
- Force-pushes use `--force-with-lease` and were explicitly requested for that feature branch.
- After a push to an open PR branch, the PR body/title matches the pushed head.
