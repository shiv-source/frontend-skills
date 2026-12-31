---
title: Skill Architecture
description: Research-backed proposal for skill ownership, dependency direction, composition, and validation, superseded by the normative skill architecture and authoring guide.
status: research
updatedAt: '2027-01-01'
tags:
  - research
  - architecture
  - ownership
related:
  - docs/research/conventions.md
  - docs/research/version-matrix.md
  - docs/research/index.md
  - docs/skill-architecture.md
  - docs/authoring.md
---

# Skill Architecture

This research-backed proposal is superseded by the normative
[Skill Architecture](../skill-architecture.md) and
[Authoring Guide](../authoring.md). Its inputs were [conventions.md](conventions.md),
[version-matrix.md](version-matrix.md), and the topic files linked from
[index.md](index.md).

## Goals

- Eight standalone skills under `skills/` that install and work independently.
- No hard sibling dependencies and no circular knowledge ownership.
- Context-efficient progressive disclosure: a compact judgment layer plus
  focused references loaded on demand.
- Current, version-gated guidance backed by official sources.
- Correct composition for standalone React, standalone Next.js, Redux Toolkit,
  RTK Query, Tailwind, and cross-cutting accessibility, performance, and
  debugging work.

## Ownership matrix

| Skill | Owns | Explicitly does not own | Optional companions it may name |
| --- | --- | --- | --- |
| `react` | Component model, state, hooks, Effects, refs, Context, Actions/forms, transitions, Suspense, Activity, ViewTransition, React Compiler, React DOM SSR primitives, React TypeScript patterns | Next.js routing and caching; Redux architecture; accessibility criteria; performance metrics; debugging workflow | `accessibility`, `web-performance`, `debugging` |
| `nextjs` | App Router conventions, Server/Client boundaries, Cache Components, Next navigation/prefetching, Server Actions and Route Handlers integration, Proxy, metadata, Next build/runtime behavior | General React fundamentals; Redux store design; accessibility criteria; performance metrics; debugging process | `react`, `accessibility`, `web-performance`, `debugging` |
| `redux-toolkit` | Client state modeling, store/slices/selectors/middleware, React Redux bindings, per-request store and SSR state transfer, Next.js client-store boundary | Server-state caching; React hooks semantics; Next.js caching model; RTK Query endpoint design | `react`, `nextjs` |
| `rtk-query` | API cache, endpoints, request lifecycle, tag invalidation, mutations, optimistic updates, client/store and framework cache integration, SSR limits | General client-state architecture; React/Next semantics; Next.js server caching; security policy | `redux-toolkit`, `react`, `nextjs` |
| `tailwind-css` | CSS-first configuration, tokens, utilities, variants, container queries, source scanning, class composition | Component semantics, framework rendering, WCAG criteria, Core Web Vitals methodology | `accessibility`, `web-performance`, `debugging` |
| `accessibility` | WCAG 2.2 AA, WAI-ARIA 1.2/APG patterns, semantics, keyboard, focus, forms, perception, motion, assistive-tech testing | Framework APIs, CSS utility syntax, performance budgets, debugging workflow | None required |
| `web-performance` | Core Web Vitals, field/lab measurement, LCP/INP/CLS diagnosis, budgets, loading and interaction strategy | React/Next/Tailwind API rules; general debugging process | None required |
| `debugging` | Investigation method, evidence collection, browser/React/Next/Redux diagnostics, fix verification | Correct framework or library semantics; conformance criteria; metric definitions | None required |

### Boundary rules

1. **React owns React.** Next.js does not re-teach hooks, component
   composition, or React state modeling. It teaches how the framework renders,
   caches, and composes React.
2. **Next.js owns framework behavior.** It owns App Router boundaries, Cache
   Components, Server Actions integration, Proxy, and Next-specific SSR. It
   does not restate React fundamentals.
3. **Redux owns client state; RTK Query owns server state.** Do not put API
   responses in both caches. Redux may say server cache is out of scope without
   defining RTK Query. RTK Query composes on top of the Redux store.
4. **Cross-cutting skills own criteria and method.** Accessibility owns
   accessibility requirements, web performance owns measurement and budgets, and
   debugging owns investigation. Framework skills show how to implement inside
   their APIs and point to the cross-cutting skill by name.
5. **No hard dependencies.** Every skill includes enough local context and a
   minimal fallback so it remains useful when no companion is installed.
6. **No cross-skill file links.** Optional handoffs use the companion skill's
   name, not a relative path. This keeps every skill installable on its own and
   makes the link graph acyclic by construction.

## Dependency direction

```text
react
  ↑ (optional)
nextjs
  ↑ (optional)
redux-toolkit
  ↑ (optional)
rtk-query

tailwind-css      (standalone)
accessibility     (standalone)
web-performance   (standalone)
debugging         (standalone)
```

- `rtk-query` may depend conceptually on `redux-toolkit`, and both may compose
  with React and Next.js. The store skill does not depend on RTK Query.
- Framework skills may hand off to accessibility, performance, and debugging
  for deeper work. Those three never require a framework skill.
- No skill requires another to load its references. A missing companion means
  "apply this skill's self-contained floor", not "fail".

## Progressive disclosure contract

This section records the research proposal. The normative contract lives in
`docs/skill-architecture.md` and `docs/authoring.md` after T02 and supersedes
any looser wording here.

- `SKILL.md` is a judgment layer and router: **hard cap 9,500 characters and 500
  lines**. Each focused, one-concern reference has the same hard cap.
