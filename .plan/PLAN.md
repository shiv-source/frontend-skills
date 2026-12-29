# Frontend Skills Implementation Plan

**Status:** Planning complete — awaiting approval before skill implementation  
**Plan location:** `.plan/PLAN.md` (tracked progress tracker)  
**Research:** [docs/research/index.md](../docs/research/index.md)  
**Verified baseline date:** 2026-12-30

## Context

This repository is intended to hold eight production-ready, composable Agent
Skills for frontend engineering:

1. `react`
2. `nextjs`
3. `accessibility`
4. `web-performance`
5. `redux-toolkit`
6. `rtk-query`
7. `tailwind-css`
8. `debugging`

The repository started with an empty `skills/` directory, a vendored
`modern-web-guidance` skill under `.agents/skills/`, a `.claude/skills` symlink
to that vendored skill, a skills lockfile, and no Git history. The work must
produce independent skills under `skills/`, progressive-disclosure references,
source-backed current guidance, an updated README, and one Conventional Commit
per independently validated task.

Research has already been written under `docs/research/` with an
agent-friendly [index](../docs/research/index.md). No skill files have been
implemented yet.

## Approach

- **Eight self-contained skills.** Each lives at `skills/<name>/` with a concise
  `SKILL.md` and focused `references/*.md`; each installs and works alone.
- **One owner per concept.** React owns React; Next.js owns framework behavior;
  Redux Toolkit owns client state; RTK Query owns server-state cache;
  accessibility, performance, and debugging own cross-cutting criteria and
  methods.
- **No hard dependencies or file-level cross-links.** Optional handoffs name a
  companion skill instead of linking to its files. The validator enforces that
  relative links stay inside the skill.
- **Version-gated current guidance.** React 19.3, Next.js 16.5, Redux Toolkit
  2.17, Tailwind CSS 4.3, TypeScript 7.1, WCAG 2.2 AA, and stable Core Web
  Vitals. Older APIs appear only as migration notes or anti-patterns.
- **Evidence first.** Every reference ends with primary sources. Every task is
  validated before commit; research docs record the verification date.
- **Small, ordered commits.** One skill or one infrastructure concern per
  commit. No amend, no push, no unrelated files.

## Execution rules

For every task:

1. Read the task, the relevant research files, and the files being changed.
2. Implement only the declared scope.
3. Validate against official sources and current TypeScript types.
4. Run the task's validation commands.
5. Review `git diff --cached` for unintended changes.
6. Commit with the provided Conventional Commit message before starting the next
   task.
7. Run `git status --short` before and after the commit.

Global Git safety:

- Never modify or overwrite unrelated user changes.
- Never use destructive Git commands.
- Never commit unrelated or untracked files.
- Never amend, rebase, force-push, or push unless explicitly asked.
- If validation fails, fix it before committing; do not commit incomplete work.

## Progress

| Task | Title | Status | Commit |
| --- | --- | --- | --- |
| T00 | Initialize Git baseline | Complete | `6f54032` |
| T01 | Publish research and documentation index | Complete | `c7465a0` |
| T02 | Repository architecture and authoring contract | Pending | — |
| T03 | Skill and documentation validation tooling | Pending | — |
| T04 | React skill | Pending | — |
| T05 | Next.js skill | Pending | — |
| T06 | Accessibility skill | Pending | — |
| T07 | Web performance skill | Pending | — |
| T08 | Redux Toolkit skill | Pending | — |
| T09 | RTK Query skill | Pending | — |
| T10 | Tailwind CSS skill | Pending | — |
| T11 | Debugging skill | Pending | — |
| T12 | README and integration recipes | Pending | — |
| T13 | CI validation workflow | Pending | — |

---

## T00 — Initialize Git baseline

**Objective:** Create the repository history and record the pre-existing
scaffold before adding new work.

**Scope:** Initialize Git with `main` as the initial branch. Stage only the
pre-existing content: `.gitignore`, `skills-lock.json`,
`.agents/skills/modern-web-guidance/**`, and the
`.claude/skills/modern-web-guidance` symlink. Do not stage `docs/research/`,
`docs/index.md`, or `.plan/PLAN.md`. The relocated task brief under `.plans/`
remains ignored.

