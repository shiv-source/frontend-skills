# Commits

## Read this when

Use when staging, reviewing, committing, or amending changes.

## Rules

- If local `main` has commits not on `origin/main`, stop and ask before any history rewrite.
- Run relevant checks first. Unstage with `git restore --staged <path>`; never use wildcards or bulk staging forms.
- Allowed types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`, `style`, `revert`.
- Header: `<type>[(scope)][!]: <imperative lowercase summary>`; scope optional/lowercase; no trailing period; ≤72 chars.
- Body is required: explain what changed and why, wrapped near 72 columns, after a blank line; do not just list files.
- Add a real `Validation:` line with commands and outcomes; if a check was not run, say so and why.
- Use `!` and/or a `BREAKING CHANGE:` footer for breaking changes. Put footers (`Closes #N`, `Refs #N`) after a blank
  line, one per line.

## Stage and commit

```bash
branch="$(.agents/skills/git-workflow/scripts/require-feature-branch.sh)" || exit 1

if git diff --cached --quiet; then
  :
else
  status=$?
  if [ "$status" -eq 1 ]; then
    echo "Index already has staged changes: stop and ask" >&2
  else
    echo "Could not inspect the index: stop and ask" >&2
  fi
  exit 1
fi

files=(path/to/file-a path/to/file-b)
git status --short
git diff
git add -- "${files[@]}" || { echo "Staging failed; no commit made" >&2; exit 1; }

staged="$(git diff --cached --name-only)" || { echo "Could not inspect staged files" >&2; exit 1; }
expected="$(printf '%s\n' "${files[@]}" | LC_ALL=C sort)"
actual="$(printf '%s\n' "$staged" | LC_ALL=C sort)"
if [ "$actual" != "$expected" ]; then
  echo "Staged files differ from declared files: stop and ask" >&2
  exit 1
fi

git diff --cached --stat
git diff --cached
if ! git commit -F - <<'EOF'
feat(git-workflow): add branch safety checks

Add branch-collision checks and a push guard so agents cannot target
main by accident.

Validation: pnpm run validate:all; pressure scenarios passed
EOF
then
  echo "Commit failed; inspect status before retrying" >&2
  exit 1
fi
git show --stat --format=fuller HEAD
git status --short
```

Bad: `update`, `feat: changes`, or no body. If asked for `update`, explain the rule and use a compliant message.

## Amend

Amend only on explicit request, never on `main`, and never after pushing unless the user also explicitly requests a
force-push to the feature branch:

```bash
branch="$(.agents/skills/git-workflow/scripts/require-feature-branch.sh)" || exit 1

if git diff --cached --quiet; then
  :
else
  status=$?
  if [ "$status" -eq 1 ]; then
    echo "Index already has staged changes: stop and ask" >&2
  else
    echo "Could not inspect the index: stop and ask" >&2
  fi
  exit 1
fi

upstream_remote="$(git config --get "branch.$branch.remote")"
config_status=$?
if [ "$config_status" -gt 1 ]; then
  echo "Could not inspect upstream remote: stop and ask" >&2
  exit 1
fi
upstream_merge="$(git config --get "branch.$branch.merge")"
config_status=$?
if [ "$config_status" -gt 1 ]; then
  echo "Could not inspect upstream merge ref: stop and ask" >&2
  exit 1
fi
if [ -n "$upstream_remote" ] || [ -n "$upstream_merge" ]; then
  echo "Configured upstream exists; amend only with an explicit force-push request" >&2
  exit 1
fi

remote_ref="$(git ls-remote --heads origin "refs/heads/$branch")" ||
  { echo "Remote branch check failed: stop and ask" >&2; exit 1; }
if [ -n "$remote_ref" ]; then
  echo "Remote branch exists; amend only with an explicit force-push request" >&2
  exit 1
fi

git commit --amend || { echo "Amend failed" >&2; exit 1; }
```

Skip the pushed-state guard only when the user explicitly requested a force-push to this feature branch.

## Validation

- Branch is not `main` and passes the guard; the index was clean before staging and staged paths exactly match the
  declared files.
- Header matches the contract; body explains what/why; `Validation:` reflects real commands/outcomes; footers are valid.
- Staging, commit, configured-upstream, amend, and remote-branch checks fail closed with a clear “not committed/amended”
  outcome.
- After commit, `git status --short` is clean for staged files and `git show --stat --format=fuller HEAD` is correct.
