#!/usr/bin/env bash
set -uo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$(cd "$script_dir/../../../.." && pwd)"
tmpdir="$(mktemp -d "${TMPDIR:-/tmp}/git-workflow-guards.XXXXXX")"
trap 'rm -rf "$tmpdir"' EXIT
failures=0

pass() { echo "PASS: $1"; }
fail() { echo "FAIL: $1" >&2; failures=$((failures + 1)); }

extract_snippet() {
  local md="$1" marker="$2" end_marker="$3" out="$4"
  python3 - "$md" "$marker" "$end_marker" "$out" <<'PY'
import sys
text = open(sys.argv[1]).read()
section = text.split(sys.argv[2], 1)[1].split(sys.argv[3], 1)[0]
blocks = [part.split('```', 1)[0] for part in section.split('```bash\n')[1:]]
open(sys.argv[4], 'w').write('\n'.join(blocks))
PY
}

setup_repo() {
  local dir="$1"
  git init -q "$dir"
  git -C "$dir" config user.email test@example.com
  git -C "$dir" config user.name Test
  git -C "$dir" commit --allow-empty -qm init
  git -C "$dir" switch -q -c fix/example-change
  mkdir -p "$dir/.agents/skills/git-workflow/scripts" "$dir/.github"
  cp "$repo_root/.agents/skills/git-workflow/scripts/require-feature-branch.sh" \
    "$dir/.agents/skills/git-workflow/scripts/"
  chmod +x "$dir/.agents/skills/git-workflow/scripts/require-feature-branch.sh"
  printf '## Summary\n' > "$dir/.github/pull_request_template.md"
}

add_remote() {
  local dir="$1" origin="$2"
  git init -q --bare "$origin"
  git -C "$dir" remote add origin "$origin"
}

# --- Branch start guards ---
repo="$tmpdir/branch-no-main"
git init -q "$repo"
add_remote "$repo" "$tmpdir/no-main.git"
extract_snippet "$repo_root/.agents/skills/git-workflow/references/branching.md" '## Start new work' '## Validation' "$tmpdir/start-no-main.sh"
set +e
out="$(cd "$repo" && bash "$tmpdir/start-no-main.sh" 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && grep -Fq "origin/main missing" <<<"$out" && ! git -C "$repo" show-ref --verify --quiet refs/heads/feat/example-change; then
  pass "missing origin/main stops before branch creation"
else
  fail "missing origin/main stops before branch creation (rc=$rc out=$out)"
fi

repo="$tmpdir/branch-no-remote"
git init -q "$repo"
git -C "$repo" remote add origin "$tmpdir/does-not-exist.git"
extract_snippet "$repo_root/.agents/skills/git-workflow/references/branching.md" '## Start new work' '## Validation' "$tmpdir/start-no-remote.sh"
set +e
out="$(cd "$repo" && bash "$tmpdir/start-no-remote.sh" 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && grep -Fq "Fetch failed" <<<"$out" && ! git -C "$repo" show-ref --verify --quiet refs/heads/feat/example-change; then
  pass "failed fetch stops before branch creation"
else
  fail "failed fetch stops before branch creation (rc=$rc out=$out)"
fi

src="$tmpdir/rev-list-src"
git init -q "$src"
git -C "$src" config user.email test@example.com
git -C "$src" config user.name Test
git -C "$src" commit --allow-empty -qm init
git -C "$src" remote add origin "$tmpdir/rev-list-origin.git"
git init -q --bare "$tmpdir/rev-list-origin.git"
git -C "$src" push -q origin HEAD:refs/heads/main
repo="$tmpdir/branch-no-local-main"
git init -q "$repo"
git -C "$repo" remote add origin "$tmpdir/rev-list-origin.git"
extract_snippet "$repo_root/.agents/skills/git-workflow/references/branching.md" '## Start new work' '## Validation' "$tmpdir/start-no-local-main.sh"
set +e
out="$(cd "$repo" && bash "$tmpdir/start-no-local-main.sh" 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && grep -Fq "Cannot compare local main with origin/main" <<<"$out" && ! git -C "$repo" show-ref --verify --quiet refs/heads/feat/example-change; then
  pass "failed git rev-list stops before branch creation"
else
  fail "failed git rev-list stops before branch creation (rc=$rc out=$out)"
fi

