---
title: React Skill Design
description:
  'Design record for the standalone React 19.3 skill: scope, reference set, ownership boundaries, and validation
  expectations.'
status: approved
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - design
  - react
related:
  - docs/research/react.md
  - docs/skill-architecture.md
  - docs/authoring.md
---

# React Skill Design

## Intent

Add a standalone `react` skill for building, reviewing, and debugging current React 19 applications without depending on
Next.js, Redux, or Tailwind guidance. The skill owns React API and component semantics; framework behavior stays with
`nextjs`.

Implemented at [skills/react/SKILL.md](../../skills/react/SKILL.md).

## Goals

- Teach current React 19 patterns: pure components, Effects for external systems, Actions for forms, transitions for
  non-urgent work, and compiler memoization instead of blanket manual memo hooks.
- Cover component architecture, hooks, custom and async hooks, memory safety, forms, rendering, transitions, error
  handling, React Compiler, RSC/Server Functions, React DOM APIs, SSR/hydration, security, TypeScript, and testing.
- Route each task to one or two focused references and keep the main skill file a compact router.
- Require a project check for versions, compiler/lint setup, rendering target, tests, and existing structure before
  applying guidance.
- Keep every example strict TypeScript with cleanup for external resources and labeled anti-patterns.
- Stay self-contained with named optional companions and concrete fallback floors.

## Non-goals

- Next.js routing, caching, Cache Components, Server Action transport, or deployment behavior.
- Redux Toolkit or RTK Query state and cache design.
- Tailwind syntax, WCAG conformance criteria, Core Web Vitals budgets, or general debugging method.
- React 18.3–19.2 upgrade sequencing, which is owned by `react-migration`.
- Treating experimental APIs such as taint as required for normal applications.

## Anti-goals

The skill fails if it:

- duplicates Next.js framework rules or treats framework rendering as standalone React DOM behavior;
- presents legacy React APIs, removed patterns, or experimental APIs as current defaults;
- requires manual memoization without checking whether React Compiler is enabled;
- shows examples without cleanup, cancellation, or stale-response protection where resources are acquired;
- uses `any`, suppresses type errors, or omits error-path behavior from examples;
- loads every reference for every task instead of routing to the owning concern;
- links to a sibling skill or makes another skill a hard requirement.

## Constraints

- Baseline: React 19.3.1, React DOM 19.3.1, React Compiler 1.0.0, TypeScript 7.1.2 strict; matching React 19 type
  packages and current `eslint-plugin-react-hooks`.
- References are flat files under `references/`, routed exactly once from `SKILL.md`; the repository skill contract and
  file budgets apply.
- React owns React API semantics. Companion skills are named without links, and every handoff includes a local fallback.
- Version-sensitive claims are backed by [docs/research/react.md](../research/react.md) and primary React sources.

## Approaches considered

1. **Flat references routed from `SKILL.md`. Chosen.** Keeps the judgment layer small while allowing one concern per
   reference and progressive disclosure.
2. **One large React reference.** Rejected: it exceeds the budget and forces every task to load unrelated compiler, SSR,
   security, and state guidance.
3. **Versioned reference sets like `react-migration`.** Rejected: this skill targets one current baseline rather than a
   sequence of upgrade steps; version gates live in the project check.

## Skill structure

```text
skills/react/
  SKILL.md
  references/
    component-architecture.md
    components-and-state.md
    hooks-and-effects.md
    custom-hooks.md
    async-hooks.md
    external-store-hooks.md
    memory-safety.md
    forms-and-actions.md
    forms-validation-and-optimistic.md
    rendering-and-transitions.md
    view-transitions-and-fragment-refs.md
    compiler-and-lint.md
    error-handling.md
    server-components-and-functions.md
    dom-client-and-resources.md
    ssr-and-hydration.md
    security-and-csp.md
    testing.md
```

| Reference                               | Responsibility                                                                                             |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `component-architecture.md`             | Component decomposition, one component per file, folder/file layout, naming.                               |
| `components-and-state.md`               | Props, children, state composition, Context, refs, keys, TypeScript props.                                 |
| `hooks-and-effects.md`                  | Full current hook set, Rules of Hooks, Effects, cleanup, `useEffectEvent`.                                 |
| `custom-hooks.md`                       | Hook extraction, return types, placement, cleanup, tests.                                                  |
| `async-hooks.md`                        | Async hook state, AbortController, stale guards, rendered tests.                                           |
| `external-store-hooks.md`               | `useSyncExternalStore`, server snapshots, listener cleanup.                                                |
| `memory-safety.md`                      | Cleanup by resource type, cancellation, bounded caches, SSR/module state.                                  |
| `forms-and-actions.md`                  | Actions, `useActionState`, `useFormStatus`, progressive enhancement, reset.                                |
| `forms-validation-and-optimistic.md`    | FormData narrowing, payload actions, `useOptimistic` error recovery, validation boundaries.                |
| `rendering-and-transitions.md`          | Purity, lists, `lazy`, Suspense, `use`, transitions, `Activity`, `Profiler`, Strict Mode.                  |
| `view-transitions-and-fragment-refs.md` | View transitions, transition types, fragment refs, `FragmentInstance`.                                     |
| `compiler-and-lint.md`                  | React Compiler adoption/configuration, manual memo policy, Rules of React linting.                         |
| `error-handling.md`                     | Error boundaries, root callbacks, hydration recovery, owner stacks, event/async errors.                    |
| `server-components-and-functions.md`    | RSC and Server Function directives, serialization, Context, `cache`/`cacheSignal`, taint caveats.          |
| `dom-client-and-resources.md`           | Client roots, portals, `flushSync`, metadata hoisting, preload APIs.                                       |
| `ssr-and-hydration.md`                  | Standalone SSR/hydration, server/static rendering, streams, `bootstrapScripts`, `browser()`.               |
| `security-and-csp.md`                   | XSS/sanitization, Trusted Types, CSP, SSR escaping, RSC boundaries, redaction.                             |
| `testing.md`                            | Testing Library, `user-event`, async `act`, Strict Mode, Suspense/actions/errors/hydration/compiler tests. |

## Ownership and routing

- `react` owns component and hook semantics, architecture, rendering, React DOM APIs, RSC/Server Function API semantics,
  compiler/lint operation, security boundaries, and React testing.
- `nextjs` owns App Router routing, caching, Server Action transport, and framework deployment. `react-migration` owns
  stepwise upgrades; Redux and RTK Query own state and cache; accessibility, performance, and debugging own their
  cross-cutting methods.
- `SKILL.md` routes one or two references per task and states a fallback for each optional companion.

## Validation

- Check the project's installed React versions, compiler/lint setup, rendering target, tests, and conventions before
  applying guidance.
- Verify strict TypeScript examples, cleanup paths, and anti-pattern labeling against the example verification
  procedure.
- Confirm version-sensitive guidance against the research note and primary React/React DOM sources before changing it.
- Validate the skill with the repository validator and keep references within the file budget and source rules.
