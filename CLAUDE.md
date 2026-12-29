# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

This is a documentation and Agent Skills repository, not an application. It authors eight standalone, version-gated frontend skills under `skills/`: `react`, `nextjs`, `accessibility`, `web-performance`, `redux-toolkit`, `rtk-query`, `tailwind-css`, and `debugging`.

`.plan/PLAN.md` is the operational entry point for task progress, the exact skill contract, the common definition of done, the example-verification procedure, and commit requirements. Check the active task before editing.

## Authoritative documents

- `.plan/PLAN.md` — tasks, progress, skill contract, and validation rules.
- `docs/index.md` — repository documentation map.
- `docs/research/index.md` — dated, source-backed research. The verified baseline date is 2026-12-30; re-check official sources before changing version-sensitive guidance. Research is evidence, not installed guidance.
- `docs/skill-architecture.md` and `docs/authoring.md` — normative ownership, progressive-disclosure, editorial, source, and verification rules once T02 creates them.
- `AGENTS.md` — repository policy once T02 creates it.

When those normative documents exist, follow them rather than duplicating their limits here. Keep `CLAUDE.md` as a short pointer and refresh it when the repository layout changes (T02 and T12 own this).

Skill source lives under `skills/`. `.agents/skills/` holds locally installed/vendored skills and must stay intact: never edit the vendored `modern-web-guidance` skill, its `.claude/skills` symlink, or `skills-lock.json`. `.plans/` is ignored local scratch and must not be committed.

## Working rules

- Read the active task, its research topic, and existing files before editing.
- Implement only the declared scope plus the task's progress-row update in `.plan/PLAN.md`.
- No skill may require or link to a sibling skill. Optional handoffs name the companion skill and include a self-contained fallback.
- Follow the version gates in `docs/research/version-matrix.md`; teach current stable APIs and treat deprecated or experimental APIs only as migration/anti-pattern notes unless explicitly labeled.
- Do not copy these known conflicts forward:
  - Redux's Next.js `dynamic = 'force-dynamic'` example conflicts with Next.js 16 Cache Components.
  - RTK Query's Pages Router `next-redux-wrapper` SSR recipe does not apply to the App Router; RTK Query is client-side there.
  - WAI-ARIA 1.3 is a draft; target WAI-ARIA 1.2.
  - Next.js 16.5 experimental features are not default guidance.

## Commands

Check `package.json` for available scripts. T03 introduces dependency-free tooling:

- `npm test` — validator tests.
- `npm run validate` — working-tree documentation and existing skill checks.
- `npm run validate:all` — strict eight-skill validation, isolation smoke check, and documentation links.
- `node scripts/validate-skills.mjs <skill-path>` — validate one skill.

If `package.json` is absent, use the validation section of the active task in `.plan/PLAN.md`. Check relative Markdown links when adding or moving documentation, and update `docs/index.md` when the documentation map changes.

## Git workflow

- One plan task per commit, using the task's Conventional Commit message; include only declared files plus the `.plan/PLAN.md` status update.
- Run the task's validation steps before committing; do not commit incomplete work.
- Check `git status --short` before and after each commit. Do not amend, rebase, force-push, or push unless explicitly requested.
