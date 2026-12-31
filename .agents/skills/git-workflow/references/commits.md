# Commits

## Read this when

Use when staging, reviewing, committing, or amending changes.

## Rules

- Never commit on `main`; stop and ask instead. If local `main` has commits not on `origin/main`, stop and ask before
  any history rewrite.
- Run relevant checks first. Stage only declared files; leave unrelated changes untouched. Unstage with
  `git restore --staged <path>`; never use `git add -A/--all/-u/.`, wildcards, or `git commit -a/--all`.
- Allowed types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`, `style`, `revert`.
- Header: `<type>[(scope)][!]: <imperative lowercase summary>`; scope optional/lowercase; no trailing period; ≤72 chars.
- Body is required: explain what changed and why, wrapped near 72 columns, after a blank line; do not just list files.
- Add a real `Validation:` line with commands and outcomes; if a check was not run, say so and why.
- Use `!` and/or a `BREAKING CHANGE:` footer for breaking changes. Put footers (`Closes #N`, `Refs #N`) after a blank
  line, one per line.

## Stage and commit

```bash
branch="$(git branch --show-current)"
test -n "$branch" && test "$branch" != "main" || { echo "Refusing to commit on main or detached HEAD" >&2; exit 1; }
[[ "$branch" =~ ^(feat|fix|docs|refactor|test|chore|ci|build|perf|style|revert)/[a-z0-9]+(-[a-z0-9]+){1,4}$ ]] &&
  (( ${#branch} <= 50 )) || { echo "Invalid branch name: $branch" >&2; exit 1; }

git status --short
git diff
git add path/to/file-a path/to/file-b
git diff --cached --stat
git diff --cached
git commit -F - <<'EOF'
feat(git-workflow): add branch safety checks

Add branch-collision checks and a push guard so agents cannot target
main by accident.

Validation: pnpm run validate:all; pressure scenarios passed
EOF
git show --stat --format=fuller HEAD
git status --short
```

Bad: `update`, `feat: changes`, or no body. If asked for `update`, explain the rule and use a compliant message.

## Amend

Amend only on explicit request, never on `main`, and never after pushing unless the user also explicitly requests a
force-push to the feature branch:

```bash
branch="$(git branch --show-current)"
test -n "$branch" && test "$branch" != "main" || { echo "Never amend on main or detached HEAD" >&2; exit 1; }
[[ "$branch" =~ ^(feat|fix|docs|refactor|test|chore|ci|build|perf|style|revert)/[a-z0-9]+(-[a-z0-9]+){1,4}$ ]] &&
  (( ${#branch} <= 50 )) || { echo "Invalid branch name: $branch" >&2; exit 1; }

if git rev-parse --abbrev-ref --symbolic-full-name '@{u}' >/dev/null 2>&1 &&
  git merge-base --is-ancestor HEAD '@{u}'; then
  echo "HEAD is already pushed; amend only with an explicit force-push request" >&2
  exit 1
fi

git commit --amend
```

Skip the pushed-state guard only when the user explicitly requested a force-push to this feature branch.

## Validation

- Branch is not `main` and passes the guard; staged diff contains only declared files.
- Header matches the contract; body explains what/why; `Validation:` reflects real commands/outcomes; footers are valid.
- After commit, `git status --short` is clean for staged files and `git show --stat --format=fuller HEAD` is correct.
