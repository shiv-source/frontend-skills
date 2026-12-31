---
title: Frontend Skills Documentation
description: Documentation entry point and navigation map for the frontend engineering skills repository.
status: guide
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - index
  - navigation
  - architecture
related:
  - docs/skill-architecture.md
  - docs/authoring.md
  - docs/research/index.md
---

# Frontend Skills Documentation

Documentation entry point for the frontend engineering skills repository. Use this page to find the right document
without loading the whole repository.

## Start here

| Reader                  | Read first                                                                      | Then                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Skill consumer          | [README](../README.md)                                                          | Install skills, copy a usage prompt, or follow [integration recipes](integration-recipes.md).                |
| AI agent                | [Repository policy](../AGENTS.md)                                               | Read the matching normative document below.                                                                  |
| Contributor or reviewer | [Skill architecture](skill-architecture.md) and [Authoring guide](authoring.md) | Review the normative documents and skill validation commands.                                                |
| Evidence check          | [Research index](research/index.md)                                             | Load only the topic files needed for the task; check the verification date before relying on version claims. |

The repository contains the completed research, normative architecture and authoring contract, nine authored skills
under `skills/`, the top-level README, integration recipes, validation tooling/tests, and design records.

## Project guides

| Document                                      | Use it for                                                                                                          |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [README](../README.md)                        | Skill catalog, installation/consumption commands, usage prompts, repository layout, maintenance.                    |
| [Integration recipes](integration-recipes.md) | Cross-skill recipes for React/React migration/Next.js/Redux/RTK Query/Tailwind/accessibility/performance/debugging. |
| [Skill architecture](skill-architecture.md)   | Ownership matrix, skill boundaries, frontmatter/file-budget contract, required structure, formatting.               |
| [Design records](design/index.md)             | Index of design records for authored and repository-local skills: rationale, structure, and boundaries.             |
| [Authoring guide](authoring.md)               | Editorial/formatting standards, version gates, source allowlist, TypeScript/security, verification.                 |
| [Documentation metadata](metadata.md)         | Frontmatter fields, status values per directory, tags, and related paths for docs.                                  |
| [Version manifest](version-manifest.md)       | Manifest shape, field meanings, lockstep groups, update workflow, and release-watch issue behavior.                 |
| [Validation scripts](scripts.md)              | TypeScript validator modules, example harness layout, dependency rules, change workflows, tests.                    |
| [Tool guides](tools/index.md)                 | Usage, flags, checks, output, exit codes, and tests for every CLI tool under `tools/`.                              |
| [Repository policy](../AGENTS.md)             | Rules for agents working in this repository and links to the owner documents.                                       |

## Current baseline

Verified on **2026-12-30** from npm metadata, official documentation, and release notes. See
[version-matrix.md](research/version-matrix.md) for requirements and deprecations.

| Area          | Baseline                                         |
| ------------- | ------------------------------------------------ |
| React         | React and React DOM 19.3.1; React Compiler 1.0.0 |
| Next.js       | 16.5.3 App Router; Node.js ≥ 20.9.0              |
| State         | Redux Toolkit 2.17.0; React Redux 9.3.3          |
| Styling       | Tailwind CSS 4.3.5                               |
| Language      | TypeScript 7.1.2, strict mode                    |
| Accessibility | WCAG 2.2 AA; WAI-ARIA 1.2 Recommendation         |
| Performance   | Stable Core Web Vitals: LCP, INP, CLS            |

## Research map

The research directory is the evidence base for skill claims. It is not the operational skill guidance and is not
installed into consumer projects.

| Document                                       | Use it for                                                                                                |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| [Research index](research/index.md)            | Topic map, baseline snapshot, open issues, and the rules for reading the corpus.                          |
| [Conventions](research/conventions.md)         | Agent Skills layout, frontmatter limits, progressive disclosure, and repository placement rules.          |
| [Version matrix](research/version-matrix.md)   | Current versions, minimum requirements, deprecated APIs, and proposed skill version gates.                |
| [Architecture](research/architecture.md)       | Skill ownership, dependency direction, composition scenarios, and validation strategy.                    |
| [React](research/react.md)                     | React 19.3 APIs, compiler, rendering, forms, SSR, and testing considerations.                             |
| [React migration](research/react-migration.md) | Stepwise React 18.3 → 19.0, 19.0 → 19.1, 19.1 → 19.2, and 19.2 → 19.3 patch evidence, probes, and checks. |
| [Next.js](research/nextjs.md)                  | Next.js 16.5 App Router, Cache Components, boundaries, security, and tooling.                             |
| [Redux Toolkit](research/redux-toolkit.md)     | Store design, TypeScript, React bindings, SSR, and Next.js integration.                                   |
| [RTK Query](research/rtk-query.md)             | Endpoint cache, current 2.x behavior, framework integration, and SSR limits.                              |
| [Tailwind CSS](research/tailwind-css.md)       | v4.3 setup, CSS-first configuration, tokens, variants, and source scanning.                               |
| [Accessibility](research/accessibility.md)     | WCAG 2.2 AA, WAI-ARIA 1.2, APG patterns, and testing.                                                     |
| [Web performance](research/web-performance.md) | Core Web Vitals, field and lab diagnosis, and optimization levers.                                        |
| [Debugging](research/debugging.md)             | Investigation workflow and current browser, React, Next.js, and Redux tools.                              |