- Each `SKILL.md` has:
  - frontmatter allowlist (`name`, `description`, `license`, `compatibility`,
    `metadata`, `allowed-tools`), with a required 1–1,024-character description
    starting with `Use when`;
  - a `**Version:**` line naming the verified versions;
  - a short principle;
  - `## Project check` for installed versions, configuration, conventions, and
    commands;
  - `## Route the task`, a table mapping each task to one or two references and
    linking every reference directly;
  - `## Scope and fallback`, including what is excluded, optional companions
    named without links, and a self-contained fallback floor;
  - `## Validation` with concrete commands, checks, and source expectations.
- References are one level deep. Each reference is one concern per file and:
  - is linked directly from `SKILL.md`;
  - opens with `## Read this when`;
  - carries a `**Version:**` line;
  - ends with `## Sources` containing at least one primary source and an
    `Accessed YYYY-MM-DD` date;
  - does not link to another reference or skill, and does not chain.
- No reference chains. No hidden second-level files. No shared "core" skill.
  Primary sources are official documentation, official release notes,
  specifications, official package metadata, and official organization release
  notes; blogs are supplemental.

## Version policy

- State the supported baseline explicitly and check the project's installed
  versions before applying APIs.
- Below the baseline: recommend the upgrade path and do not apply newer APIs
  as if they exist. Do not write tutorials for older lines.
- Separate stable APIs from experimental ones. Experimental Next.js features
  (Go Route Handlers, Go Proxy, offline behavior, image safe mode) are opt-in
  notes at most, not default guidance.
- Follow existing repository conventions for untouched code; the skill governs
  changed and new code.

Proposed gates:

| Skill | Current target | Minimum for current guidance |
| --- | --- | --- |
| `react` | 19.3.x | 19.3+ |
| `nextjs` | 16.5.x | 16.5+ |
| `redux-toolkit` | 2.17.x | 2.17+ |
| `rtk-query` | RTK 2.17.x | 2.17+ |
| `tailwind-css` | 4.3.x | 4.3+ |
| `accessibility` | WCAG 2.2 AA / WAI-ARIA 1.2 | standards-based |
| `web-performance` | stable LCP/INP/CLS | standards-based |
| `debugging` | current stable tool lines | version-matched docs |

## Example and code standards

- All code is TypeScript-first and strict; no `any` escapes in examples.
- Treat external data as `unknown`, validate at boundaries, then narrow.
- Examples must clean up Effects, event listeners, observers, subscriptions,
  timers, and in-flight requests. Use `AbortController` for cancellation.
- Never serialize secrets, tokens, or unfiltered user data into client HTML,
  RSC props, Redux preloaded state, or RTK Query cache.
- Generated HTML must escape serialized state; avoid hand-built inline scripts
  when the framework offers a safe boundary.
- Show the preferred pattern first. Anti-patterns belong in a clearly labeled
  section or inline "Avoid" note, never as the main example.
- Keep snippets short enough to verify against current types. If an API is
  version-sensitive, say so next to the example.

## Composition scenarios

| Scenario | Skill combination |
| --- | --- |
| Standalone React SPA | `react`; add `accessibility`, `web-performance`, `debugging` as needed; `tailwind-css` for styling. |
| Standalone React SSR with Redux | `react` for React DOM SSR; `redux-toolkit` for per-request store and preloaded state; same optional cross-cutting helpers. |
| Standalone Next.js app | `nextjs`; `react` for fundamentals and client component guidance; optional cross-cutting helpers and Tailwind. |
| Next.js + Redux + RTK Query | `nextjs` owns RSC/server data and Cache Components; `redux-toolkit` owns client store and provider; `rtk-query` owns client API cache. Fetch in RSC; never run RTK Query on the server. |
| Styling with Tailwind | `tailwind-css` owns configuration and utilities; framework skill owns rendering; accessibility/performance own criteria. |
| Audit or incident | `accessibility`, `web-performance`, or `debugging` leads; framework skills supply correct implementation details. |

## Validation strategy

1. **Machine checks:** frontmatter and naming, description length, file-size
   limits, one-level references, every reference routed, relative links resolve,
   no cross-skill links, no placeholders/TODOs, code-fence balance, required
   reference headers/version/Sources.
2. **Source audit:** every technical claim checked against the official sources
   recorded in this directory; examples checked against current TypeScript
   types and release notes.
3. **Independence smoke test:** install or copy each skill directory alone into
   a temporary consumer and verify discovery and reading without sibling files.
4. **Composition review:** walk the scenarios above and confirm no skill
   requires a missing sibling and no ownership rule is duplicated.
5. **Diff review:** each task's diff contains only its declared files and no
   unrelated repository changes.

No compile-fixture workspace is committed. T02/T03 define a reproducible
temporary procedure: representative runnable examples are typechecked outside
the repository against exact versions from the version matrix, results are
recorded in task commit bodies, and the temporary workspace is deleted. A
committed verification workspace can be added later if stronger automation is
needed.

## Main risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Current APIs drift quickly | Record verified date, link primary sources, and re-check releases before publishing. |
| Copying framework semantics across skills | Use the ownership matrix and review duplicated paragraphs during each task. |
| Outdated cross-framework recipes | Call out known conflicts explicitly (Next.js Cache Components vs Redux's `dynamic` example; RTK Query Pages Router SSR vs App Router). |
| Context bloat | Enforce `SKILL.md` and reference budgets; route tasks to one or two files. |
| Hidden dependency | No cross-skill relative links; each skill has a local floor; independence smoke test. |
