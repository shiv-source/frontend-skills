#!/usr/bin/env bash
set -euo pipefail

branch="${1:-$(git branch --show-current)}"

if [[ -z "$branch" || "$branch" == "main" ]]; then
  echo "Direct commits to main are blocked. Create a feature branch first." >&2
  exit 1
fi

printf 'Branch protection check passed: %s\n' "$branch"