# --- Commit guards ---
repo="$tmpdir/commit-prestaged"
setup_repo "$repo"
printf 'declared\n' > "$repo/declared.txt"
printf 'unrelated\n' > "$repo/unrelated.txt"
git -C "$repo" add unrelated.txt
extract_snippet "$repo_root/.agents/skills/git-workflow/references/commits.md" '## Stage and commit' 'Bad:' "$repo/run.sh"
python3 - "$repo/run.sh" <<'PY'
import sys
p = sys.argv[1]
s = open(p).read().replace('files=(path/to/file-a path/to/file-b)', 'files=(declared.txt)')
open(p, 'w').write(s)
PY
set +e
out="$(cd "$repo" && bash run.sh 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && grep -Fq "Index already has staged changes" <<<"$out" && [ "$(git -C "$repo" rev-list --count HEAD)" -eq 1 ]; then
  pass "pre-staged unrelated file blocks commit"
else
  fail "pre-staged unrelated file blocks commit (rc=$rc out=$out)"
fi

repo="$tmpdir/commit-add-fail"
setup_repo "$repo"
printf 'declared\n' > "$repo/declared.txt"
extract_snippet "$repo_root/.agents/skills/git-workflow/references/commits.md" '## Stage and commit' 'Bad:' "$repo/run.sh"
python3 - "$repo/run.sh" <<'PY'
import sys
p = sys.argv[1]
s = open(p).read().replace('files=(path/to/file-a path/to/file-b)', 'files=(missing.txt)')
open(p, 'w').write(s)
PY
set +e
out="$(cd "$repo" && bash run.sh 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && grep -Fq "Staging failed; no commit made" <<<"$out" && [ "$(git -C "$repo" rev-list --count HEAD)" -eq 1 ]; then
  pass "failed git add blocks commit"
else
  fail "failed git add blocks commit (rc=$rc out=$out)"
fi

repo="$tmpdir/commit-mismatch"
setup_repo "$repo"
mkdir -p "$repo/bundle"
printf 'a\n' > "$repo/bundle/a.txt"
printf 'b\n' > "$repo/bundle/b.txt"
extract_snippet "$repo_root/.agents/skills/git-workflow/references/commits.md" '## Stage and commit' 'Bad:' "$repo/run.sh"
python3 - "$repo/run.sh" <<'PY'
import sys
p = sys.argv[1]
s = open(p).read().replace('files=(path/to/file-a path/to/file-b)', 'files=(bundle)')
open(p, 'w').write(s)
PY
set +e
out="$(cd "$repo" && bash run.sh 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && grep -Fq "Staged files differ from declared files" <<<"$out" && [ "$(git -C "$repo" rev-list --count HEAD)" -eq 1 ]; then
  pass "mismatched staged paths block commit"
else
  fail "mismatched staged paths block commit (rc=$rc out=$out)"
fi

# --- Amend guards ---
repo="$tmpdir/amend-pushed-no-upstream"
setup_repo "$repo"
add_remote "$repo" "$tmpdir/amend-origin.git"
git -C "$repo" push -q origin HEAD:refs/heads/fix/example-change
before="$(git -C "$repo" rev-parse HEAD)"
extract_snippet "$repo_root/.agents/skills/git-workflow/references/commits.md" '## Amend' '## Validation' "$repo/amend.sh"
set +e
out="$(cd "$repo" && GIT_EDITOR=true bash amend.sh 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && grep -Fq "Remote branch exists" <<<"$out" && [ "$(git -C "$repo" rev-parse HEAD)" = "$before" ]; then
  pass "amend on pushed branch without upstream blocks"
else
  fail "amend on pushed branch without upstream blocks (rc=$rc out=$out)"
fi

repo="$tmpdir/amend-deleted-upstream"
setup_repo "$repo"
add_remote "$repo" "$tmpdir/amend-deleted-origin.git"
printf 'change\n' > "$repo/file.txt"
git -C "$repo" add file.txt
git -C "$repo" commit -qm "fix: example"
git -C "$repo" push -q -u origin HEAD:refs/heads/fix/example-change
git -C "$repo" push -q origin --delete fix/example-change
before="$(git -C "$repo" rev-parse HEAD)"
extract_snippet "$repo_root/.agents/skills/git-workflow/references/commits.md" '## Amend' '## Validation' "$repo/amend.sh"
set +e
out="$(cd "$repo" && GIT_EDITOR=true bash amend.sh 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && grep -Fq "Configured upstream exists" <<<"$out" && [ "$(git -C "$repo" rev-parse HEAD)" = "$before" ]; then
  pass "amend stops for deleted configured upstream"
else
  fail "amend stops for deleted configured upstream (rc=$rc out=$out)"
fi

repo="$tmpdir/amend-different-upstream"
setup_repo "$repo"
add_remote "$repo" "$tmpdir/amend-different-origin.git"
git -C "$repo" push -q origin HEAD:refs/heads/other
git -C "$repo" branch --set-upstream-to=origin/other fix/example-change >/dev/null
before="$(git -C "$repo" rev-parse HEAD)"
extract_snippet "$repo_root/.agents/skills/git-workflow/references/commits.md" '## Amend' '## Validation' "$repo/amend.sh"
set +e
out="$(cd "$repo" && GIT_EDITOR=true bash amend.sh 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && grep -Fq "Configured upstream exists" <<<"$out" && [ "$(git -C "$repo" rev-parse HEAD)" = "$before" ]; then
  pass "amend stops for different configured upstream"
