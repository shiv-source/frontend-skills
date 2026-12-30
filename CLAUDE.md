# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

This is a documentation and Agent Skills repository, not an application. It authors eight standalone, version-gated
frontend skills under `skills/`: `react`, `nextjs`, `accessibility`, `web-performance`, `redux-toolkit`, `rtk-query`,
`tailwind-css`, and `debugging`. The repository also ships a skill catalog README, integration recipes, research, and
validation tooling.

`.plan/PLAN.md` is the operational entry point for task progress, the exact skill contract, the common definition of
done, the example-verification procedure, and commit requirements. Check the active task before editing.

Skills hardening tasks H00–H23 and their status, steps, and acceptance live in
[.plan/SKILLS-HARDENING-PLAN.md](.plan/SKILLS-HARDENING-PLAN.md) and are registered in `.plan/PLAN.md`; each hardening
commit updates its task status in both places (the canonical `.plan/PLAN.md` row plus the hardening plan's mirror).

## Normative documents

- [AGENTS.md](AGENTS.md) — repository policy for agents.
- [docs/skill-architecture.md](docs/skill-architecture.md) — ownership, skill contract, formatting rules, and validation
  strategy.
- [docs/authoring.md](docs/authoring.md) — editorial, source, version-gate, TypeScript, security, and verification
  rules.
- [docs/index.md](docs/index.md) — repository documentation map.
- [README.md](README.md) — skill catalog, installation/usage, and maintenance overview.
- [docs/integration-recipes.md](docs/integration-recipes.md) — cross-skill composition recipes.
- [docs/research/index.md](docs/research/index.md) — dated, source-backed research. The verified baseline date is
  2026-12-30; re-check official sources before changing version-sensitive guidance. Research is evidence, not installed
  guidance.
- [.plan/PLAN.md](.plan/PLAN.md) — tasks, progress, skill contract, and validation rules.
- [.plan/SKILLS-HARDENING-PLAN.md](.plan/SKILLS-HARDENING-PLAN.md) — registered hardening tasks H00–H23, status, work
  items, and closure evidence.

Follow the normative documents rather than duplicating their limits here. Keep `CLAUDE.md` as a short pointer and
refresh it when the repository layout changes.

Skill source lives under `skills/`. `.agents/skills/` holds locally installed/vendored skills and must stay intact:
never edit the vendored `modern-web-guidance` skill, its `.claude/skills` symlink, or `skills-lock.json`. `.plans/` is
ignored local scratch and must not be committed.

## Working rules

- Read the active task, its research topic, and existing files before editing.
- Implement only the declared scope plus the task's progress-row update in `.plan/PLAN.md`.
- No skill may require or link to a sibling skill. Optional handoffs name the companion skill and include a
  self-contained fallback.
- Follow the version gates in `docs/research/version-matrix.md`; teach current stable APIs and treat deprecated or
  experimental APIs only as migration or anti-pattern notes unless explicitly labeled.
- Follow the formatting rules in [docs/skill-architecture.md](docs/skill-architecture.md) and
  [docs/authoring.md](docs/authoring.md): Prettier and `markdownlint-cli2` must pass, and diagrams use Mermaid rather
  than ASCII art. Never reformat vendored or research content.
- Do not copy these known conflicts forward:
  - Redux's Next.js `dynamic = 'force-dynamic'` example conflicts with Next.js 16 Cache Components.
  - RTK Query's Pages Router `next-redux-wrapper` SSR recipe does not apply to the App Router; RTK Query is client-side
    there.
  - WAI-ARIA 1.3 is a draft; target WAI-ARIA 1.2.
  - Next.js 16.5 experimental features are not default guidance.
- Don't modify the vendored installed skills or their lock file — `skills-lock.json`

## Commands

See [docs/authoring.md](docs/authoring.md) for the validation suite and the example verification procedure. On a fresh
clone, run `npm ci` and `npm ci --prefix tools/verify-examples/deps` before tests or example verification.

- `npm test` — validator tests.
- `npm run typecheck` — TypeScript typecheck for validator tools.
- `npm run validate` — typecheck, working-tree documentation, manifest checks, skills, Markdown lint, and formatting.
- `npm run validate:all` — strict eight-skill validation, isolation smoke check, documentation links, lint, and
  formatting.
- `npm run validate:manifest` — validate `frontend-skills-lock.json`, generated example deps, root tooling, and version
  drift in docs and skills.
- `npm run sync:example-deps` — regenerate `tools/verify-examples/deps/` from the manifest after a version change.
- `npm run check:releases` — report newer in-line and new-line package versions from npm; `--create-issues` opens
  deduplicated GitHub issues.
- `npm run lint:md` — Markdown lint.
- `npm run format:check` — Prettier format check; `npm run format` fixes files.
- `npx tsx tools/validate-skills/index.ts <skill-path>` — validate one skill.