**Expected files:** No new authored content. The baseline commit records the
existing repository files.

**Dependencies:** None.

**Acceptance criteria:**

- `.git` exists and the current branch is `main`.
- The baseline commit contains only the existing scaffold/lockfile/vendored
  skill.
- `docs/research/`, `docs/index.md`, and `.plan/PLAN.md` are not part of the
  baseline commit.
- The relocated task brief remains ignored under `.plans/`.

**Validation steps:**

- `git rev-parse --is-inside-work-tree`
- `git show --stat --oneline HEAD`
- `git status --short`
- Confirm the commit diff contains no unrelated files.

**Conventional Commit message:**

```text
chore(repo): initialize frontend skills repository

Record the existing skill scaffold and lockfile before authoring new
frontend skills. The baseline contains only the pre-existing vendored
skill, its symlink, and repository metadata so later task diffs remain
independently reviewable.
```

---

## T01 — Publish research and documentation index

**Objective:** Commit the verified research notes and the repository
documentation entry point so skills and reviews have a shared, source-backed
reference.

**Scope:** Only `docs/research/` and `docs/index.md`. Do not create or edit skill
files or the implementation plan.

**Expected files:**

- `docs/index.md`
- `docs/research/index.md`
- `docs/research/conventions.md`
- `docs/research/version-matrix.md`
- `docs/research/architecture.md`
- `docs/research/react.md`
- `docs/research/nextjs.md`
- `docs/research/redux-toolkit.md`
- `docs/research/rtk-query.md`
- `docs/research/tailwind-css.md`
- `docs/research/accessibility.md`
- `docs/research/web-performance.md`
- `docs/research/debugging.md`

**Dependencies:** T00.

**Acceptance criteria:**

- The research index links every topic file and all relative links in
  `docs/research/` and `docs/index.md` resolve.
- The documentation index is a concise entry point for both AI agents and human
  readers, linking only documents that exist.
- Versions, release dates, requirements, and deprecations are stated with
  primary sources.
- Current-version conflicts are called out: Next.js Cache Components vs
  Redux's `dynamic` example; RTK Query Pages Router SSR vs App Router.
- No skill instructions or implementation files are created here.

**Validation steps:**

- Run the Markdown relative-link check across `docs/research/`.
- Verify the version table against npm metadata and the cited release notes.
- Review `git diff --cached --stat` and confirm only research files are staged.

**Conventional Commit message:**

```text
docs(research): add verified research and documentation index

- Record current stable baselines for React, Next.js, Redux Toolkit,
  RTK Query, Tailwind CSS, and TypeScript.
- Add source-backed notes for accessibility, web performance, and
  cross-framework debugging.
- Add docs/index.md as the repository documentation entry point.
- Define skill ownership boundaries and note upstream guidance conflicts
  that the skills must resolve instead of copying.
```

---

## T02 — Repository architecture and authoring contract

**Objective:** Turn the research into repository-level rules that every skill
task follows.

**Scope:** Author repository policy, skill ownership, size budgets, source
policy, TypeScript/security example rules, and validation expectations. Update
`docs/index.md` to link the new guides. Do not add the skill catalog README yet;
it depends on all skills existing.

**Expected files:**

- `AGENTS.md`
- `docs/skill-architecture.md`
- `docs/authoring.md`
- `docs/index.md`

**Dependencies:** T01.

**Acceptance criteria:**

- Exactly one owner is named for every major concept and skill.
- The dependency direction is acyclic and every skill is declared standalone.
- Progressive-disclosure limits are concrete and machine-checkable.
- Version gates and outdated-version behavior are defined.
- TypeScript, security, SSR serialization, and cleanup requirements for
  examples are explicit.
- Local skill placement rules are preserved: authored skills in `skills/`,
  installed skills left in `.agents/skills/`.
- `docs/index.md` links the new architecture and authoring guides.

**Validation steps:**

- Check all relative Markdown links resolve.
- Cross-check every ownership rule against
  `docs/research/architecture.md`.
- Search for contradictions with `docs/research/conventions.md` and
  `docs/research/version-matrix.md`.