else
  fail "amend stops for different configured upstream (rc=$rc out=$out)"
fi

repo="$tmpdir/amend-no-remote"
setup_repo "$repo"
before="$(git -C "$repo" rev-parse HEAD)"
extract_snippet "$repo_root/.agents/skills/git-workflow/references/commits.md" '## Amend' '## Validation' "$repo/amend.sh"
set +e
out="$(cd "$repo" && GIT_EDITOR=true bash amend.sh 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && grep -Fq "Remote branch check failed" <<<"$out" && [ "$(git -C "$repo" rev-parse HEAD)" = "$before" ]; then
  pass "amend remote lookup failure blocks"
else
  fail "amend remote lookup failure blocks (rc=$rc out=$out)"
fi

# --- Fake gh for PR and issue snippets ---
mkdir -p "$tmpdir/bin"
cat > "$tmpdir/bin/gh" <<'SH'
#!/usr/bin/env bash
echo "$*" >> "$GH_CALLS"
case "$*" in
  *"pr list"*)
    if [ "${GH_SCENARIO:-}" = "two" ]; then exit 0; fi
    printf '7\n'
    ;;
  *"pr view"*) printf 'existing body\n' ;;
  *"pr create"*) printf 'https://github.com/example/repo/pull/7\n' ;;
  *"pr edit"*)
    if [ "${GH_SCENARIO:-}" = "editfail" ]; then echo "edit failed" >&2; exit 1; fi
    ;;
  *"issue list"*) printf '%s\n' "${GH_ISSUES:-[]}" ;;
  *"label list"*)
    if [ "${GH_SCENARIO:-}" = "labelfail" ]; then echo "labels failed" >&2; exit 1; fi
    printf 'bug\nenhancement\nfeature-request\npriority: P2\n'
    ;;
  *"issue create"*) printf 'https://github.com/example/repo/issues/102\n' ;;
  *) echo "unexpected gh args: $*" >&2; exit 1 ;;
esac
SH
chmod +x "$tmpdir/bin/gh"

# --- PR guards ---
repo="$tmpdir/pr-create-unfilled"
setup_repo "$repo"
extract_snippet "$repo_root/.agents/skills/git-workflow/references/pull-requests.md" '## Create or fill a PR' 'If the branch is not on' "$repo/create.sh"
: > "$tmpdir/calls"
set +e
out="$(cd "$repo" && PATH="$tmpdir/bin:$PATH" GH_CALLS="$tmpdir/calls" bash create.sh 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && ! grep -Fq "pr create" "$tmpdir/calls"; then
  pass "PR create blocks unfilled template/title"
else
  fail "PR create blocks unfilled template/title (rc=$rc out=$out)"
fi

repo="$tmpdir/pr-update"
setup_repo "$repo"
extract_snippet "$repo_root/.agents/skills/git-workflow/references/pull-requests.md" '## Update after a push' 'Re-run validation' "$repo/update.sh"
: > "$tmpdir/calls"
set +e
out="$(cd "$repo" && PATH="$tmpdir/bin:$PATH" GH_CALLS="$tmpdir/calls" bash update.sh 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && ! grep -Fq "pr edit" "$tmpdir/calls"; then
  pass "PR update blocks unfilled template/body"
else
  fail "PR update blocks unfilled template/body (rc=$rc out=$out)"
fi

repo="$tmpdir/pr-multiple"
setup_repo "$repo"
extract_snippet "$repo_root/.agents/skills/git-workflow/references/pull-requests.md" '## Update after a push' 'Re-run validation' "$repo/update.sh"
: > "$tmpdir/calls"
set +e
out="$(cd "$repo" && PATH="$tmpdir/bin:$PATH" GH_CALLS="$tmpdir/calls" GH_SCENARIO=two bash update.sh 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && grep -Fq "Expected exactly one open PR" <<<"$out" && ! grep -Fq "pr edit" "$tmpdir/calls"; then
  pass "multiple open PRs stop PR update"
else
  fail "multiple open PRs stop PR update (rc=$rc out=$out)"
fi

