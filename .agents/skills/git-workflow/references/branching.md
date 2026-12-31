# Branching

## Read this when

Use when starting new work, choosing or creating a branch, or continuing an existing task branch.

## Rules

- Allowed types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`, `style`, `revert`.
- Format: `<type>/<kebab-case-summary>`; lower-case kebab, 2–5 words, at most 50 characters.
- Optional issue number as a kebab segment: `fix/123-login-timeout` (no `#`).
- Valid: `feat/git-workflow-skill`, `fix/release-watch-invocation`. Invalid: `feature/x`, `feat_x`, `main`,
  `feat/Update-Docs`, `feat/a` (one-word summary).

## Continue the current task

If already on the non-`main` branch that owns this task, guard it before continuing; stop and ask if invalid or
detached:

```bash
branch="$(.agents/skills/git-workflow/scripts/require-feature-branch.sh)" || exit 1
```

Do not rebranch mid-task.

## Start new work

For a different task, require a clean tree, fetch with prune, ensure local `main` has no commits missing from
`origin/main`, pick a valid name, verify it is not taken locally or remotely, and branch from `origin/main`:

```bash
if [ -n "$(git status --porcelain)" ]; then
  echo "Dirty tree: stop and ask; do not stash, reset, or discard" >&2
  exit 1
fi

git fetch --prune origin || { echo "Fetch failed: stop and report" >&2; exit 1; }

git rev-parse --verify --quiet origin/main >/dev/null ||
  { echo "origin/main missing: stop and ask" >&2; exit 1; }

main_ahead="$(git rev-list --count origin/main..main)" ||
  { echo "Cannot compare local main with origin/main: stop and ask" >&2; exit 1; }
if [ "$main_ahead" -gt 0 ]; then
  echo "Local main has commits not on origin/main: stop and ask" >&2
  exit 1
fi

branch="feat/example-change"
.agents/skills/git-workflow/scripts/require-feature-branch.sh "$branch" >/dev/null || exit 1

if git show-ref --verify --quiet "refs/heads/$branch"; then
  echo "Local branch exists: $branch" >&2
  exit 1
fi

remote_ref="$(git ls-remote --heads origin "refs/heads/$branch")" ||
  { echo "Remote branch check failed: stop and report" >&2; exit 1; }
if [ -n "$remote_ref" ]; then
  echo "Remote branch exists: $branch" >&2
  exit 1
fi

git switch --no-track -c "$branch" origin/main ||
  { echo "Branch creation failed: stop and ask" >&2; exit 1; }
```

Stop and ask if the tree is dirty, fetch fails, `origin/main` is missing, the local `main` comparison cannot be
verified, local `main` is ahead of `origin/main`, or the branch exists. Never overwrite or reset an existing branch and
never rewrite `main`. `--no-track` keeps `origin/main` from becoming the new branch's upstream.

## Validation

- The new branch's base is `origin/main` and it does not include commits from the previous feature branch.
- Missing `origin/main`, failed fetch, and failed `git rev-list` all stop before branch creation.
- The chosen name passes the guard; no local or remote branch was overwritten.
- `main` is unchanged and no push occurred.