- Review the diff for unrelated files.

**Conventional Commit message:**

```text
docs(architecture): define skill ownership and authoring contract

- Establish the eight-skill ownership matrix and acyclic handoff model.
- Define progressive-disclosure budgets, version gates, and the
  self-contained fallback rule.
- Specify TypeScript, security, SSR serialization, and source
  requirements for authored skill content.
```

---

## T03 — Skill and documentation validation tooling

**Objective:** Add a dependency-free quality gate for the skill contract,
Markdown links, and context budgets.

**Scope:** Add Node-based validation scripts and tests. Validation must not
require installing React, Next.js, or other product dependencies.

**Expected files:**

- `package.json`
- `scripts/validate-skills.mjs`
- `scripts/validate-docs.mjs`
- `tests/validate-skills.test.mjs`

**Dependencies:** T02.

**Acceptance criteria:**

- Validator checks:
  - skill directory and `SKILL.md` existence;
  - frontmatter `name`, `description`, allowed keys, name rules, directory/name
    match, and description length;
  - description trigger convention and non-empty body;
  - `SKILL.md` size/line budget and required version line;
  - every file under `references/` is a routed Markdown file;
  - every internal reference is linked directly from `SKILL.md`;
  - reference `## Read this when`, `**Version:**`, and `## Sources` with at
    least one source URL and access date;
  - no relative link leaves its skill directory;
  - no `TODO`, `TBD`, `FIXME`, or placeholder markers in skill content;
  - balanced code fences;
  - reference size budgets.
- Docs validator checks relative Markdown links in tracked documentation.
- Unit tests cover passing and failing fixtures using temporary directories.
- `npm test` and `npm run validate` succeed before any product skill exists
  (zero skills is valid for the validator; the final acceptance gate checks
  all eight).
- No external dependencies or lockfile churn.

**Validation steps:**

- `npm test`
- `npm run validate`
- Run the validator against a deliberately broken temporary fixture in tests.
- Confirm scripts only read/write temporary fixtures during tests.

**Conventional Commit message:**

```text
chore(tooling): add skill contract validation

- Validate Agent Skills frontmatter, naming, routing, source sections,
  link integrity, and context-size budgets.
- Add a documentation link checker and Node test fixtures for failure
  cases.
- Keep validation dependency-free so each task can be verified before
  installing framework packages.
```

---

## T04 — React skill

**Objective:** Author a standalone React 19.3 engineering skill.

**Scope:** React fundamentals, component/state design, hooks and Effects,
Actions/forms, concurrent rendering, React Compiler, React DOM standalone SSR
and hydration, and React testing. Do not teach Next.js routing/caching.

**Expected files:**

- `skills/react/SKILL.md`
- `skills/react/references/components-and-state.md`
- `skills/react/references/hooks-and-effects.md`
- `skills/react/references/forms-and-actions.md`
- `skills/react/references/rendering-and-transitions.md`
- `skills/react/references/compiler-and-ssr.md`
- `skills/react/references/testing.md`

**Dependencies:** T03.

**Acceptance criteria:**

- Frontmatter name is `react`; description names React 19 triggers.
- SKILL.md routes directly to every reference and stays within budget.
- Covers current APIs: Actions, `useActionState`, `useFormStatus`,
  `useOptimistic`, `use`, `ref` as prop, Context provider, `Activity`,
  `useEffectEvent`, `ViewTransition`, `addTransitionType`, Fragment refs,
  `browser()`, and React Compiler 1.0 policy.
- Correctly treats Strict Mode effects, hydration, and effect cleanup.
- Standalone SSR/hydration guidance uses React DOM only and does not import
  Next.js conventions.
- Every example is strict TypeScript with no `any` and includes cleanup for
  external resources.
- Anti-patterns are labeled and never used as the primary example.
- No relative links to other skills.

**Validation steps:**

- `node scripts/validate-skills.mjs skills/react`
- `npm test`
- Compare every version-sensitive claim with `docs/research/react.md` and the
  cited official React pages.
- Check examples against React 19.3 TypeScript types and remove deprecated APIs
  from primary examples.