## Repository layout

```text
README.md                          # skill catalog, install/usage, maintenance
frontend-skills-lock.json          # tracked skill package versions (single source of truth)
skills-lock.json                   # lockfile for vendored skills
schemas/frontend-skills-lock.schema.json # manifest JSON Schema
skills/<name>/SKILL.md             # nine authored skills
skills/<name>/references/*.md      # focused, on-demand flat references
skills/<name>/<major>.<minor>-to-<major>.<minor>/ # root-level reference set (index + parts)
docs/index.md                      # this documentation map
docs/skill-architecture.md         # normative ownership and skill contract
docs/authoring.md                  # normative editorial and verification rules
docs/metadata.md                   # docs frontmatter fields, statuses, tags, and related paths
docs/version-manifest.md           # manifest fields, groups, update and release-watch workflow
docs/scripts.md                    # validator and example harness tooling architecture
docs/tools/                        # per-tool CLI guides (validate-skills, validate-docs, etc.)
docs/integration-recipes.md        # cross-skill composition recipes
docs/design/                       # design records for authored and repository-local skills
docs/research/                     # source-backed research
.github/                           # CI validation workflow and PR template
.husky/                            # pre-commit branch protection and validation hook
scripts/protect-main-branch.sh     # pre-commit guard that blocks direct commits on main
tools/                             # validators, harness, shared modules, co-located tests
package.json, pnpm-workspace.yaml  # pnpm scripts, workspace, pinned tooling
pnpm-lock.yaml, tsconfig.json      # workspace lockfile and TypeScript config
.markdownlint-cli2.jsonc           # Markdown lint configuration
.prettierrc                        # Prettier formatting (printWidth 120)
.agents/skills/                    # local and vendored skills; vendored skills in skills-lock.json are read-only
.agents/commands/                  # canonical repo-local command templates
.claude/skills/                    # discovery symlinks for local/vendored skills
.claude/commands/                  # discovery symlinks for canonical commands
.opencode/commands/                # discovery symlinks for canonical commands
```

Authored skills live under `skills/`. Repo-local skills and canonical commands live under `.agents/`; vendored skills
listed in `skills-lock.json` and its entries are not modified by authored skill tasks.

## Validation

- `pnpm test` — validator tests.
- `pnpm run typecheck` — TypeScript typecheck for tools/.
- `pnpm run validate` — typecheck, docs links and metadata, manifest checks, existing skills, Markdown lint, Prettier
  format check.
- `pnpm run validate:all` — strict nine-skill validation, copy-isolation smoke check, docs links and metadata, lint,
  format.
- `pnpm run validate:manifest` — JSON manifest/drift validation plus npm freshness per package/release line; use
  `--text`, `--fail-on-outdated`, or `--create-issues` (with `GITHUB_TOKEN` and `GITHUB_REPOSITORY`).
- `pnpm run sync:example-deps` — regenerate the pinned example dependency workspace from the manifest.
- `pnpm run check:releases` — alias for `validate:manifest --text`.
- `pnpm run verify:examples` — strict TypeScript example harness with Vitest/framework fixture checks against the
  generated dependency workspace.
- `pnpm run lint:md` / `pnpm run format:check` — Markdown lint and Prettier check.

## Evidence and maintenance rules

1. Start with official documentation, release notes, specifications, and npm metadata. Record the access date for every
   version claim.
2. Re-check release notes before publishing or refreshing a skill. Replace stale guidance instead of adding a second
   version beside it.
3. Keep framework ownership separate. React owns React, Next.js owns framework behavior, Redux Toolkit owns client
   state, and RTK Query owns server-state cache. Accessibility, performance, and debugging own cross-cutting criteria
   and methods.
4. Do not put required sibling dependencies or cross-skill relative links inside a skill. Optional handoffs name the
   companion skill and include a local fallback.
5. Keep the version matrix, README, and this documentation map current when versions or layout change.
