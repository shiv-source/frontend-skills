# Pull Requests

## Read this when

Use before creating a PR, filling or refreshing a PR body, pushing to a PR branch, or applying the repository PR
template.

## Rules

- Open a PR only when explicitly requested. After any push to a branch with an open PR, update that PR as required
  below.
- Base is `main`; head is the current valid feature branch, never `main`.
- Title: Conventional Commit style, `<type>[(scope)][!]: <imperative summary>`.
- Body: use the current `.github/pull_request_template.md`; never replace it with an ad hoc summary.
- Push the feature branch only with the guarded command below; never push `main`.
- After every push to a branch with an open PR, update the PR body (and title if type, scope, or summary changed) to
  match the pushed head; never leave the PR stale.

## Create or fill a PR

```bash
branch="$(git branch --show-current)"
test -n "$branch" && test "$branch" != "main" || { echo "Not on a feature branch" >&2; exit 1; }
[[ "$branch" =~ ^(feat|fix|docs|refactor|test|chore|ci|build|perf|style|revert)/[a-z0-9]+(-[a-z0-9]+){1,4}$ ]] &&
  (( ${#branch} <= 50 )) || { echo "Invalid branch name: $branch" >&2; exit 1; }

test -f .github/pull_request_template.md || { echo "Missing PR template" >&2; exit 1; }
body="$(mktemp)" || { echo "mktemp failed" >&2; exit 1; }
trap 'rm -f "$body"' EXIT
cp .github/pull_request_template.md "$body" || { echo "Template copy failed" >&2; exit 1; }

# Edit "$body" to fill the template.
gh pr create --base main --head "$branch" \
  --title "<type>[(scope)][!]: <imperative summary>" \
  --body-file "$body"
```

If the branch is not on `origin` yet, push that feature branch first (never `main`):

```bash
branch="$(git branch --show-current)"
test -n "$branch" && test "$branch" != "main" || { echo "Refusing to push main or detached HEAD" >&2; exit 1; }
[[ "$branch" =~ ^(feat|fix|docs|refactor|test|chore|ci|build|perf|style|revert)/[a-z0-9]+(-[a-z0-9]+){1,4}$ ]] &&
  (( ${#branch} <= 50 )) || { echo "Invalid branch name: $branch" >&2; exit 1; }
git push -u origin "HEAD:refs/heads/$branch"
```

An explicit PR request permits pushing its feature branch if needed.

Template rules:

- Keep sections that apply; delete unused sections as the current template instructs (for example the skill contract
  checklist when no files under `skills/` change, or the reviewer guide for a trivial PR).
- Fill task, type, scope, changes, validation, repository checks, and notes truthfully.
- Never tick a validation box that was not run or a statement false for this PR; leave it unchecked and explain.
- When this PR deliberately adds or changes a local skill, leave the template's repository-check line about
  `.agents/skills/`, `.claude/skills`, and `skills-lock.json` untouched unchecked and explain the exception in Notes.
- For issue links, never invent numbers; use `Closes #N` only when merging fully resolves the issue and `Refs #N` for
  partial or related work.

## Update after a push

```bash
branch="$(git branch --show-current)"
test -n "$branch" && test "$branch" != "main" || { echo "Not on a feature branch" >&2; exit 1; }
[[ "$branch" =~ ^(feat|fix|docs|refactor|test|chore|ci|build|perf|style|revert)/[a-z0-9]+(-[a-z0-9]+){1,4}$ ]] &&
  (( ${#branch} <= 50 )) || { echo "Invalid branch name: $branch" >&2; exit 1; }

pr="$(gh pr list --head "$branch" --state open --json number --jq '.[0].number')" ||
  { echo "PR lookup failed; if gh is unavailable/unauthenticated, provide the updated body and say the PR still needs updating" >&2; exit 1; }
test -n "$pr" && test "$pr" != "null" ||
  { echo "No open PR for $branch; do not create one unless asked" >&2; exit 1; }

body="$(mktemp)" || { echo "mktemp failed" >&2; exit 1; }
trap 'rm -f "$body"' EXIT
gh pr view "$pr" --json body --jq .body > "$body" || { echo "Could not read PR body" >&2; exit 1; }

# Re-read .github/pull_request_template.md and update "$body" for the pushed head.
gh pr edit "$pr" --body-file "$body"
# If type, scope, or summary changed, also pass:
#   --title "<type>[(scope)][!]: <updated summary>"
```

Re-run relevant validation on the pushed head and update Summary, Changes, Validation, checkboxes, and Notes. Keep the
template structure; leave unrun boxes unchecked with an explanation. If there is no open PR, do not create one unless
asked. If `gh` is unavailable or unauthenticated, give the user the updated body and say the PR still needs updating;
never claim it was updated.

## Validation

- The body follows the current template and reflects the pushed head.
- Every ticked validation box was actually run; every unrun box is unchecked with an explanation.
- Title is Conventional, base is `main`, head is the feature branch.
- After a follow-up push, the PR body mentions the new commit and updated validation.
