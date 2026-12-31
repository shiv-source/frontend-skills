---
title: Frontend Skills Research Index
description: Topic map, baseline snapshot, open issues, and reading rules for the research corpus.
status: research
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - research
  - index
  - navigation
related:
  - docs/index.md
  - docs/research/architecture.md
  - docs/research/conventions.md
  - docs/research/version-matrix.md
---

# Frontend Skills Research Index

Evidence base for the nine frontend engineering skills. Facts were verified on
**2026-12-30** from official documentation, release notes, and npm package
metadata. This directory is research input, not an installed skill and not the
final operating guidance. The nine authored skills under `skills/` own the instructions.

## Read this first

- **AI agents:** read this index, then load only the topic files needed for the
  current task. Treat every version claim as verified only for the date above.
- **Human contributors:** use the topic map to review scope and source quality
  before approving or editing a skill.
- **Do not bulk-load the directory.** Each topic file is written to stand alone.

## Topic map

| File | Read when | Main conclusion |
| --- | --- | --- |
| [conventions.md](conventions.md) | Creating or validating skill files | Use the Agent Skills layout and frontmatter rules; authored skills live under `skills/`, installed skills stay under `.agents/skills/`. |
| [version-matrix.md](version-matrix.md) | Choosing supported versions or APIs | Current stable baseline is React 19.3, Next.js 16.5, Redux Toolkit 2.17, Tailwind CSS 4.3, TypeScript 7.1, and WCAG 2.2 AA. |
| [react.md](react.md) | Writing React guidance | React 19.3 adds stable View Transitions and Fragment refs; React 19.2 contributes Activity and `useEffectEvent`. |
| [react-migration.md](react-migration.md) | Planning or reviewing a React 18.3 → 19.0, 19.0 → 19.1, 19.1 → 19.2, or 19.2 → 19.3 upgrade | Evidence-backed patch windows, change IDs, runtime probes, and migration triggers for stepwise React upgrades. |
| [nextjs.md](nextjs.md) | Writing Next.js guidance | Next.js 16.5 uses Cache Components as the recommended model and App Router as the current surface; Pages Router recipes do not transfer. |
| [redux-toolkit.md](redux-toolkit.md) | Writing Redux state guidance | Use a per-request store factory and isolate client state; Redux docs' older `dynamic` example conflicts with Cache Components. |
| [rtk-query.md](rtk-query.md) | Writing data-fetching guidance | RTK Query is a client cache. There is no stable App Router SSR recipe; server data belongs in Server Components or loaders. |
| [tailwind-css.md](tailwind-css.md) | Writing styling guidance | Tailwind CSS 4.3 is CSS-first and build-time; v3 config patterns are migration material, not defaults. |
| [accessibility.md](accessibility.md) | Writing accessibility guidance | Target WCAG 2.2 AA and WAI-ARIA 1.2; WAI-ARIA 1.3 is still a Working Draft. |
| [web-performance.md](web-performance.md) | Writing performance guidance | Measure field LCP ≤ 2.5 s, INP ≤ 200 ms, and CLS ≤ 0.1 at p75; optimize the actual bottleneck. |
| [debugging.md](debugging.md) | Writing debugging guidance | Start from evidence and reproducibility; current Next.js and React tools expose runtime, cache, and rendering evidence directly. |
| [architecture.md](architecture.md) | Defining skill ownership or reviewing overlap | Keep one owner per concept and direct optional handoffs down an acyclic dependency graph. |

## Verified baseline

| Area | Current stable baseline | Source of truth |
| --- | --- | --- |
| React | React / React DOM 19.3.1; React Compiler 1.0.0 | npm, react.dev |
| Next.js | Next.js 16.5.3; Node.js ≥ 20.9.0 | npm, nextjs.org |
| State | Redux Toolkit 2.17.0; React Redux 9.3.3 | npm, redux.js.org |
| Styling | Tailwind CSS 4.3.5 and matching first-party packages | npm, tailwindcss.com |
| Language | TypeScript 7.1.2; strict mode required | npm, Next.js release notes |
| Accessibility | WCAG 2.2 AA; WAI-ARIA 1.2 Recommendation | W3C |
| Web performance | LCP, INP, CLS as stable Core Web Vitals | web.dev |

Detailed versions, minimums, and deprecations are in
[version-matrix.md](version-matrix.md).

## Research rules

1. **Official sources first.** Product docs, release notes, specifications, and
   npm metadata outrank blog posts, tutorials, and model memory.
2. **Version every claim.** A current skill must not present a removed or
   deprecated API as the default. Older approaches appear only as explicit
   migration notes or anti-patterns.
3. **Separate facts from skill decisions.** Each topic file distinguishes
   observed upstream facts from implications for the skill.
4. **Record the date.** Re-check the linked release notes and docs before a
   release, and replace stale guidance rather than appending to it.
5. **Do not assume framework recipes compose.** Next.js, React, and Redux
   publish independent guidance; conflicts are called out in the topic files.

## Authoring resolutions

- The Redux "Usage with Next.js" guide still includes
  `export const dynamic = 'force-dynamic'`. Under Next.js 16 Cache Components,
  that export errors. The Next.js skill is authoritative for caching; the
  Redux integration reference must not copy the old line.
- RTK Query's SSR page documents the Pages Router plus `next-redux-wrapper`
  and labels generic SSR support unstable. It has no stable React Server
  Components/App Router procedure. The RTK Query skill must say so rather than
  inventing one.
- Next.js 16.5 ships experimental Go Route Handlers, Go Proxy, offline
  behavior, and image-optimization safe mode. These are not baseline guidance.
- Git was initialized on branch `main` during planning. The nine skills are
  authored and hardened on `feat/frontend-skills-hardening`; research notes are
  evidence input and owning skills hold the current instructions.
- No compile-fixture workspace is committed. The plan requires representative
  runnable examples to be typechecked and Tailwind output compiled in a
  temporary workspace outside the repository against the exact versions in the
  version matrix, with results recorded in task commits. The validator and `npm run verify:examples` enforce
  the machine-checkable skill/documentation contract and runnable examples.
