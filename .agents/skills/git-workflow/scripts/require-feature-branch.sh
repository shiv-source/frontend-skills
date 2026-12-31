#!/usr/bin/env bash
set -euo pipefail

branch="${1:-$(git branch --show-current)}"

if [[ -z "$branch" || "$branch" == "main" ]]; then
  echo "Not on a feature branch: stop and ask" >&2
  exit 1
fi

if [[ ! "$branch" =~ ^(feat|fix|docs|refactor|test|chore|ci|build|perf|style|revert)/[a-z0-9]+(-[a-z0-9]+){1,4}$ ]] ||
  (( ${#branch} > 50 )); then
  echo "Invalid branch name: $branch" >&2
  exit 1
fi

printf '%s\n' "$branch"
