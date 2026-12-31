# Pull Requests

## Read this when

Use before creating a PR, filling or refreshing a PR body, pushing to a PR branch, or applying the repository PR
template.

## Rules

- Base is `main`; head is the current valid feature branch, never `main`.
- Title: same constraints as the commit header: `<type>[(scope)][!]: <imperative lowercase summary>`, no trailing
  period, `<= 72` characters.
- Body: use the current `.github/pull_request_template.md`; never replace it with an ad hoc summary.
- An explicit PR creation request permits pushing its feature branch if needed; use the guarded command below and never
  push `main`.
- After every push to a branch with an open PR, update the body (and title if type, scope, or summary changed) to match
  the pushed head; never leave the PR stale.

## Create or fill a PR

```bash
branch="$(.agents/skills/git-workflow/scripts/require-feature-branch.sh)" || exit 1

test -f .github/pull_request_template.md || { echo "Missing PR template" >&2; exit 1; }
body="$(mktemp)" || { echo "mktemp failed" >&2; exit 1; }
trap 'rm -f "$body"' EXIT
cp .github/pull_request_template.md "$body" || { echo "Template copy failed" >&2; exit 1; }

# Edit "$body" to fill the template, then replace the title placeholder.
title="<type>[(scope)][!]: <imperative lowercase summary>"
cmp -s "$body" .github/pull_request_template.md &&
  { echo "Body still matches the template: fill it before creating the PR" >&2; exit 1; }
case "$title" in
  *'<'*|*'>'*) echo "Fill the PR title before creating it" >&2; exit 1 ;;
esac
gh pr create --base main --head "$branch" \
  --title "$title" \
  --body-file "$body" ||
  { echo "PR was not created" >&2; exit 1; }
```

If the branch is not on `origin` yet, push that feature branch first (never `main`):

```bash
branch="$(.agents/skills/git-workflow/scripts/require-feature-branch.sh)" || exit 1
git push -u origin "HEAD:refs/heads/$branch" ||
  { echo "Push failed; PR not created" >&2; exit 1; }
```

Template rules:

- Keep sections that apply; delete unused sections as the current template instructs (for example the skill contract
  checklist when no files under `skills/` change, or the reviewer guide for a trivial PR).
- Fill every applicable current section truthfully, including Summary, Changes, Validation, Repository checks, Notes,
  Reviewer guide, and Author pre-review checklist.
- Never tick a validation box that was not run or a statement false for this PR; leave it unchecked and explain.
- Tick the template's repository-check line about vendored skills only when vendored entries, their `.claude/skills`
  symlinks, and `skills-lock.json` are untouched and only declared repo-local `.agents/skills/` or `.claude/skills`
  changes are present. Leave it unchecked and explain the exception in Notes when vendored skills, vendored symlinks, or
  `skills-lock.json` change.
- Where the template has a plan-file exception, explain the added or modified plan file in Notes.
- For issue links, never invent numbers; use `Closes #N` only when merging fully resolves the issue and `Refs #N` for
  partial or related work.

## Update after a push

```bash
branch="$(.agents/skills/git-workflow/scripts/require-feature-branch.sh)" || exit 1

pr="$(gh pr list --base main --head "$branch" --state open --json number \
  --jq 'if length == 1 then .[0].number else empty end')" ||
  { echo "PR lookup failed; do not claim updated" >&2; exit 1; }
test -n "$pr" || { echo "Expected exactly one open PR for $branch; do not create or guess" >&2; exit 1; }

tmpdir="$(mktemp -d)" || { echo "mktemp failed" >&2; exit 1; }
trap 'rm -rf "$tmpdir"' EXIT
existing="$tmpdir/existing.md"
body="$tmpdir/body.md"
gh pr view "$pr" --json body --jq .body > "$existing" ||
  { echo "Could not read PR body" >&2; exit 1; }
cp .github/pull_request_template.md "$body" ||
  { echo "Template copy failed" >&2; exit 1; }

# Read "$existing" before rebuilding "$body" for the pushed head.
# If type, scope, or summary changed, uncomment and fill the title argument before editing:
title_args=()
# title_args=(--title "<type>[(scope)][!]: <updated summary>")
if [ "${#title_args[@]}" -gt 0 ]; then
  case "${title_args[1]:-}" in
    *'<'*|*'>'*) echo "Fill the updated PR title before editing" >&2; exit 1 ;;
  esac
fi
cmp -s "$body" .github/pull_request_template.md &&
  { echo "Body still matches the template: fill it before editing the PR" >&2; exit 1; }
gh pr edit "$pr" --body-file "$body" "${title_args[@]}" ||
  { echo "PR update failed; do not claim updated" >&2; exit 1; }
```

Re-run validation on the pushed head and update Summary, Changes, Validation, checkboxes, and Notes. If there is no open
PR, do not create one unless asked. If `gh` is unavailable or unauthenticated, give the user the updated body and say
the PR still needs updating; never claim it was updated.

## Validation

- The body follows the current template and reflects the pushed head.
- Every ticked validation box was actually run; every unrun box is unchecked with an explanation.
- Title satisfies the commit-header constraints; base is `main`, head is the feature branch.
- Exactly one open PR was matched for the branch; creation, push, lookup, and edit failures report the failed outcome.
- After a follow-up push, the PR body mentions the new commit and updated validation.