- Review `git diff --cached` and `git status --short`.

**Conventional Commit message:**

```text
docs(react): add React 19.3 engineering skill

- Route component, state, hooks, forms, concurrent rendering,
  compiler, SSR, and testing tasks to focused references.
- Document current React 19.3 APIs and dependency/cleanup rules.
- Add TypeScript-first examples, anti-patterns, and validation guidance
  without duplicating Next.js framework behavior.
```

---

## T05 — Next.js skill

**Objective:** Author a standalone Next.js 16.5 App Router skill.

**Scope:** Server/Client boundaries, App Router conventions, async request
APIs, Cache Components, navigation and prefetching, Server Actions and Route
Handlers integration, Proxy, authentication/security boundaries, metadata, and
Next.js testing/tooling. Do not re-teach React fundamentals.

**Expected files:**

- `skills/nextjs/SKILL.md`
- `skills/nextjs/references/boundaries-and-routing.md`
- `skills/nextjs/references/cache-components.md`
- `skills/nextjs/references/navigation-and-prefetching.md`
- `skills/nextjs/references/server-actions-and-route-handlers.md`
- `skills/nextjs/references/security-auth-metadata.md`
- `skills/nextjs/references/testing-and-tooling.md`

**Dependencies:** T03, T04.

**Acceptance criteria:**

- Frontmatter name is `nextjs`; description names Next.js 16 App Router
  triggers and explicitly separates it from standalone React.
- SKILL.md detects installed Next/React versions and Cache Components
  configuration before applying guidance.
- Cache Components is the recommended model for current work, with explicit
  guidance for existing apps not yet on it.
- Covers `'use cache'`, remote/private cache scopes, `cacheLife`, `cacheTag`,
  `updateTag`, `revalidateTag(tag, profile)`, `revalidatePath`, `refresh()`,
  `ensureStatic`, `instant = false`, and Suspense boundaries for request-time
  APIs.
- Covers partial prefetching, `navigation()`, `prefetch()`, Link prefetch
  behavior, Activity state preservation, and instant testing.
- Covers Proxy limitations and authorization close to data (DAL/DTO), Server
  Action and Route Handler security, and serializable client props.
- Does not teach Pages Router, `middleware.ts` as current, synchronous request
  APIs, or route segment caching configs under Cache Components.
- React hooks/component fundamentals are referenced, not duplicated.
- Experimental 16.5 features are clearly labeled and not default guidance.

**Validation steps:**

- `node scripts/validate-skills.mjs skills/nextjs`
- `npm test`
- Compare against `docs/research/nextjs.md` and the cited Next.js 16.x docs/blog
  posts.
- Search for obsolete patterns (`getServerSideProps`, `middleware.ts` as
  current, `dynamic = 'force-dynamic'` as recommendation, `next lint`).
- Check that cross-framework claims about Redux/RTK Query match the Redux
  research and do not give store tutorials.
- Review the staged diff.

**Conventional Commit message:**

```text
docs(nextjs): add Next.js 16.5 App Router skill

- Define the App Router server/client boundary and async request API
  rules for Next.js 16.5.
- Document Cache Components, partial prefetching, instant navigation,
  and current cache invalidation APIs.
- Cover Server Actions, Route Handlers, Proxy limitations, auth close
  to data, metadata, and version-matched tooling.
```

---

## T06 — Accessibility skill

**Objective:** Author a framework-neutral WCAG 2.2 AA and WAI-ARIA 1.2 skill.

**Scope:** Semantics, names/states, forms and errors, keyboard/focus,
ARIA/APG widgets, perception/motion, and manual/automated testing.

**Expected files:**

- `skills/accessibility/SKILL.md`
- `skills/accessibility/references/semantics-and-forms.md`
- `skills/accessibility/references/keyboard-and-focus.md`
- `skills/accessibility/references/aria-and-widgets.md`
- `skills/accessibility/references/perception-and-motion.md`
- `skills/accessibility/references/testing-and-audit.md`

**Dependencies:** T03.

**Acceptance criteria:**

- Target is WCAG 2.2 AA and WAI-ARIA 1.2; WAI-ARIA 1.3 is noted as draft, not
  a requirement.
