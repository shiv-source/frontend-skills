# Repository Rules

## Read this when

Use when editing repository files, confirming placement, or locating the owner document for scope, formatting, evidence,
and known-conflict rules.

## Pre-change checklist

- Confirm the requested scope and list its declared files.
- Locate the owner document for the area and read it before editing.
- Inspect the existing file and any uncommitted changes; preserve unrelated work.
- Check whether the change touches version claims; re-verify official sources before editing them.
- Check whether files or directories are added, removed, or renamed, and update the Repository map in
  [AGENTS.md](../../../../AGENTS.md).
- Choose the matching validation checks from [validation.md](validation.md).

## Owner documents

- Repository policy, scope, placement, formatting, docs sync, and known conflicts: [AGENTS.md](../../../../AGENTS.md)
- Skill ownership, boundaries, contract, and formatting:
  [docs/skill-architecture.md](../../../../docs/skill-architecture.md)
- Editorial, source, version-gate, security, and verification rules: [docs/authoring.md](../../../../docs/authoring.md)
- Frontmatter fields, status values, tags, and related paths: [docs/metadata.md](../../../../docs/metadata.md)
- Validators, tooling layout, and CLI guides: [docs/scripts.md](../../../../docs/scripts.md),
  [docs/tools/index.md](../../../../docs/tools/index.md)
- Version baseline, manifest, and release watch:
  [docs/research/version-matrix.md](../../../../docs/research/version-matrix.md),
  [docs/version-manifest.md](../../../../docs/version-manifest.md)
- Documentation map and repository layout: [docs/index.md](../../../../docs/index.md)

## Git

Prefer the repo-local `git-workflow` skill for branches, commits, pushes, pull requests, and issues. If it is
unavailable, follow the Git rules in [AGENTS.md](../../../../AGENTS.md), use Conventional Commits, stage explicit files
only, never push unless explicitly requested, and do not bypass the [pre-commit hook](../../../../.husky/pre-commit) or
[scripts/protect-main-branch.sh](../../../../scripts/protect-main-branch.sh).
