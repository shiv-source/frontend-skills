---
title: Design Records
description:
  Index of design records for authored and repository-local skills, including rationale, goals, non-goals, and
  constraints.
status: guide
updatedAt: '2027-01-01'
tags:
  - index
  - navigation
  - design
related:
  - docs/index.md
  - docs/skill-architecture.md
  - docs/metadata.md
---

# Design Records

Design records capture the rationale, goals, non-goals, and constraints for authored and repository-local skills before
implementation. The normative rules remain owned by [skill architecture](../skill-architecture.md) and the
[authoring guide](../authoring.md).

## Records

| Design                                                          | Status   | Use it for                                                                                 |
| --------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------ |
| [Accessibility skill design](accessibility-skill-design.md)     | Approved | WCAG 2.2 AA coverage, references, and framework-neutral boundaries for `accessibility`.    |
| [Code review skill design](code-review-skill-design.md)         | Approved | Shared review contract, report template, and thin shared PR/branch commands.               |
| [Debugging skill design](debugging-skill-design.md)             | Approved | Investigation workflow, tooling references, and ownership boundaries for `debugging`.      |
| [Next.js skill design](nextjs-skill-design.md)                  | Approved | App Router scope, Cache Components model, and reference set for `nextjs`.                  |
| [React skill design](react-skill-design.md)                     | Approved | React 19.3 scope, reference responsibilities, and boundaries for `react`.                  |
| [React migration skill design](react-migration-skill-design.md) | Approved | Rationale, reference-set contract, goals, non-goals, and boundaries for `react-migration`. |
| [Redux Toolkit skill design](redux-toolkit-skill-design.md)     | Approved | Client-state scope, SSR boundaries, and references for `redux-toolkit`.                    |
| [RTK Query skill design](rtk-query-skill-design.md)             | Approved | Server-state cache scope, SSR limits, and references for `rtk-query`.                      |
| [Tailwind CSS skill design](tailwind-css-skill-design.md)       | Approved | CSS-first setup, tokens, build integrations, and boundaries for `tailwind-css`.            |
| [Web performance skill design](web-performance-skill-design.md) | Approved | Core Web Vitals measurement, diagnosis, and verification for `web-performance`.            |

Record status follows the design lifecycle defined in [documentation metadata](../metadata.md): `draft`, `proposed`,
`approved`, `rejected`, or `superseded`.
