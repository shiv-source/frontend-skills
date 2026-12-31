---
title: Skill Architecture
description: Skill ownership, boundaries, and the skill contract for authored skills.
status: normative
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - architecture
  - ownership
  - validation
  - markdown
related:
  - docs/authoring.md
  - docs/index.md
---

# Skill Architecture

This document supersedes the research proposals in [research/architecture.md](research/architecture.md) and
[research/conventions.md](research/conventions.md).

## Repository layout

Authored skills live under `skills/<name>/`. Locally installed and vendored skills remain under `.agents/skills/` and
are never modified or reviewed by authored skill tasks. Canonical repo-local command templates live under
`.agents/commands/` and are symlinked per file into `.claude/commands/` and `.opencode/commands/`. `.claude/skills/`
links repo-local and vendored skills; `skills-lock.json` is the lockfile for vendored skills and records their
provenance; do not modify it.

```text
skills/<name>/
  SKILL.md                  # judgment layer and router
  references/<concern>.md   # optional flat references, one concern per file
  <major>.<minor>-to-<major>.<minor>/
    index.md                # routes one concern part at a time
    <concern>.md            # flat sibling part linked by the index
docs/
  index.md                  # documentation map
  skill-architecture.md     # this document
  authoring.md              # editorial, source, example, and verification rules
  metadata.md               # documentation frontmatter contract
  research/                 # dated, source-backed evidence (not installed guidance)
  design/                   # design records for authored and repository-local skills
.agents/skills/             # local and vendored skills; vendored skills in skills-lock.json are read-only
.agents/commands/           # canonical repo-local command templates
.claude/skills/             # discovery symlinks for local/vendored skills
.claude/commands/           # discovery symlinks for canonical commands
.opencode/commands/         # discovery symlinks for canonical commands
```

Do not create `.claude/skills` entries for authored skills unless the user explicitly asks for local discovery.
`.claude/commands` and `.opencode/commands` entries are symlinks to canonical `.agents/commands/*.md` files.

## Ownership matrix

| Skill             | Owns                                                                                                                                                                                                                                                                                                                                                                                           | Explicitly does not own                                                                                                                      | Optional companions it may name                                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `react`           | Component model, component decomposition and file organization, custom-hook design, runtime memory-safety and cleanup patterns, props/children, state composition, Context, refs, keys, hooks, Effects, Actions/forms, transitions, Suspense, Activity, ViewTransition, React Compiler, React DOM SSR primitives, RSC and Server Function API semantics, React TypeScript and testing patterns | Next.js routing, caching, Server Action framework rules; Redux architecture; accessibility criteria; performance metrics; debugging workflow | `react-migration`, `accessibility`, `web-performance`, `debugging` |
| `react-migration` | Stepwise React 18.3 → 19.0, 19.0 → 19.1, 19.1 → 19.2, and 19.2 → 19.3 step procedure, verified patch windows, effective runtime/framework checks, migration compatibility, deprecations/removals, security triage, rollback, coverage closeout                                                                                                                                                 | Current React API usage and new feature adoption; framework upgrades; React 18.0–18.2 migration; React Native/Expo/non-DOM renderers         | None required; may name `react` for post-step API guidance         |
| `nextjs`          | App Router conventions, Server/Client boundaries, data fetching and streaming, Cache Components, navigation and prefetching, Server Actions and Route Handlers integration, Proxy, metadata, Next build/runtime/deployment behavior                                                                                                                                                            | General React fundamentals; Redux store design; RTK Query cache; accessibility criteria; performance metrics; debugging process              | `react`, `accessibility`, `web-performance`, `debugging`           |
| `redux-toolkit`   | Client state modeling, store/slices/selectors/middleware, React Redux bindings, per-request store and SSR state transfer, Next.js client-store boundary                                                                                                                                                                                                                                        | Server-state caching; React hook semantics; Next.js caching model; RTK Query endpoint design                                                 | `react`, `nextjs`                                                  |
| `rtk-query`       | API cache, endpoints, request lifecycle, tag invalidation, mutations, optimistic updates, client/store and framework cache integration, SSR limits                                                                                                                                                                                                                                             | General client-state architecture; React/Next semantics; Next.js server caching; security policy                                             | `redux-toolkit`, `react`, `nextjs`                                 |
| `tailwind-css`    | CSS-first configuration, tokens, utilities, variants, container queries, source scanning, class composition, Tailwind build integrations                                                                                                                                                                                                                                                       | Component semantics, framework rendering, WCAG criteria, Core Web Vitals methodology                                                         | `accessibility`, `web-performance`, `debugging`                    |
| `accessibility`   | WCAG 2.2 AA, WAI-ARIA 1.2/APG patterns, semantics, keyboard, focus, forms, perception, motion, assistive-technology testing                                                                                                                                                                                                                                                                    | Framework APIs, CSS utility syntax, performance budgets, debugging workflow                                                                  | None required                                                      |
| `web-performance` | Core Web Vitals, field/lab measurement, LCP/INP/CLS diagnosis, budgets, loading and interaction strategy                                                                                                                                                                                                                                                                                       | React/Next/Tailwind API rules; general debugging process                                                                                     | None required                                                      |
| `debugging`       | Investigation method, evidence collection, browser/React/Next/Redux diagnostics, fix verification                                                                                                                                                                                                                                                                                              | Correct framework or library semantics; conformance criteria; metric definitions                                                             | None required                                                      |