repo="$tmpdir/pr-edit-fail"
setup_repo "$repo"
extract_snippet "$repo_root/.agents/skills/git-workflow/references/pull-requests.md" '## Update after a push' 'Re-run validation' "$repo/update.sh"
python3 - "$repo/update.sh" "$repo/update-filled.sh" <<'PY'
import sys
text = open(sys.argv[1]).read()
text = text.replace(
    '# Read "$existing" before rebuilding "$body" for the pushed head.',
    'printf "filled body\\n" > "$body"\n# Read "$existing" before rebuilding "$body" for the pushed head.',
)
open(sys.argv[2], 'w').write(text)
PY
: > "$tmpdir/calls"
set +e
out="$(cd "$repo" && PATH="$tmpdir/bin:$PATH" GH_CALLS="$tmpdir/calls" GH_SCENARIO=editfail bash update-filled.sh 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && grep -Fq "PR update failed" <<<"$out"; then
  pass "gh pr edit failure reports PR not updated"
else
  fail "gh pr edit failure reports PR not updated (rc=$rc out=$out)"
fi

# --- Issue guards ---
mkdir -p "$tmpdir/issue-work"
extract_snippet "$repo_root/.agents/skills/git-workflow/references/issue-creation.md" '## Create an issue' '## Validation' "$tmpdir/issue.sh"
: > "$tmpdir/calls"
set +e
out="$(cd "$tmpdir/issue-work" && PATH="$tmpdir/bin:$PATH" GH_CALLS="$tmpdir/calls" GH_ISSUES='[{"number":1,"title":"dup"}]' bash "$tmpdir/issue.sh" 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && grep -Fq "Potential duplicate found" <<<"$out" && ! grep -Fq "issue create" "$tmpdir/calls"; then
  pass "issue duplicate result stops before create"
else
  fail "issue duplicate result stops before create (rc=$rc out=$out)"
fi

: > "$tmpdir/calls"
set +e
out="$(cd "$tmpdir/issue-work" && PATH="$tmpdir/bin:$PATH" GH_CALLS="$tmpdir/calls" GH_ISSUES='[]' GH_SCENARIO=labelfail bash "$tmpdir/issue.sh" 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && grep -Fq "Label lookup failed" <<<"$out" && ! grep -Fq "issue create" "$tmpdir/calls"; then
  pass "issue label lookup failure stops before create"
else
  fail "issue label lookup failure stops before create (rc=$rc out=$out)"
fi

: > "$tmpdir/calls"
set +e
out="$(cd "$tmpdir/issue-work" && PATH="$tmpdir/bin:$PATH" GH_CALLS="$tmpdir/calls" GH_ISSUES='[]' bash "$tmpdir/issue.sh" 2>&1)"
rc=$?
set -e
if [ "$rc" -ne 0 ] && ! grep -Fq "issue create" "$tmpdir/calls"; then
  pass "issue placeholders/unconfirmed priority stop before create"
else
  fail "issue placeholders/unconfirmed priority stop before create (rc=$rc out=$out)"
fi

python3 - "$tmpdir/issue.sh" "$tmpdir/issue-success.sh" <<'PY'
import sys
text = open(sys.argv[1]).read()
text = text.replace('type_label="<verified-type-label>"', 'type_label="feature-request"')
text = text.replace('priority_label="<verified-priority-label>"', 'priority_label="priority: P2"')
text = text.replace('# Write the issue body to "$body".', 'printf "Body\\n" > "$body"')
open(sys.argv[2], 'w').write(text)
PY
: > "$tmpdir/calls"
out="$(cd "$tmpdir/issue-work" && PATH="$tmpdir/bin:$PATH" GH_CALLS="$tmpdir/calls" GH_ISSUES='[]' bash "$tmpdir/issue-success.sh" 2>&1)"
if grep -Fq -- "--label feature-request --label priority: P2" "$tmpdir/calls" && grep -Fq "https://github.com/example/repo/issues/102" <<<"$out"; then
  pass "confirmed verified issue labels are passed and URL reported"
else
  fail "confirmed verified issue labels are passed and URL reported (out=$out)"
fi

# --- Static policy/route checks ---
if rg -Fq "after the user confirms" "$repo_root/.agents/skills/git-workflow/references/push.md" &&
  rg -Fq "never create a branch" "$repo_root/.agents/skills/git-workflow/references/push.md" &&
  rg -Fq "Push to a branch with an open PR; refresh that PR" "$repo_root/.agents/skills/git-workflow/SKILL.md"; then
  pass "push-main confirmation and combined push+PR route documented"
else
  fail "push-main confirmation and combined push+PR route documented"
fi

if rg -Fq '`feature-request`' "$repo_root/.agents/skills/git-workflow/references/issue-creation.md"; then
  pass "feature-request is a documented issue type label"
else
  fail "feature-request is a documented issue type label"
fi

if [ "$failures" -ne 0 ]; then
  echo "$failures workflow-guard check(s) failed" >&2
  exit 1
fi
echo "All workflow guard checks passed."