- Covers native HTML first, accessible names, forms/errors, focus visibility
  and management, focus not obscured, dragging alternatives, target size,
  redundant entry, accessible authentication, live regions, reduced motion,
  zoom/reflow, and contrast.
- Explains that axe/automation is a subset and specifies manual keyboard and
  screen-reader evidence.
- Framework-neutral; no React/Next/Tailwind-only APIs as requirements.
- No hard dependency on another skill.

**Validation steps:**

- `node scripts/validate-skills.mjs skills/accessibility`
- `npm test`
- Verify success-criterion names/levels and thresholds against the W3C WCAG
  2.2 page and APG.
- Confirm no claim that automated scanning proves conformance.
- Review the staged diff.

**Conventional Commit message:**

```text
docs(accessibility): add WCAG 2.2 AA engineering skill

- Define framework-neutral semantics, keyboard, focus, forms, ARIA,
  perception, and motion requirements.
- Target WCAG 2.2 AA and WAI-ARIA 1.2 while treating 1.3 as a draft.
- Add APG-aligned widget guidance, anti-patterns, and manual plus
  automated testing expectations.
```

---

## T07 — Web performance skill

**Objective:** Author a framework-neutral Core Web Vitals engineering skill.

**Scope:** Measurement, budgets, LCP, INP, CLS, resource delivery, third-party
impact, and verification. Leave framework API rules to React and Next.js.

**Expected files:**

- `skills/web-performance/SKILL.md`
- `skills/web-performance/references/measurement-and-budgets.md`
- `skills/web-performance/references/loading-and-lcp.md`
- `skills/web-performance/references/interactivity-and-inp.md`
- `skills/web-performance/references/visual-stability-and-cls.md`
- `skills/web-performance/references/runtime-resources-and-third-parties.md`

**Dependencies:** T03.

**Acceptance criteria:**

- States LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at p75, mobile and desktop
  separately; identifies TTFB/FCP/TBT correctly.
- Requires field-first diagnosis and reproduction before optimization.
- Covers LCP subparts, INP input/processing/presentation breakdown, and CLS
  causes/fixes.
- Includes ownership handoffs by name for React, Next.js, Tailwind, and
  debugging without linking outside the skill.
- Does not use FID as a current metric or recommend blanket lazy loading /
  blanket preloading.
- Marks APIs not yet verified (such as `scheduler.yield` and LoAF guidance)
  for authoring-time verification before inclusion.

**Validation steps:**

- `node scripts/validate-skills.mjs skills/web-performance`
- `npm test`
- Cross-check thresholds and recommendations against
  `docs/research/web-performance.md` and web.dev pages.
- Search for FID-as-current and unverified API claims.
- Review the staged diff.

**Conventional Commit message:**

```text
docs(web-performance): add Core Web Vitals engineering skill

- Define field-first measurement and budgets for LCP, INP, and CLS.
- Document loading, responsiveness, stability, and resource-delivery
  diagnostics with concrete browser techniques.
- Keep framework-specific controls in their owning skills and add
  verification guidance that requires before/after evidence.
```

---

## T08 — Redux Toolkit skill

**Objective:** Author a Redux Toolkit 2.17 and React Redux 9.3 skill for client
state, including correct React and Next.js integration.

**Scope:** Store and slice design, selectors, entities, listener/thunk side
effects, TypeScript, React bindings, per-request SSR stores, Next.js App
Router client boundary, and testing. Server-state caching is out of scope.

**Expected files:**

- `skills/redux-toolkit/SKILL.md`
- `skills/redux-toolkit/references/store-and-slices.md`
- `skills/redux-toolkit/references/selectors-entities-and-typescript.md`
- `skills/redux-toolkit/references/async-and-side-effects.md`
- `skills/redux-toolkit/references/react-integration.md`
- `skills/redux-toolkit/references/ssr-and-nextjs.md`
- `skills/redux-toolkit/references/testing.md`

**Dependencies:** T03, T04, T05.

**Acceptance criteria:**

- Uses RTK 2.17 patterns and `.withTypes` typed hooks; no `any`.
- Explains client-state scope: no duplicating server responses; no Redux for
  local/URL/form state by default.