### Boundary rules

1. **React owns React.** Next.js does not re-teach hooks, component composition, or React state modeling. It teaches how
   the framework renders, caches, and composes React.
2. **Next.js owns framework behavior.** It owns App Router boundaries, Cache Components, Server Actions integration,
   Proxy, and Next-specific SSR. It does not restate React fundamentals.
3. **Redux owns client state; RTK Query owns server state.** Do not put API responses in both caches. Redux may say
   server-state caching is out of scope without defining RTK Query. RTK Query composes on top of the Redux store.
4. **Cross-cutting skills own criteria and method.** Accessibility owns accessibility requirements, web performance owns
   measurement and budgets, and debugging owns investigation. Framework skills show how to implement inside their APIs
   and point to the cross-cutting skill by name.
5. **No hard dependencies.** Every skill includes enough local context and a minimal fallback so it remains useful when
   no companion is installed.
6. **No cross-skill file links.** Optional handoffs use the companion skill's name, not a relative path. This keeps
   every skill installable on its own and makes the link graph acyclic by construction.

## Dependency direction

Edges show optional handoffs: a source skill may name the target companion and must still work without it.

```mermaid
flowchart BT
  react
  react-migration
  react --> react-migration
  nextjs --> react
  redux-toolkit --> react
  redux-toolkit --> nextjs
  rtk-query --> redux-toolkit
  rtk-query --> react
  rtk-query --> nextjs
  tailwind-css
  accessibility
  web-performance
  debugging
```

- `rtk-query` may depend conceptually on `redux-toolkit`, and both may compose with React and Next.js. The store skill
  does not depend on RTK Query.
- `react` may hand off 18.3, 19.0, 19.1, and 19.2 upgrade sequencing to `react-migration`; either skill works alone,
  with the published React upgrade guide or current React guidance as fallback.
- Framework skills may hand off to accessibility, performance, and debugging for deeper work. Those three never require
  a framework skill.
- No skill requires another to load its references. A missing companion means "apply this skill's self-contained floor",
  not "fail".

## Skill contract

This section is the authoritative contract. The validator in `tools/validate-skills/index.ts` enforces the
machine-checkable parts.

### Frontmatter

- Required keys: `name` and `description`. Allowed optional keys: `license`, `compatibility`, `metadata`, and
  experimental `allowed-tools`. Unknown keys fail validation.
- `name`: 1–64 characters, lowercase letters/digits/hyphens only, no leading, trailing, or consecutive hyphens, and
  equal to the directory name.
- `description`: 1–1,024 characters, starts with `Use when`, and names concrete triggers and keywords.
- `compatibility`: at most 500 characters.
- `metadata`: a string-to-string map.
- Every optional field must follow the Agent Skills specification.

### File budgets

- `SKILL.md`: **hard cap 9,500 characters and 500 lines**; target the smaller end by routing depth to references.
- Each flat reference, set index, and set part: **hard cap 9,500 characters and 500 lines**.
- References and set parts are one concern per file. A task routes to one or two entries, never a chain; a root set
  index loads one owning part at a time after the checklist triggers it.
- If one reference or set part cannot cover its assigned surface within the cap without thinning guidance, split it into
  another focused file and update the coverage map; never raise the cap or drop required coverage.

### `SKILL.md` structure

Required elements:

- `**Version:**` line near the top naming the verified target versions.
- A short core principle.
- `## Project check` — inspect installed versions, framework/compiler configuration, existing conventions, and available
  validation commands before applying guidance; define the upgrade path below the version gate.
- `## Route the task` — a table mapping tasks to one or two standalone entries: a flat `references/*.md` reference or a
  root-level `<major>.<minor>-to-<major>.<minor>/index.md` set index. Every entry is linked directly here exactly once;
  a route link to a set part is invalid.
- `## Scope and fallback` — what the skill owns and excludes, optional companion skills named without links, and a
  self-contained fallback when a companion is unavailable.
- `## Validation` — concrete checks/commands and source-verification expectations.

### Reference structure

A skill may contain flat references under `references/`, root-level reference sets, or both. Existing flat references
remain valid without adopting sets.

Every flat reference, set index, and set part has:

