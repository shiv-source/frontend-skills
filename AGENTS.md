# Repository Policy for Agents

This repository authors nine standalone, version-gated frontend skills under `skills/` and maintains their
documentation, research, recipes, and validation tooling under `docs/` and `tools/`. It is not an application.

Start with [docs/index.md](docs/index.md): read the matching owner document, check existing files, and implement only
the declared scope. Repository maintenance detail lives in the local `frontend-skills-maintainer` skill at
`.agents/skills/frontend-skills-maintainer/`.

## Repository map

```text
skills/                         # nine standalone consumer skills (SKILL.md + references/ or version sets/)
docs/
  index.md                      # documentation map
  skill-architecture.md         # ownership and skill contract
  authoring.md                  # editorial and verification rules
  metadata.md                   # docs frontmatter contract
  research/                     # dated, source-backed evidence
  design/                       # design records for authored and repository-local skills
  tools/                        # CLI tool guides
  integration-recipes.md        # cross-skill composition recipes
  scripts.md                    # validator/tooling architecture
  version-manifest.md           # manifest and release-watch guide
tools/
  validate-skills/              # skill contract validator
  validate-docs/                # docs links, anchors, metadata enums
  version-manifest/             # manifest, freshness, release issues
  verify-examples/              # TypeScript example harness
  shared/                       # shared tool modules and tests
scripts/
  protect-main-branch.sh        # pre-commit guard that blocks direct commits on main
.husky/                         # Git hooks (pre-commit branch/validation guard)
schemas/                        # JSON Schema for frontend-skills-lock.json
.agents/skills/                 # repo-local skills and vendored skills
.agents/commands/               # canonical repo-local command templates
.claude/skills/                 # discovery symlinks for local/vendored skills
.claude/commands/               # discovery symlinks for canonical commands
.opencode/commands/             # discovery symlinks for canonical commands
.github/                        # CI workflow and PR template
frontend-skills-lock.json       # package version manifest (single source of truth)
skills-lock.json                # lockfile for vendored skills
README.md                       # skill catalog and consumption guide
```

## Owner documents

- [docs/skill-architecture.md](docs/skill-architecture.md) — skill ownership, boundaries, contract, and formatting.
- [docs/authoring.md](docs/authoring.md) — editorial, source, version-gate, TypeScript, security, and verification
  rules.
- [docs/metadata.md](docs/metadata.md) — documentation frontmatter fields, status values, tags, and related paths.
- [docs/index.md](docs/index.md) — documentation map.
- [docs/scripts.md](docs/scripts.md) — validator and example harness tooling layout.
- [docs/tools/index.md](docs/tools/index.md) — CLI tool guides.
- [docs/research/version-matrix.md](docs/research/version-matrix.md) — verified version baseline and deprecations.

## Rules

- Implement only the active task's declared scope; preserve unrelated user changes and never overwrite them.
- Authored skills live in `skills/`; local and vendored skills stay in `.agents/skills/`. Do not modify or review
  vendored skills listed in `skills-lock.json` or their `.claude/skills` symlinks; never edit `skills-lock.json`.
- Canonical local command templates live in `.agents/commands/` and are symlinked per file into `.claude/commands/` and
  `.opencode/commands/`; edit only the canonical files.
- No skill may require or link to a sibling skill. Optional handoffs name the companion and include a fallback.
- Follow the version gates in `docs/authoring.md`; deprecated or experimental APIs appear only in labeled migration or
  anti-pattern notes.
- Use Prettier (`printWidth` 120) and `markdownlint-cli2`; use Mermaid diagrams, not ASCII art. Do not reformat
  `docs/research/`, `.claude/`, `.opencode/commands/`, or vendored skills under `.agents/skills/` listed in
  `skills-lock.json`; repo-local skills under `.agents/skills/` and commands under `.agents/commands/` are maintained
  source.
- Every authored skill reference under `skills/` ends with primary sources and an access date.
- Do not copy forward: Redux's `force-dynamic` example, RTK Query's Pages Router `next-redux-wrapper` SSR recipe,
  WAI-ARIA 1.3 (target 1.2), or Next.js 16.5 experimental defaults.
- Keep local plans under `.superpowers/plans/<YYYY-DD-MM>-<NNN>-<slug>.md`; `.superpowers/` is ignored scratch. Stage
  explicit files only; never commit unrelated files. Never push unless explicitly requested.
- Never bypass pre-commit hooks with `--no-verify` or `HUSKY=0`; fix the failing check or move to a feature branch.
- Keep docs in sync with code, and update this Repository map whenever files or directories are added, removed, or
  renamed.

## Validation

Run relevant checks before claiming work is complete. The full command matrix, example verification procedure, and
maintainer details live in `docs/authoring.md` and the local `frontend-skills-maintainer` skill. Minimum gates:
`pnpm test` and `pnpm run validate`.