- SSR guidance creates a store per request, never at module scope, and safely
  serializes preloaded state.
- Next.js guidance uses a Client Component provider with a lazy store factory,
  synchronous initialization, serializable props, route-state reset, and no RSC
  store access.
- Explicitly avoids copying Redux's `dynamic = 'force-dynamic'` example into
  Cache Components apps.
- Does not define RTK Query endpoint/cache patterns; points to RTK Query as an
  optional companion by name only.
- Testing coverage includes fresh stores per test and selector/side-effect
  behavior.

**Validation steps:**

- `node scripts/validate-skills.mjs skills/redux-toolkit`
- `npm test`
- Verify against `docs/research/redux-toolkit.md` and official Redux docs for
  2.17/Next/SSR.
- Check for module-scope stores, `useEffect` initialization, duplicate server
  caches, and deprecated APIs.
- Confirm integration language matches the React and Next.js skills without
  duplicating their fundamentals.
- Review the staged diff.

**Conventional Commit message:**

```text
docs(redux-toolkit): add Redux Toolkit 2.17 engineering skill

- Cover store and slice design, selectors, entities, listeners, and
  strict TypeScript patterns.
- Add React Redux integration and per-request Next.js store boundaries
  with safe SSR serialization.
- Document Cache Components conflicts in older Redux examples and keep
  server-state caching out of scope.
```

---

## T09 — RTK Query skill

**Objective:** Author an RTK Query 2.17 skill covering client server-state
cache, mutations, and correct React/Next.js integration.

**Scope:** API/endpoint definition, cache lifecycle, invalidation, mutations,
optimistic and streaming updates, store/framework integration, SSR limits, and
testing. Do not design general app state.

**Expected files:**

- `skills/rtk-query/SKILL.md`
- `skills/rtk-query/references/endpoints-and-typescript.md`
- `skills/rtk-query/references/cache-and-request-lifecycle.md`
- `skills/rtk-query/references/mutations-and-optimistic-updates.md`
- `skills/rtk-query/references/framework-integration.md`
- `skills/rtk-query/references/ssr-and-hydration.md`
- `skills/rtk-query/references/testing.md`

**Dependencies:** T03, T04, T05, T08.

**Acceptance criteria:**

- Covers current 2.15–2.17 behavior: per-store runtime, `initiate()` result
  semantics, `upsertQueryData` Promise support, `upsertQueryEntries` options,
  guarded `undo`, `removeQueryData`, refetch max-age options, and `prefetch`
  Promise.
- Explains generated hooks, tagging, cache retention, polling/refetch controls,
  custom base queries, optimistic updates with rollback, and streaming cleanup.
- Clearly separates RTK Query client cache from Next.js server caches.
- For Next.js App Router: client-only fetching, RSC fetch for server data,
  client provider/store isolation, serializable seeding, and independent
  invalidation after mutations.
- Explicitly states that RTK Query's Pages Router `next-redux-wrapper` SSR recipe
  does not apply to App Router, and generic SSR support is unstable.
- No hard dependency on Redux Toolkit skill; includes a minimal store/ApiProvider
  setup floor when Redux Toolkit skill is absent.
- Strict TypeScript endpoint generics and error types; no `any`.

**Validation steps:**

- `node scripts/validate-skills.mjs skills/rtk-query`
- `npm test`
- Verify against `docs/research/rtk-query.md`, RTK 2.14–2.17 release notes, and
  current Redux RTK Query docs.
- Check for Pages Router SSR copied into App Router guidance, duplicate store
  data, missing cleanup, or `any`.
- Confirm integration wording matches Redux Toolkit, React, and Next skills.
- Review the staged diff.

**Conventional Commit message:**

```text
docs(rtk-query): add RTK Query 2.17 engineering skill

- Cover endpoints, typed cache lifecycle, invalidation, mutations,
  optimistic and streaming updates.
- Document per-store runtime and 2.16/2.17 APIs that change integration.
- Separate client RTK Query cache from Next.js server data and call out
  that Pages Router SSR patterns do not apply to the App Router.
```

---

## T10 — Tailwind CSS skill

