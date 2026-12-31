# Repository Rules

## Read this when

Use when editing repository files, checking allowed scope, or confirming placement, formatting, evidence, and known
conflict rules.

## Pre-change checklist

- Confirm the requested scope and list its declared files.
- Locate the owner document for the area and read it before editing.
- Inspect the existing file and any uncommitted changes; preserve unrelated work.
- Check whether the change touches version claims; re-verify official sources before editing them.
- Plan doc updates and check whether files or directories are added, removed, or renamed, which requires updating the
  Repository map in [AGENTS.md](../../../../AGENTS.md).
- Choose the matching validation checks from [validation.md](validation.md).

## Scope and ownership

- Implement only the task's declared scope.
- Verified research corrections are the only other allowed file changes, as defined in the request.
- One concept has one owner; follow the ownership matrix in
  [docs/skill-architecture.md](../../../../docs/skill-architecture.md).
- Preserve unrelated user changes and never overwrite them.

## Placement

- Authored consumer skills live in `skills/<name>/`.
- Repository-local and vendored skills live in `.agents/skills/`.
- Do not modify or review vendored skills listed in `skills-lock.json` or their `.claude/skills` symlinks; never edit
  `skills-lock.json` (the lockfile for vendored skills).
- Keep `.claude/skills` links limited to local skill discovery, following the existing `git-workflow` pattern.
- Canonical local command templates live in `.agents/commands/` and are symlinked per file into `.claude/commands/` and
  `.opencode/commands/`; edit only the canonical files, never divergent copies.
- Keep local plans under `.superpowers/plans/<YYYY-DD-MM>-<NNN>-<slug>.md`; `.superpowers/` is ignored scratch.

## Skill rules

- Follow the full contract in [docs/skill-architecture.md](../../../../docs/skill-architecture.md).
- No skill may require or link to a sibling skill. Optional handoffs name the companion skill and include a
  self-contained fallback.
- Follow the version gates in [docs/authoring.md](../../../../docs/authoring.md) and
  [docs/research/version-matrix.md](../../../../docs/research/version-matrix.md); teach current stable APIs and label
  deprecated or experimental APIs only as migration or anti-pattern notes.
- Every authored skill reference under `skills/` ends with primary sources and an access date.

## Docs sync

- Keep documentation in sync with code changes.
- Update the Repository map in [AGENTS.md](../../../../AGENTS.md) when files or directories are added, removed, or
  renamed.
- Update the repository layout in [docs/index.md](../../../../docs/index.md) when the repository layout changes.

## Formatting and docs

- Authored Markdown uses Prettier `printWidth` 120 and must pass `markdownlint-cli2` with `.markdownlint-cli2.jsonc`.
- Diagrams use Mermaid fenced blocks, not ASCII art.
- Do not reformat `docs/research/`, `.claude/`, `.opencode/commands/`, or vendored skills under `.agents/skills/` listed
  in `skills-lock.json`. Repo-local skills under `.agents/skills/` and commands under `.agents/commands/` are maintained
  source and follow Prettier and markdownlint.
- Documentation under `docs/` follows [docs/metadata.md](../../../../docs/metadata.md) for frontmatter fields, status
  values, tags, and related paths.
- Update `updatedAt` in docs frontmatter when editing a document; use repo-root-relative paths in `related`.

## Known conflicts

Do not copy forward:

- Redux's Next.js `dynamic = 'force-dynamic'` example; it conflicts with Next.js 16 Cache Components.
- RTK Query's Pages Router `next-redux-wrapper` SSR recipe; it does not apply to the App Router.
- WAI-ARIA 1.3; target WAI-ARIA 1.2.
- Next.js 16.5 experimental features as defaults.

## Git

- Follow the local `git-workflow` skill for branches, commits, pushes, pull requests, and issues.
- Run [scripts/protect-main-branch.sh](../../../../scripts/protect-main-branch.sh) via the pre-commit hook or directly;
  never commit on `main` and never bypass hooks with `--no-verify` or `HUSKY=0`.
- Stage explicit files only; never use bulk staging or commit unrelated or untracked files.
- Never push unless explicitly requested.
- Never amend, rebase, or force-push unless explicitly requested.
- Check `git status --short` before and after each commit.
