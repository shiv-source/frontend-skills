# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project shape

This is a documentation and Agent Skills repository, not an application. It authors eight standalone, version-gated frontend skills under `skills/`: `react`, `nextjs`, `accessibility`, `web-performance`, `redux-toolkit`, `rtk-query`, `tailwind-css`, and `debugging`. There is no runtime, package manager, or build configuration yet, and `skills/` is currently empty.

Read these in order when orienting:

1. `.plan/PLAN.md` — task breakdown, progress table, acceptance criteria, validation steps, and required commit messages. Check the current task and its declared file scope before editing.
2. `docs/index.md` — repository documentation map.
3. `docs/research/index.md` — source-backed research index for the verified stack.

`docs/research/` is the evidence base, not installed guidance. Its technical claims were verified on **2026-12-30**. Re-check official documentation and release notes before changing version-sensitive guidance. Skill source lives under `skills/`; `.agents/skills/` holds locally installed/vendored skills and must stay intact. In particular, never edit the vendored `modern-web-guidance` skill, its `.claude/skills` symlink, or `skills-lock.json`. `.plans/` is ignored local scratch and must not be committed.

## Skill architecture

- **One owner per concept.** React owns React fundamentals; Next.js owns App Router and framework behavior; Redux Toolkit owns client state; RTK Query owns server-state caching. Accessibility, web performance, and debugging own cross-cutting criteria and methods. Full ownership matrix and composition scenarios: `docs/research/architecture.md`.
- **Standalone and composable.** No skill may require a sibling skill, link to another skill's files, or use circular handoffs. Optional handoffs name the companion skill and include a self-contained fallback.
- **Progressive disclosure.** `SKILL.md` is a compact judgment layer and router (hard cap: 9,500 characters and 500 lines). Every reference must be linked directly from its `SKILL.md`, stay one level deep, fit within 9,500 characters, open with `## Read this when`, include a `**Version:**` line, and end with `## Sources`.
- **Current versions only.** Baselines are React 19.3.1, Next.js 16.5.3, Redux Toolkit 2.17.0, React Redux 9.3.3, Tailwind CSS 4.3.5, TypeScript 7.1.2, WCAG 2.2 AA, WAI-ARIA 1.2, and stable Core Web Vitals. Version gates and deprecations are in `docs/research/version-matrix.md`. Older APIs appear only as migration notes or anti-patterns.
- **Examples are strict TypeScript.** No `any`; validate external data from `unknown`; clean up Effects, listeners, observers, timers, subscriptions, and requests; never serialize secrets or unfiltered user data into client state or HTML. Show the preferred pattern first and label anti-patterns.

Known conflicts that must not be copied forward:

- Redux's Next.js guide uses `export const dynamic = 'force-dynamic'`, which errors under Next.js 16 Cache Components. Follow the Next.js Cache Components model instead.
- RTK Query's SSR documentation describes Pages Router + `next-redux-wrapper`; do not port that recipe to the App Router. RTK Query is client-side there; server data is fetched in Server Components.
- WAI-ARIA 1.3 is still a Working Draft; target 1.2.
- Next.js experimental features in 16.5 (Go Route Handlers, Go Proxy, offline behavior, image safe mode) are not default guidance.

## Commands and validation

There is no `package.json`, build, lint, or test command yet. T03 in `.plan/PLAN.md` adds dependency-free tooling with these commands:

- `npm run validate` — validate skill contracts and documentation links.
- `npm test` — run validator tests.
- `node scripts/validate-skills.mjs skills/<name>` — validate one skill.

Until that tooling exists, follow the active task's validation section in `.plan/PLAN.md`. Check relative Markdown links whenever adding or moving documentation, and update `docs/index.md` when repository documentation changes.

## Git workflow

- Implement one plan task at a time, using only its declared files and acceptance criteria.
- Run the task's validation steps before committing; do not commit incomplete work.
- Use the Conventional Commit message provided by the task. One independently understandable task per commit.
- Check `git status` before and after each commit. Do not amend commits, use destructive Git commands, commit unrelated files, or push to a remote unless explicitly requested.
- If `AGENTS.md` or `docs/authoring.md` exists, treat them as additional repository policy and follow them alongside this file.