- a title, then `## Read this when` as the first level-2 section;
- a `**Version:**` line;
- focused guidance, examples, best practices, labeled anti-patterns, and validation guidance;
- a final `## Sources` section with at least one primary-source URL and an `Accessed YYYY-MM-DD` date.

A root-level reference set is a directory named `<major>.<minor>-to-<major>.<minor>` containing one `index.md` and at
least one flat sibling Markdown part. A set index links only to its own parts, each exactly once, using bare relative
paths with no query string or fragment. Every set Markdown file is either the index or an indexed part. Parts contain no
relative links and cannot route to each other. Orphans, missing indexes, nested directories, non-Markdown files in set
directories, and unexpected top-level files or directories fail validation.

Primary sources are official product documentation, official release notes, W3C/WHATWG specifications, official package
registry metadata, and official organization release notes. Blogs are supplemental. Flat references and set parts must
not link to another reference or skill; only `SKILL.md` routes entries, and only a set index routes its own parts. All
relative links must resolve inside the skill directory.

### Content rules

- No `TODO:`, `TBD`, `FIXME`, `[PLACEHOLDER]`, or `{{...}}` markers. Legitimate HTML `placeholder` attributes and
  accessibility prose about placeholders are allowed.
- Code fences must be balanced and carry a language identifier.
- Deprecated or experimental APIs may appear only in clearly labeled migration/anti-pattern notes, never as a preferred
  example.
- Every skill covers the current-surface items and traps in its matching `docs/research/` topic or explicitly justifies
  an exclusion.
- Type guidance lives beside the API or workflow it types; standalone TypeScript-only reference files are not introduced
  unless the user explicitly requests one. A migration `tooling-and-types.md` part owns migration tooling, type-package,
  compiler, lint, test, and build constraints; it is not a standalone TypeScript API reference. A migration
  `new-features.md` part records new APIs only to recognize and defer adoption; it is not feature guidance.

### Formatting and diagrams

- Authored Markdown is formatted with Prettier using `.prettierrc` (`printWidth` 120, Markdown prose wrapping) and
  linted with `markdownlint-cli2` using `.markdownlint-cli2.jsonc`. Both tools are dev dependencies wired into
  `pnpm run validate` and `pnpm run validate:all`.
- Every authored skill file passes `pnpm run lint:md` and `pnpm run format:check`.
- Diagrams use Mermaid fenced code blocks (for example `flowchart` or `sequenceDiagram`), never ASCII art.
- `docs/research/`, `.claude/`, `.opencode/commands/`, and vendored skills under `.agents/skills/` listed in
  `skills-lock.json` are excluded from linting and formatting so existing research, symlink adapters, and vendor content
  stay intact; repo-local skills under `.agents/skills/` and commands under `.agents/commands/` follow lint and format
  checks.

## Validation strategy

1. **Machine checks:** validator rules for frontmatter and naming, description length, file-size limits, shared flat and
   root-set discovery/layout, entry routing (never to set parts), role-aware link checks, relative links resolve, no
   cross-skill links, no forbidden markers, code-fence balance, required reference headers/version/Sources, primary
   sources, and access dates. Freshness, budget, source-link, and drift reports see the same discovered files.
2. **Formatting checks:** `pnpm run lint:md` and `pnpm run format:check`.
3. **Source audit:** every technical claim checked against the official sources recorded in `docs/research/`; examples
   checked against current TypeScript types and release notes.
4. **Independence smoke test:** the validator's `--isolation` mode copies each skill directory alone into a temporary
   directory and validates it there.
5. **Composition review:** walk the scenarios below and confirm no skill requires a missing sibling and no ownership
   rule is duplicated.
6. **Diff review:** each task's diff contains only its declared files and the plan status row, plus verified research
   corrections.

## Composition scenarios

| Scenario                        | Skill combination                                                                                                                                                                       |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Standalone React SPA            | `react`; add `accessibility`, `web-performance`, `debugging` as needed; `tailwind-css` for styling.                                                                                     |
| React 18.3–19.3 upgrade         | `react-migration` for one-step sequencing; `react` for current API guidance after acceptance; use the official upgrade guide as fallback.                                               |
| Standalone React SSR with Redux | `react` for React DOM SSR; `redux-toolkit` for per-request store and preloaded state; same optional cross-cutting helpers.                                                              |
| Standalone Next.js app          | `nextjs`; `react` for fundamentals and client component guidance; optional cross-cutting helpers and Tailwind.                                                                          |
| Next.js + Redux + RTK Query     | `nextjs` owns RSC/server data and Cache Components; `redux-toolkit` owns client store and provider; `rtk-query` owns client API cache. Fetch in RSC; never run RTK Query on the server. |
| Styling with Tailwind           | `tailwind-css` owns configuration and utilities; framework skill owns rendering; accessibility/performance own criteria.                                                                |
| Audit or incident               | `accessibility`, `web-performance`, or `debugging` leads; framework skills supply correct implementation details.                                                                       |