**Objective:** Author a Tailwind CSS 4.3 skill for CSS-first setup, tokens,
utilities, responsive behavior, and maintainable composition.

**Scope:** Installation/build integrations, CSS-first configuration, source
detection, theme tokens, variants/containers, 4.2/4.3 features, class
composition, and Tailwind-specific performance/accessibility mechanics.

**Expected files:**

- `skills/tailwind-css/SKILL.md`
- `skills/tailwind-css/references/setup-and-sources.md`
- `skills/tailwind-css/references/theme-and-tokens.md`
- `skills/tailwind-css/references/responsive-and-variants.md`
- `skills/tailwind-css/references/composition-and-maintainability.md`
- `skills/tailwind-css/references/performance-and-accessibility.md`

**Dependencies:** T03.

**Acceptance criteria:**

- Uses `@import "tailwindcss";` and CSS-first `@theme`/`@source`/`@utility`
  patterns as the default; no v3 `tailwind.config.js` default.
- Covers Vite, Next.js PostCSS setup, and relevant build integrations without
  teaching framework internals.
- Covers v4.2/4.3 current features: logical properties, new neutral palettes,
  container size queries, scrollbar/zoom/tab utilities, stacked/compound
  variants, `--default()`.
- Warns against dynamic class-name construction and blanket
  `@source inline(...)`.
- Deprecated `start-*`/`end-*` are not primary examples.
- Accessibility criteria and performance measurement stay in their owning
  skills; this skill shows Tailwind's role.

**Validation steps:**

- `node scripts/validate-skills.mjs skills/tailwind-css`
- `npm test`
- Verify setup and feature claims against Tailwind v4.3 install, Next.js guide,
  and v4.3 release notes.
- Check for v3 directives/config presented as default and dynamic class names
  in primary examples.
- Review the staged diff.

**Conventional Commit message:**

```text
docs(tailwind-css): add Tailwind CSS 4.3 engineering skill

- Document CSS-first setup, source scanning, theme tokens, and current
  build integrations for v4.3.
- Cover responsive/container variants, logical utilities, and 4.2/4.3
  feature additions.
- Add composition, maintainability, anti-pattern, and validation rules
  without duplicating accessibility or performance criteria.
```

---

## T11 — Debugging skill

**Objective:** Author a cross-framework debugging skill focused on evidence,
isolation, current tooling, and fix verification.

**Scope:** Investigation workflow, browser/network tools, React diagnostics,
Next.js DevTools/MCP diagnostics, Redux/RTK Query state debugging, memory
issues, production diagnostics, and privacy/security.

**Expected files:**

- `skills/debugging/SKILL.md`
- `skills/debugging/references/investigation-workflow.md`
- `skills/debugging/references/browser-and-network.md`
- `skills/debugging/references/react-debugging.md`
- `skills/debugging/references/nextjs-debugging.md`
- `skills/debugging/references/state-and-memory.md`
- `skills/debugging/references/production-debugging.md`

**Dependencies:** T03.

**Acceptance criteria:**

- Begins with reproduction and evidence, then one-variable changes and a
  regression test; no shotgun debugging.
- Covers React DevTools, React 19.2 Performance Tracks, React 19.3 hydration
  and Strict Mode effects, component stacks, and error boundaries.
- Covers Next.js 16.5 MCP tools, Request Insights, Instant Insights/Navigation
  Inspector, Cache Components validation insights, bundle analysis, and
  version-matched docs.
- Covers Redux DevTools, RTK Query cache/action inspection, and per-store
  isolation.
- Covers memory/subscription leaks and cleanup.
- Includes production source maps, structured logging, redaction, and no-secrets
  rules.
- Framework-specific correct behavior stays in owning skills; this skill owns
  diagnosis and verification.

**Validation steps:**

- `node scripts/validate-skills.mjs skills/debugging`
- `npm test`
- Verify tools and flags against `docs/research/debugging.md` and current React
  and Next.js docs.
- Check that no guidance recommends disabling checks or suppressing hydration
  warnings without root-cause analysis.
- Review the staged diff.

**Conventional Commit message:**

