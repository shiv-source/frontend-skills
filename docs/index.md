# Frontend Skills Documentation

Documentation entry point for the frontend engineering skills repository. Use this page to find the right document
without loading the whole repository.

## Start here

| Reader                  | Read first                                                                      | Then                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| AI agent                | [Repository policy](../AGENTS.md)                                               | Read the active task in [.plan/PLAN.md](../.plan/PLAN.md) and the matching normative document below.         |
| Contributor or reviewer | [Skill architecture](skill-architecture.md) and [Authoring guide](authoring.md) | Review the [implementation plan](../.plan/PLAN.md) for task scope and progress.                              |
| Skill consumer          | `skills/<name>/SKILL.md` after implementation                                   | Follow the skill's route table; load only the references it names.                                           |
| Evidence check          | [Research index](research/index.md)                                             | Load only the topic files needed for the task; check the verification date before relying on version claims. |

The repository currently contains the completed research, the normative architecture and authoring contract, and the
implementation plan. The eight authored skills and the top-level README are added through the plan's task sequence.

## Normative guides

| Document                                    | Use it for                                                                                                                                    |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| [Skill architecture](skill-architecture.md) | Ownership matrix, skill boundaries, frontmatter and file-budget contract, required structure, formatting rules, validation strategy.          |
| [Authoring guide](authoring.md)             | Editorial and formatting standards, version gates, source policy and allowlist, TypeScript/security rules, example verification, maintenance. |
| [Repository policy](../AGENTS.md)           | Rules for agents working in this repository and links to the owner documents.                                                                 |
| [Implementation plan](../.plan/PLAN.md)     | Task breakdown, progress table, per-task acceptance criteria and validation steps.                                                            |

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

| Document                                       | Use it for                                                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [Research index](research/index.md)            | Topic map, baseline snapshot, open issues, and the rules for reading the corpus.                 |
| [Conventions](research/conventions.md)         | Agent Skills layout, frontmatter limits, progressive disclosure, and repository placement rules. |
| [Version matrix](research/version-matrix.md)   | Current versions, minimum requirements, deprecated APIs, and proposed skill version gates.       |
| [Architecture](research/architecture.md)       | Skill ownership, dependency direction, composition scenarios, and validation strategy.           |
| [React](research/react.md)                     | React 19.3 APIs, compiler, rendering, forms, SSR, and testing considerations.                    |
| [Next.js](research/nextjs.md)                  | Next.js 16.5 App Router, Cache Components, boundaries, security, and tooling.                    |
| [Redux Toolkit](research/redux-toolkit.md)     | Store design, TypeScript, React bindings, SSR, and Next.js integration.                          |
| [RTK Query](research/rtk-query.md)             | Endpoint cache, current 2.x behavior, framework integration, and SSR limits.                     |
| [Tailwind CSS](research/tailwind-css.md)       | v4.3 setup, CSS-first configuration, tokens, variants, and source scanning.                      |
| [Accessibility](research/accessibility.md)     | WCAG 2.2 AA, WAI-ARIA 1.2, APG patterns, and testing.                                            |
| [Web performance](research/web-performance.md) | Core Web Vitals, field and lab diagnosis, and optimization levers.                               |
| [Debugging](research/debugging.md)             | Investigation workflow and current browser, React, Next.js, and Redux tools.                     |

## Repository layout

```text
skills/<name>/SKILL.md             # authored skills
skills/<name>/references/*.md      # focused, on-demand references
docs/research/                     # source-backed research
docs/skill-architecture.md         # normative ownership and skill contract
docs/authoring.md                  # normative editorial and verification rules
docs/index.md                      # this documentation map
.plan/PLAN.md                      # task breakdown and progress
.agents/skills/                    # installed/local skills (left intact)
```

Authored skills live under `skills/`. Locally installed skills remain under `.agents/skills/`; the vendored
`modern-web-guidance` skill and its lockfile entry are not modified by authored skill tasks.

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
5. Track progress and task-level validation in the [implementation plan](../.plan/PLAN.md).
