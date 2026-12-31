#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
guard="$script_dir/../scripts/require-feature-branch.sh"

run_expect_success() {
  local expected="$1"
  shift
  local output
  output="$("$@" 2>&1)" || {
    echo "FAIL: expected success from: $*" >&2
    exit 1
  }
  if [ "$output" != "$expected" ]; then
    echo "FAIL: expected '$expected', got '$output'" >&2
    exit 1
  fi
  echo "PASS: $expected"
}

run_expect_failure() {
  local expected_message="$1"
  shift
  local output status
  set +e
  output="$("$@" 2>&1)"
  status=$?
  set -e
  if [ "$status" -eq 0 ]; then
    echo "FAIL: expected failure from: $*" >&2
    exit 1
  fi
  if ! grep -Fq "$expected_message" <<<"$output"; then
    echo "FAIL: expected message '$expected_message', got '$output'" >&2
    exit 1
  fi
  echo "PASS: rejected $*"
}

run_expect_success "feat/example-change" "$guard" "feat/example-change"
run_expect_success "fix/123-login-timeout" "$guard" "fix/123-login-timeout"
run_expect_failure "Not on a feature branch" "$guard" "main"
run_expect_failure "Invalid branch name" "$guard" "feature/example-change"
run_expect_failure "Invalid branch name" "$guard" "feat/change"
run_expect_failure "Invalid branch name" "$guard" "feat/Update-Docs"
run_expect_failure "Invalid branch name" "$guard" \
  "feat/aaaaaaaaaa-bbbbbbbbbb-cccccccccc-dddddddddd-eeeeeeeeee"

tmpdir="$(mktemp -d /private/var/folders/hl/97w77gjx61x8w8hgxbk5w0h80000gn/T/opencode/git-workflow-guard.XXXXXX)"
trap 'rm -rf "$tmpdir"' EXIT

git -C "$tmpdir" init -q
git -C "$tmpdir" config user.email "test@example.com"
git -C "$tmpdir" config user.name "Test"
git -C "$tmpdir" commit --allow-empty -qm "init"

git -C "$tmpdir" switch -q -c "fix/current-branch"
output="$(cd "$tmpdir" && "$guard")" || {
  echo "FAIL: expected current feature branch to pass" >&2
  exit 1
}
if [ "$output" != "fix/current-branch" ]; then
  echo "FAIL: expected current branch 'fix/current-branch', got '$output'" >&2
  exit 1
fi
echo "PASS: current branch fix/current-branch"

git -C "$tmpdir" checkout -q -B main
run_expect_failure "Not on a feature branch" bash -c 'cd "$1" && "$2"' _ "$tmpdir" "$guard"

git -C "$tmpdir" checkout -q --detach
run_expect_failure "Not on a feature branch" bash -c 'cd "$1" && "$2"' _ "$tmpdir" "$guard"

echo "All require-feature-branch tests passed."