```text
docs(debugging): add cross-framework debugging skill

- Establish an evidence-first reproduction, isolation, and verification
  workflow.
- Document current browser, React, Next.js DevTools/MCP, Redux, and
  RTK Query diagnostics.
- Cover memory leaks, production source maps, privacy-safe logging, and
  regression tests without redefining framework semantics.
```

---

## T12 — README and integration recipes

**Objective:** Document the finished skill suite for humans and AI agents,
including installation, composition, and verification.

**Scope:** Overview, skill catalog, usage examples, version policy, skill
boundaries, install/consumption instructions, validation commands, research
link, and cross-skill recipes. Do not invent a remote repository URL; use an
explicit placeholder until a remote exists.

**Expected files:**

- `README.md`
- `docs/integration-recipes.md`

**Dependencies:** T04–T11.

**Acceptance criteria:**

- README lists all eight skills with their supported baselines and primary use
  cases.
- Explains progressive disclosure and standalone installation.
- Provides copy-paste prompts for React-only, Next.js-only, Redux/RTK Query,
  Tailwind, accessibility, performance, and debugging tasks.
- Documents that authored skills live in `skills/` while locally installed
  skills remain in `.agents/skills/`.
- Includes validation commands and the research index link.
- Integration recipes explicitly cover standalone React SSR, standalone Next.js,
  and Next.js + Redux + RTK Query without contradicting skill boundaries.
- All links resolve; no broken relative paths.

**Validation steps:**

- `npm run validate`
- `npm test`
- Check every README skill link and relative documentation link.
- Confirm every version in README matches `docs/research/version-matrix.md`.
- Review the staged diff.

**Conventional Commit message:**

```text
docs(readme): document frontend skill catalog and usage

- Add the eight-skill catalog, supported versions, and progressive
  disclosure model.
- Document installation, usage prompts, composition boundaries, and
  validation commands.
- Add integration recipes for standalone React, standalone Next.js,
  Redux/RTK Query, Tailwind, accessibility, performance, and debugging.
```

---

## T13 — CI validation workflow

**Objective:** Run the repository quality gates automatically on pushes and pull
requests.

**Scope:** Add a minimal GitHub Actions workflow using the repository's
dependency-free Node checks. Pin action major versions verified at
implementation time. Do not add deployment or publishing steps.

**Expected files:**

- `.github/workflows/validate.yml`

**Dependencies:** T12.

**Acceptance criteria:**

- Workflow triggers on pushes and pull requests.
- Uses a supported Node.js LTS version (verify current major at
  implementation time).
- Runs `npm test` and `npm run validate`.
- Does not require secrets, product dependency installation, or network access
  beyond the verified actions.
- No release, publish, or deployment behavior.

**Validation steps:**

- Validate YAML syntax and workflow structure.
- Run the same commands locally (`npm test && npm run validate`).
- Review action versions against their official release pages.
- Review the staged diff.

**Conventional Commit message:**

```text
ci: validate skill contracts and documentation

- Run the dependency-free skill and documentation checks on pushes and
  pull requests.
- Keep the workflow focused on repository integrity with pinned, verified
  action versions and no publishing steps.
```

---

## Final acceptance gate

After T13, verify without creating extra commits unless a fix is required:

- `npm test`
- `npm run validate`
- All eight directories exist under `skills/` and validate individually.
- Each skill can be copied alone into a temporary location and still contains
  every file its `SKILL.md` links to.
- No relative link points outside a skill directory.
- Research index and README links resolve.
- `git log --oneline` shows one baseline commit, one research commit, one
  architecture commit, one tooling commit, one commit per skill, one README
  commit, and one CI commit.
- `git status --short` is clean except ignored local files under `.plans/`.
- No remote push has been performed.

## Final deliverables

- `.plan/PLAN.md` with task breakdown and progress (tracked).
- `docs/index.md` as the repository documentation entry point.
- `docs/research/` with a source-backed index and focused topic files.
- Eight skills under `skills/` with concise `SKILL.md` files and focused
  references.
- `README.md` and `docs/integration-recipes.md`.
- Validation scripts, tests, and CI workflow.
- A clean sequence of Conventional Commits, one per task.
