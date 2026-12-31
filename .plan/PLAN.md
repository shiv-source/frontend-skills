# Frontend Skills Implementation Plan

**Status:** Revised after plan review — ready to begin T02

**Plan location:** `.plan/PLAN.md` (tracked progress tracker)

**Research:** [docs/research/index.md](../docs/research/index.md)

**Completed follow-on plan:** [React Migration Skill](REACT-MIGRATION-PLAN.md)

**Verified baseline date:** 2026-12-30

Existing history before T02: baseline scaffold (`6f54032`), research and
documentation index (`c7465a0`), the original plan (`400eb30`), repository
guidance (`4cef99b`), and the pre-T02 plan/research revision commits
(including `60d8e43`, `a63a99b`, `fa47ba1`). The final gate accounts for that
history; no commit is rewritten.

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
agent-friendly [index](../docs/research/index.md). A plan review on 2026-12-30
found no Critical issues and ten Important contract and enforcement gaps; this
revision resolves them before T02 starts. A follow-up coverage audit against
the React 19.3 and Next.js 16.5 official documentation expanded T04/T05 and
their research notes; no skill files have been implemented yet.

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
- **Formatted and linted.** Authored Markdown is formatted with Prettier
  (`printWidth` 120) and passes `markdownlint-cli2` using the repository's
  `.markdownlint-cli2.jsonc`; both tools are dev dependencies wired into
  `npm run validate`. Diagrams use Mermaid fenced blocks, never ASCII art.
- **Small, ordered commits.** One skill or one infrastructure concern per
  commit. No amend, no force-push, no push unless explicitly requested, and no
  unrelated files.

## Requirements-to-acceptance matrix

| Brief requirement | Enforced by |
| --- | --- |
| Eight skills under `skills/`, independent and composable | Skill contract; T02; T03 `--require-all` and isolation smoke check; T04–T11; T12 recipes; final gate |
| React and Next.js work independently and together; React owns fundamentals | Ownership rules; T02; T04; T05; common definition of done |
| SSR, hydration, and server/client boundaries | T04, T05, T08, T09 references; common definition of done; T12 recipes |
| Complete current React and Next.js surface coverage | React and Next.js coverage map; T04/T05 acceptance and validation; refreshed research notes |
| Redux Toolkit and RTK Query integrate with React and Next.js | T08; T09 (including standalone floor); T12 recipes |
| Current, stable, version-aware guidance backed by official sources | Version gates; source policy; research coverage check; validator primary-source check |
| Practical examples, best practices, anti-patterns, validation guidance | Common definition of done; T02 authoring rules; T03 checks; each skill task's validation |
| Progressive disclosure with concise skills and focused references | Skill contract budgets and structure; T03 validator; isolation smoke check |
| Production quality, maintainability, security, performance | T02 rules; common definition of done; task-specific acceptance criteria |
| Small independent tasks, reviewed and committed separately | Execution rules; progress bookkeeping; per-task commits; final gate |
| Final deliverables: plan, eight skills, references, README, clean commits | T04–T13; README refresh; final acceptance gate |

## Skill contract

T02 records this contract in `docs/skill-architecture.md` and
`docs/authoring.md`. T03 enforces the machine-checkable parts. These limits are
the repository's normative caps and supersede looser research proposals.

### Frontmatter

- Required: `name` and `description`. Allowed optional keys: `license`,
  `compatibility`, `metadata`, and experimental `allowed-tools`.
- `name`: 1–64 characters, lowercase letters/digits/hyphens, no leading,
  trailing, or consecutive hyphens, and equal to the directory name.
- `description`: 1–1,024 characters, starts with `Use when`, and names concrete
  triggers/keywords. Unknown keys fail validation.
- `compatibility` is at most 500 characters; `metadata` is a string-to-string
  map. Every optional field must follow the Agent Skills specification.

### File budgets

- `SKILL.md`: **hard cap 9,500 characters and 500 lines**; target the smaller
  end by routing depth to references.
- Each reference: **hard cap 9,500 characters and 500 lines**.
- References are one concern per file. A task should route to one or two
  references, never a chain.
- If one reference cannot cover its assigned surface within the cap without
  thinning guidance, split it into another focused reference and update the
  coverage map; never raise the cap or drop required coverage.

### `SKILL.md` structure

Required elements:

- `**Version:**` line near the top naming the verified target versions.
- A short core principle.
- `## Project check` — inspect installed versions, framework/compiler
  configuration, existing conventions, and available validation commands before
  applying guidance; define the upgrade path below the version gate.
- `## Route the task` — a table mapping tasks to one or two references; every
  `references/*.md` file is linked directly here.
- `## Scope and fallback` — what the skill owns and excludes, optional companion
  skills named without links, and a self-contained fallback when a companion is
  unavailable.
- `## Validation` — concrete checks/commands and source-verification
  expectations.

### Reference structure

Every reference has:

- a title, then `## Read this when` early in the file;
- a `**Version:**` line;
- focused guidance, examples, best practices, labeled anti-patterns, and
  validation guidance;
- a final `## Sources` section with at least one primary-source URL and an
  `Accessed YYYY-MM-DD` date.

Primary sources are official product documentation, official release notes,
W3C/WHATWG specifications, official package registry metadata, and official
organization release notes. Blogs are supplemental. A reference must not link to
another reference or to another skill; only `SKILL.md` routes. All relative
links must resolve inside the skill directory.

Content rules: no `TODO:`, `TBD`, `FIXME`, `[PLACEHOLDER]`, or `{{...}}` markers;
do not flag legitimate HTML `placeholder` attributes or accessibility prose
about placeholders. Code fences must be balanced. Deprecated or experimental
APIs may appear only in clearly labeled migration/anti-pattern notes, never as a
preferred example. Each skill must cover the current-surface items and traps in
its matching `docs/research/` topic or explicitly justify an exclusion.

### Formatting and diagrams

- `.prettierrc` sets `printWidth` to **120** (with Markdown prose wrapping) and
  `.markdownlint-cli2.jsonc` configures Markdown linting; both are dev
  dependencies in `package.json`, not product dependencies.
- Every authored skill file and repository guide passes `npm run lint:md` and
  `npm run format:check`. `npm run validate` and `npm run validate:all` include
  both checks.
- Any diagram in a skill, guide, or README uses a Mermaid fenced code block
  (for example `flowchart` or `sequenceDiagram`) rather than ASCII art.
- The vendored `.agents/` skill, `docs/research/`, and `.plan/PLAN.md` are
  excluded from formatting and linting so pre-existing research and vendor
  content stay intact.

## Common skill definition of done

Every skill task (T04–T11) includes these acceptance criteria in addition to its
task-specific criteria:

1. **Contract compliance.** Validator passes, progress row updated, and all
   required `SKILL.md`/reference elements exist within budget.
2. **Version-aware, modern guidance.** `## Project check` detects installed
   versions/configuration; below-gate projects get an upgrade path; current
   stable APIs are preferred; experimental APIs are labeled; deprecated APIs
   are migration-only or anti-patterns.
3. **Complete, focused coverage.** Covers the current-surface checklist in the
   matching research topic; one concern per reference; no duplicated prose; no
   restating knowledge owned by another skill.
4. **Practical and qualitative.** Includes short typed examples, best practices,
   anti-patterns, when-not-to-use boundaries, and concrete validation guidance.
   Writing is imperative, concise, and consistent in terminology.
5. **Type and memory safety.** TypeScript examples compile under strict mode
   with no `any`; external data is `unknown` until validated; callbacks, Effects,
   listeners, subscriptions, timers, and requests clean up; cancellation uses
   `AbortController`; SSR/client serialization never leaks secrets or unfiltered
   user data. HTML/CSS examples are checked against the relevant standard and
   browser behavior.
6. **Independence.** No sibling dependency or cross-skill link. Any optional
   companion handoff names the skill and provides a local fallback floor.
7. **Verified.** Source claims match the research and official sources; run the
   example verification procedure; run the validator and task checks; record
   commands/versions/results in the commit body. If official sources contradict
   the recorded research, correct the matching research file in the same task
   commit and record the correction and source in the commit body.
8. **Context-efficient.** Routing stays within one or two references per task;
   depth lives in references rather than `SKILL.md`. Type guidance lives beside
   the API or workflow it types; do not create standalone TypeScript-only
   references unless the user explicitly asks for one.
9. **Formatted.** `npm run lint:md` and `npm run format:check` pass for the
   changed skill and guides; any diagram is a Mermaid fenced block, not ASCII
   art.

## Example verification procedure

For every code-bearing skill task, before committing:

1. Create a temporary workspace **outside this repository** and install the
   exact versions from `docs/research/version-matrix.md` needed for the skill:
   React 19.3.1, React DOM 19.3.1, `@types/react` 19.3.4, `@types/react-dom`
   19.3.0, `@types/node` 26.6.12, Next.js 16.5.3, `@reduxjs/toolkit` 2.17.0,
   `react-redux` 9.3.3, `tailwindcss` 4.3.5, `@tailwindcss/postcss` 4.3.5,
   `@tailwindcss/turbopack` 4.3.5, and TypeScript 7.1.2.
2. Put representative runnable examples in the workspace, including the
   preferred patterns shown in the skill. Typecheck TypeScript with `strict`
   and `jsx: react-jsx` using `tsc --noEmit`. Snippets using framework-generated
   types (for example Next.js route props) are checked in a minimal scaffold or
   against the framework's current generated types. Node API examples use
   `@types/node`.
3. Compile representative Tailwind CSS/PostCSS input and confirm the expected
   utilities are emitted. Do not commit generated CSS. For the Next.js 16.5
   Turbopack path, either compile in a minimal Next 16.5 scaffold with
   `@tailwindcss/turbopack` or explicitly record that the loader/package and
   configuration were docs-verified only.
4. Record the exact commands, versions, and outcomes in the task commit body.
   Delete the temporary workspace. Never commit `node_modules`, lockfiles, or
   fixture projects. If a check cannot run, state that plainly and do not claim
   it passed.

If a fixture workflow is introduced locally later, add `node_modules/` to
`.gitignore` first.

## Execution rules

For every task:

1. Read the task, the relevant research files, and the files being changed.
2. Implement only the declared scope, plus the progress-row update and any
   verified research correction described below.
3. Validate against official sources, run the example verification procedure,
   and run the task's validation commands.
4. Mark the task's row Complete in `.plan/PLAN.md`; that status change is the
   only edit to `.plan/PLAN.md` for an implementation task. Hardening tasks
   H00–H23 are registered in the *Hardening follow-up* section below and in
   `.plan/SKILLS-HARDENING-PLAN.md`; each hardening commit updates its task
   status row in both files.
5. If an official source contradicts `docs/research/<topic>.md`, update that
   matching research file (and `docs/research/version-matrix.md` for a version
   change) in this commit. These are the only additional files allowed beyond
   the declared scope, and only for verified corrections.
6. Stage the declared files, any verified research correction, and
   `.plan/PLAN.md` explicitly with `git add <paths>`; never use `git add -A`
   or stage unrelated untracked files. Review `git diff --cached` for
   unintended changes.
7. Commit with the provided Conventional Commit message, appending a short
   validation block (commands, pinned versions checked, outcomes) to the commit
   body before starting the next task.
8. Run `git status --short` before and after the commit.

**Progress bookkeeping:** `.plan/PLAN.md` is the one shared file every task may
edit; only its status table (or, for a registered hardening task, its
*Hardening follow-up* row) changes. There is no commit-hash column because a
commit cannot contain its own hash. Do not amend a commit to add it.

**Research corrections:** A skill task must not copy stale guidance just to
stay inside scope. If official sources differ from the research note, correct
the matching `docs/research/<topic>.md` and, when versions change,
`docs/research/version-matrix.md` in the same commit; record the source, old
claim, and correction in the commit body and task validation notes.

Global Git safety:

- Never modify or overwrite unrelated user changes.
- Never use destructive Git commands.
- Never commit unrelated or untracked files.
- Never amend, rebase, force-push, or push unless explicitly asked.
- If validation fails, fix it before committing; do not commit incomplete work.

## Progress

| Task | Title | Status |
| --- | --- | --- |
| T00 | Initialize Git baseline | Complete |
| T01 | Publish research and documentation index | Complete |
| T02 | Repository architecture and authoring contract | Complete |
| T03 | Skill and documentation validation tooling | Complete |
| T04 | React skill | Complete |
| T05 | Next.js skill | Complete |
| T06 | Accessibility skill | Complete |
| T07 | Web performance skill | Complete |
| T08 | Redux Toolkit skill | Complete |
| T09 | RTK Query skill | Complete |
| T10 | Tailwind CSS skill | Complete |
| T11 | Debugging skill | Complete |
| T12 | README and integration recipes | Complete |
| T13 | CI validation workflow | Complete |

## Hardening follow-up

Closure matrix: [SKILLS-HARDENING-CLOSURE.md](SKILLS-HARDENING-CLOSURE.md) (H23).

The skills hardening audit ([SKILLS-HARDENING-REPORT.md](SKILLS-HARDENING-REPORT.md)) and its remediation
plan ([SKILLS-HARDENING-PLAN.md](SKILLS-HARDENING-PLAN.md)) are registered here as follow-up tasks H00–H23. The
hardening plan owns task scope, work items, Files lists, acceptance criteria, and the closure matrix; this section is
the canonical progress register. Each hardening commit updates its own task row here **and** the mirror status table in
`.plan/SKILLS-HARDENING-PLAN.md`. No commit contains its own hash: prior commit references are recorded in the next
task's update or backfilled at H23.

| Task | Phase | Scope | Status |
| --- | --- | --- | --- |
| H00 | 0 | Plan registration and progress governance | Complete |
| H01 | 0 | Example verification harness + static validator rules | Complete |
| H02 | 0 | Cross-skill DevTools sanitizer correction + redaction | Complete |
| H03 | 0 | React correctness blockers + `dom-and-ssr` split | Complete |
| H04 | 0 | Next.js example correctness + cache split | Complete |
| H05 | 0 | Security hardening (Next.js, React, Debugging) | Complete |
| H06 | 0 | Accessibility normative/APG corrections | Complete |
| H07 | 0 | Accessibility coverage + new references | Complete |
| H08 | 0 | Web performance correctness + measurement references | Complete |
| H09 | 0 | Redux Toolkit correctness + SSR isolation | Complete |
| H10 | 0 | RTK Query correctness + runtime examples | Complete |
| H11 | 0 | Tailwind correctness + v3 migration reference | Complete |
| H12 | 0 | Debugging correctness + Next.js server debugging | Complete |
| H13 | 1 | Validator completion + harness Tier 2/3 + budget report | Complete |
| H14 | 1 | CI hardening | Complete |
| H15 | 1 | React coverage + new references | Complete |
| H16 | 1 | Next.js coverage + new references | Complete |
| H17 | 1 | Web performance coverage/expansions | Complete |
| H18 | 1 | Redux Toolkit coverage + new references | Complete |
| H19 | 1 | RTK Query coverage + new references | Complete |
| H20 | 1 | Tailwind coverage + new references | Complete |
| H21 | 1 | Debugging coverage + new references | Complete |
| H22a | 1 | Sources and research corrections | Complete |
| H22b | 1 | Docs, contract, ownership, README reconciliation | Complete |
| H23 | 2 | Final verification and release gate | Complete |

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

**Objective:** Turn the research into the normative repository contract that
every skill task follows.

**Scope:** Author repository policy (`AGENTS.md`), skill ownership and the exact
progressive-disclosure contract (`docs/skill-architecture.md`), and authoring
rules (`docs/authoring.md`). Update `docs/index.md` and `CLAUDE.md` to point to
the normative documents. Do not add the skill catalog README yet; it depends on
all skills existing.

**Expected files:**

- `AGENTS.md`
- `docs/skill-architecture.md`
- `docs/authoring.md`
- `docs/index.md`
- `CLAUDE.md`

**Dependencies:** T01.

**Acceptance criteria:**

- `AGENTS.md` owns repository policy and maps each rule to its normative
  document; `docs/skill-architecture.md` owns ownership and the skill contract;
  `docs/authoring.md` owns editorial, source, example, and verification rules.
- Exactly one owner is named for every major concept and skill; the dependency
  direction is acyclic and every skill is declared standalone.
- The docs restate the **Skill contract** exactly: frontmatter allowlist and
  description limit, 9,500-character/500-line budgets, `**Version:**` lines,
  required `SKILL.md` sections, reference headers/sources, no reference chains
  or cross-skill links, and exact placeholder rules.
- Editorial standards are explicit: concise imperative prose, consistent
  terminology, minimal snippets, preferred pattern first, labeled
  anti-patterns, explicit when-not-to-use boundaries, no duplicated prose, and
  one- or two-reference routing.
- Formatting standards are explicit: Prettier `printWidth` 120 and
  `markdownlint-cli2` using `.markdownlint-cli2.jsonc`; diagrams use Mermaid
  fenced blocks instead of ASCII art; both tools are dev dependencies wired into
  `npm run validate` and `npm run validate:all`.
- Version gates and outdated-version behavior are defined.
- TypeScript, security, SSR serialization, cleanup, and the example
  verification procedure are explicit.
- Type guidance is embedded in the reference that owns the API or workflow;
  standalone TypeScript-only reference files are not introduced unless the
  user explicitly requests one.
- Source policy requires primary sources and an access date, and
  `docs/authoring.md` documents the validator's primary-source allowlist,
  including every primary domain used by `docs/research/`. A maintenance
  process covers re-checking sources, updating version lines/access dates,
  replacing stale guidance, and keeping the version matrix current.
- Local skill placement rules are preserved: authored skills in `skills/`,
  installed skills left in `.agents/skills/`.
- `docs/index.md` links the new guides, and `CLAUDE.md` points to the normative
  documents without duplicating numeric limits or stale status text.

**Validation steps:**

- Check all relative Markdown links resolve.
- Cross-check every ownership rule against
  `docs/research/architecture.md` and every contract value against this plan.
- Search for contradictions across `docs/research/conventions.md`,
  `docs/research/architecture.md`, `docs/research/version-matrix.md`, and
  `CLAUDE.md`.
- Review the diff for unrelated files.

**Conventional Commit message:**

```text
docs(architecture): define skill ownership and authoring contract

- Establish the eight-skill ownership matrix and acyclic handoff model.
- Define exact progressive-disclosure budgets, required skill/reference
  structure, version gates, and the self-contained fallback rule.
- Specify TypeScript, security, SSR serialization, editorial, source,
  example-verification, and maintenance rules.
- Point CLAUDE.md and docs/index.md to the normative documents.
```

---

## T03 — Skill and documentation validation tooling

**Objective:** Add a quality gate that enforces the skill contract, exact
membership, isolation, Markdown link integrity, context budgets, and Markdown
formatting/linting.

**Scope:** Add TypeScript validation scripts and tests (executed with `tsx` and
checked by a strict `tsconfig.json` typecheck), the dependency-free validator
implementation, and the Markdown quality tooling: `markdownlint-cli2` and
`prettier` as `devDependencies` with `.markdownlint-cli2.jsonc`, `.prettierrc`
(`printWidth` 120), `.prettierignore`, and `package-lock.json`.
The skill baseline packages are also pinned as `devDependencies` for version
tracking, but validation scripts must not import them and must not require
installing React, Next.js, or other product dependencies to validate the
repository.

**Expected files:**

- `package.json`
- `package-lock.json`
- `tsconfig.json`
- `.markdownlint-cli2.jsonc`
- `.prettierrc`
- `.prettierignore`
- `scripts/validate-skills.ts`
- `scripts/validate-docs.ts`
- `tests/validate-skills.test.ts`
- `tests/validate-docs.test.ts`

**Dependencies:** T02.

**Acceptance criteria:**

- CLI interface:
  - `npx tsx scripts/validate-skills.ts [skill-path ...] [--require-all]
    [--isolation]` accepts zero, one, or many paths; no paths means all
    `skills/*` directories.
  - `--require-all` enforces the exact eight manifest names (`react`, `nextjs`,
    `accessibility`, `web-performance`, `redux-toolkit`, `rtk-query`,
    `tailwind-css`, `debugging`) and fails on any missing or unexpected skill
    directory.
  - `--isolation` copies each selected skill directory alone into a temporary
    directory and validates it there, proving no sibling files are required.
  - Unknown flags, missing explicit paths, and paths outside `skills/` fail.
    Exit `1` on any validation failure and `0` on success.
- Package scripts: `npm test` runs Node tests; `npm run typecheck` runs
  `tsc --noEmit` on the TypeScript scripts/tests; `npm run validate` checks
  working-tree docs, all existing skills (zero skills is valid before skills
  exist), Markdown lint (`npm run lint:md`), and Prettier formatting
  (`npm run format:check`); `npm run validate:all` checks docs, runs
  `--require-all`, runs `--isolation`, and runs both formatting checks.
- Formatting and lint tooling:
  - `markdownlint-cli2`, `prettier`, `tsx`, and the pinned skill baseline packages
    are `devDependencies` for tooling/version tracking (`package-lock.json` is
    committed); no production dependencies are declared.
  - `.prettierrc` sets `printWidth` to 120 with Markdown prose wrapping;
    `.markdownlint-cli2.jsonc` configures lint rules and excludes `.agents/`,
    `.claude/`, `.plans/`, `node_modules/`, `docs/research/`, and `.plan/`.
  - `.prettierignore` excludes the same vendored, research, plan, and lockfile
    paths so existing research/vendor content is not rewritten.
  - `npm run lint:md` and `npm run format:check` pass for the repository guides
    and all authored skills.
- Skill validator checks:
  - skill directory and `SKILL.md` existence;
  - frontmatter allowlist (`name`, `description`, `license`, `compatibility`,
    `metadata`, `allowed-tools`), required fields, types, name rules,
    directory/name match, 1–1,024-character description, `Use when` prefix, and
    non-empty body;
  - `SKILL.md` 9,500-character/500-line caps, required `**Version:**` line, and
    required `## Project check`, `## Route the task`, `## Scope and fallback`,
    and `## Validation` sections;
  - every `references/*.md` file exists, is directly linked from `SKILL.md`,
    and every relative link inside `SKILL.md` resolves inside the skill
    directory;
  - each reference has a title, `## Read this when`, `**Version:**`, and final
    `## Sources`; references contain no links to other files or skills;
  - `## Sources` includes an `Accessed YYYY-MM-DD` date and at least one URL
    from the documented primary-source allowlist. T02 must document that
    allowlist in `docs/authoring.md`; it includes official documentation,
    release notes, specifications, official package metadata, official GitHub
    release organizations, and must accept every primary domain used by
    `docs/research/` (for example react.dev, nextjs.org, redux.js.org,
    tailwindcss.com, w3.org, web.dev, testing-library.com,
    developer.mozilla.org, developer.chrome.com, typescriptlang.org,
    npmjs.com, and official GitHub release paths). Tests cover accepted and
    rejected sources;
  - reference 9,500-character/500-line caps and balanced code fences;
  - TypeScript code fences reject `: any`, `as any`, `<any>`, `@ts-ignore`, and
    `@ts-expect-error` outside fences explicitly marked as anti-pattern or
    migration examples; tests cover both accepted and rejected fences;
  - exact forbidden markers (`TODO:`, `TBD`, `FIXME`, `[PLACEHOLDER]`,
    `{{...}}`) with no false positive for HTML `placeholder` attributes or
    accessibility prose;
  - no link to another skill, no reference-to-reference chaining, and no
    relative link leaving the skill.
- `scripts/validate-docs.ts` checks relative Markdown links in existing
  working-tree documentation scoped to `README.md`, `CLAUDE.md`, `AGENTS.md`,
  `docs/**/*.md`, and `.plan/PLAN.md`, including files not yet staged. Files
  that do not exist yet (such as `README.md` before T12 or `AGENTS.md` before
  T02) are skipped, so T03–T11 can validate; it excludes `.agents/`,
  `.claude/`, `.plans/`, and `node_modules/`.
- Unit tests cover passing and failing temporary fixtures: invalid
  frontmatter/name/description, >1,024-character description, oversized files,
  missing sections, missing version line, broken internal link, reference
  chain, missing access date, non-primary source, forbidden marker, legitimate
  `placeholder` prose, TypeScript `any`/suppression fence, missing or unexpected
  skill under `--require-all`, isolation copy, missing documentation file
  (skipped), and broken documentation link.
- `npm test` and `npm run validate` succeed before any product skill exists.
  `npm run validate:all` is expected to fail until all eight skills exist and
  is used from T12 onward.
- No production dependencies; `devDependencies` contain `markdownlint-cli2`,
  `prettier`, `tsx`, and the pinned skill baseline packages for version tracking,
  with a committed lockfile.

**Validation steps:**

- `npm test`
- `npm run typecheck`
- `npm run validate`
- `npm run lint:md`
- `npm run format:check`
- Confirm `npm run validate:all` fails while skills are missing, then passes
  once all eight exist.
- Run deliberate broken fixtures through the validator and confirm failures
  name the file and rule.
- Confirm scripts only read/write temporary fixtures during tests.

**Conventional Commit message:**

```text
chore(tooling): add skill contract validation

- Validate Agent Skills frontmatter, naming, required structure, routing,
  source provenance, link integrity, isolation, and context-size budgets.
- Add exact eight-skill strict mode and a copy-isolation smoke check.
- Add working-tree documentation link validation and Node test fixtures
  for failure cases without adding external dependencies.
```

---

## React and Next.js coverage map

This map is the coverage source of truth for T04/T05. Every current production
surface belongs to exactly one reference. Specialist or experimental surfaces
listed under T05's exclusions are intentionally not covered.

### React

| Surface | Reference |
| --- | --- |
| Component decomposition, one component per file, folder/file layout, pages/features/hooks placement, naming | `component-architecture.md` |
| Component model, props/children, state composition, Context, refs, keys, TypeScript patterns | `components-and-state.md` |
| Full current hook set (`useState`, `useReducer`, `useContext`, `useRef`, `useEffect`, `useLayoutEffect`, `useInsertionEffect`, `useId`, `useSyncExternalStore`, `useImperativeHandle`, `useDebugValue`, `useEffectEvent`), Rules of Hooks, cleanup | `hooks-and-effects.md` |
| Custom hook extraction, design, return types, placement, cleanup, testing | `custom-hooks.md` |
| Memory safety: cleanup by resource type, cancellation, stale responses, bounded caches, SSR/module state | `memory-safety.md` |
| Actions, forms, `useActionState`, `useFormStatus`, `useOptimistic`, `requestFormReset`, progressive enhancement, client/server validation boundaries | `forms-and-actions.md` |
| Rendering purity, keys/lists, `lazy`, Suspense, `use`, `startTransition`/`useTransition`, `useDeferredValue`, `Activity`, `ViewTransition`, `addTransitionType`, Fragment refs, `<Profiler>`/StrictMode semantics | `rendering-and-transitions.md` |
| React Compiler 1.0 configuration/adoption/gating/directives/debugging, manual-memo policy, current `eslint-plugin-react-hooks` Rules-of-React coverage | `compiler-and-lint.md` |
| Error boundaries, root error callbacks, hydration recovery, `captureOwnerStack`, event/async error handling, reset/recovery UI | `error-handling.md` |
| React Server Components and Server Function semantics, `'use client'`/`'use server'`, serialization, Context constraints, `cache`/`cacheSignal`, experimental taint, bundler-version caveat | `server-components-and-functions.md` |
| React DOM client roots, portals, `flushSync`, server/static rendering APIs, Node Streams preference, `browser()`, document metadata hoisting, resource preloading/preinit APIs, SSR/hydration | `dom-and-ssr.md` |
| Testing Library, `user-event`, async `act`, Strict Mode, Suspense/actions, error boundaries, hydration, compiler-enabled tests | `testing.md` |

### Next.js (App Router)

| Surface | Reference |
| --- | --- |
| Project structure, layouts/pages/templates, route groups, dynamic/catch-all/optional segments, parallel/intercepting routes and `default.js`, Server/Client boundaries, async request APIs, typed route props, root params | `routing-and-boundaries.md` |
| RSC fetch/database fetching, fetch memoization, `React.cache`, preloading, parallel/sequential fetching, streaming/`loading.tsx`/Suspense/`use`, client data-fetching boundaries, bot/crawler behavior | `data-fetching-and-streaming.md` |
| Cache Components (`cacheComponents` + `partialPrefetching`), `'use cache'` scopes, `cacheLife`/`cacheTag`, invalidation, `refresh`, `ensureStatic`, `instant`, request-time Suspense, cache handlers/durable/multi-instance storage, previous-model migration, auth with Cache Components, draft mode | `cache-components.md` |
| `Link`, `next/form` search-param forms, router/navigation hooks, `useLinkStatus`, redirect helpers/config, prefetching/Partial Prefetching, `navigation()`/`prefetch()`, instant navigation, view transitions/`transitionTypes`, Activity state reset, slow-network UX | `navigation-and-prefetching.md` |
| Server Actions/Server Functions, forms, validation, pending/optimistic UI, single-roundtrip/sequential dispatch, revalidation after mutation | `server-actions-and-forms.md` |
| Route Handlers (methods, Web Request/Response, streaming, webhooks, CORS, status codes) and Proxy (runtime, matcher, rewrites/redirects/headers, limitations) | `route-handlers-and-proxy.md` |
| Expected errors as values, `notFound`, nested `error.tsx`, `global-error.tsx`, `catchError`/`retry`, redirect/not-found semantics, event/async errors, safe fallback UI | `error-handling.md` |
| Authentication/session flows, DAL/DTO, server-only/env vars, taint, CSP, Server Action origins/encryption/IDOR/rate limits, no render side effects, Proxy limits | `security-and-auth.md` |
| Static/generated metadata, viewport, metadata files, OG images/`ImageResponse`, sitemap/robots, JSON-LD, streaming metadata/`htmlLimitedBots` | `metadata-and-seo.md` |
| Global CSS, CSS Modules, external stylesheets, Sass, CSS-in-JS, import order/chunking, FOUC, Tailwind/Turbopack and PostCSS integration | `styling.md` |
| `next/image`, `next/font`, `next/script`, public/static assets, lazy loading/dynamic imports, third-party asset integration | `assets-and-optimization.md` |
| Deployment options/static-export limits, build/Turbopack, self-hosting/cache handlers, multi-instance invalidation, encryption/version-skew keys, streaming proxies, `after()`/shutdown, instrumentation/OpenTelemetry/logging/memory/CDN | `production-and-deployment.md` |
| Vitest/Playwright/`instant()`, TypeScript typed routes/helpers/plugin/TS 7 checker, React Compiler config, bundle analyzer, `useReportWebVitals` handoff, version-matched docs | `testing-and-tooling.md` |

---

## T04 — React skill

**Objective:** Author a standalone React 19.3 engineering skill.

**Scope:** React fundamentals, component/state design, the full current hook
set and Effects, Actions/forms, concurrent rendering, error handling and
recovery, React Compiler and Rules-of-React linting, React Server Components and
Server Function API semantics, React DOM client/server/resource APIs,
standalone SSR/hydration, and React testing. Do not teach Next.js App Router
integration, caching, routing, or framework Server Action security.

**Expected files:**

- `skills/react/SKILL.md`
- `skills/react/references/component-architecture.md`
- `skills/react/references/components-and-state.md`
- `skills/react/references/hooks-and-effects.md`
- `skills/react/references/custom-hooks.md`
- `skills/react/references/memory-safety.md`
- `skills/react/references/forms-and-actions.md`
- `skills/react/references/rendering-and-transitions.md`
- `skills/react/references/compiler-and-lint.md`
- `skills/react/references/error-handling.md`
- `skills/react/references/server-components-and-functions.md`
- `skills/react/references/dom-and-ssr.md`
- `skills/react/references/testing.md`
- `docs/research/react.md` (only if a verified source correction is required)

**Dependencies:** T03.

**Acceptance criteria:**

- Meets the common skill definition of done and the skill contract.
- Frontmatter name is `react`; description names React 19 triggers.
- SKILL.md routes directly to every reference in the React coverage map and
  stays within budget; no standalone TypeScript reference.
- Covers every surface in the React coverage map in its owning reference:
  - the full current hook set, including `useSyncExternalStore`, `useId`,
    layout/insertion effects, imperative/debug hooks, `useEffectEvent`, and
    custom hooks, with Rules-of-React lint guidance;
  - Actions/forms (`useActionState`, `useFormStatus`, `useOptimistic`,
    progressive enhancement);
  - `use()` promise/context reads, transitions, Suspense, `Activity`,
    `ViewTransition`, `addTransitionType`, Fragment refs, and `lazy`;
  - error boundaries, root error callbacks, hydration recovery,
    `captureOwnerStack`, and event/async error boundaries;
  - RSC and Server Function semantics/directives, serialization, Context,
    `cache`/`cacheSignal`, experimental taint caveats, and the framework
    ownership boundary;
  - React DOM client roots, portals, `flushSync`, server/static APIs, Node
    Streams preference, `browser()`, metadata hoisting, resource preloading
    APIs, and standalone hydration;
  - React Compiler 1.0 configuration/adoption/gating/directives/logger/debugging
    and current `eslint-plugin-react-hooks` rules;
  - Trusted Types/`dangerouslySetInnerHTML`, CSP/resource integration, client
    data leakage, and testing with Testing Library/`user-event`/`act`.
- Correctly treats Strict Mode effects, hydration, and effect cleanup.
- Standalone SSR/hydration guidance uses React DOM only and does not import
  Next.js conventions.
- Each reference has one concern: compiler/lint is separate from DOM/SSR, errors
  are separate from transitions, and RSC/Server Function semantics are separate
  from the Next.js framework contract.
- Legacy React APIs appear only as migration notes; experimental APIs such as
  taint are labeled and never required for normal apps.
- Every example is strict TypeScript with no `any` and includes cleanup for
  external resources; anti-patterns are labeled and never used as the primary
  example; no relative links to other skills.

**Validation steps:**

- `npx tsx scripts/validate-skills.ts skills/react`
- `npm test`
- Compare every version-sensitive claim with the expanded
  `docs/research/react.md` and the cited official React/React DOM pages.
- Verify testing guidance against current React 19.3 and Testing Library
  sources; check compiler/lint guidance against current compiler config and the
  stable `eslint-plugin-react-hooks` 7.1.1 package/changelog (the docs page may
  track a release candidate).
- Audit the React coverage map: every surface maps to exactly one expected
  reference, and every expected reference is routed from `SKILL.md`.
- Build a coverage checklist of every API/surface identifier in each React
  coverage-map row and confirm it appears in its owning reference with concrete
  guidance/example or an explicit scoped exclusion; record the checklist result
  in the commit body.
- Search primary examples for removed/deprecated React patterns
  (`ReactDOM.render`, `findDOMNode`, required `forwardRef`, legacy string refs,
  `defaultProps` on function components, `suppressHydrationWarning` misuse);
  allow them only in labeled migration/anti-pattern sections.
- If official sources contradict `docs/research/react.md`, correct that file
  (and `version-matrix.md` for a version change) in this commit and record the
  source/correction in the commit body.
- Run the example verification procedure with React 19.3.1, React DOM 19.3.1,
  matching React 19 types, and TypeScript 7.1.2; record commands and outcomes
  in the commit body.
- Review `git diff --cached` and `git status --short`.

**Conventional Commit message:**

```text
docs(react): add React 19.3 engineering skill

- Route component, state, hooks, forms, rendering, compiler/lint,
  errors, RSC semantics, React DOM/SSR/resources, and testing tasks to
  focused references.
- Cover the full current React 19.3 API surface, error recovery,
  resource loading, and Rules-of-React tooling.
- Add TypeScript-first examples, anti-patterns, and validation guidance
  without duplicating Next.js framework behavior.
```

---

## T05 — Next.js skill

**Objective:** Author a standalone Next.js 16.5 App Router skill.

**Scope:** App Router routing and file conventions, Server/Client boundaries,
data fetching and streaming, Cache Components, navigation/prefetching/view
transitions, Server Actions/forms, Route Handlers and Proxy, error handling,
security/auth, metadata/SEO, styling and assets, production/deployment,
testing/tooling, and explicit specialist/experimental exclusions. Do not
re-teach React fundamentals or React API semantics.

**Expected files:**

- `skills/nextjs/SKILL.md`
- `skills/nextjs/references/routing-and-boundaries.md`
- `skills/nextjs/references/data-fetching-and-streaming.md`
- `skills/nextjs/references/cache-components.md`
- `skills/nextjs/references/navigation-and-prefetching.md`
- `skills/nextjs/references/server-actions-and-forms.md`
- `skills/nextjs/references/route-handlers-and-proxy.md`
- `skills/nextjs/references/error-handling.md`
- `skills/nextjs/references/security-and-auth.md`
- `skills/nextjs/references/metadata-and-seo.md`
- `skills/nextjs/references/styling.md`
- `skills/nextjs/references/assets-and-optimization.md`
- `skills/nextjs/references/production-and-deployment.md`
- `skills/nextjs/references/testing-and-tooling.md`
- `docs/research/nextjs.md` (only if a verified source correction is required)

**Dependencies:** T03, T04.

**Acceptance criteria:**

- Meets the common skill definition of done and the skill contract.
- Frontmatter name is `nextjs`; description names Next.js 16 App Router
  triggers and explicitly separates it from standalone React.
- SKILL.md routes every reference in the Next.js coverage map directly and
  stays within budget; no standalone TypeScript reference.
- SKILL.md detects installed Next/React versions, `cacheComponents`,
  `partialPrefetching`, bundler, and compiler configuration before applying
  guidance.
- Covers every surface in the Next.js coverage map in its owning reference:
  - App Router structure/file conventions, layouts/pages/templates, route
    groups, dynamic/catch-all/optional/parallel/intercepting routes and
    `default.js`, special files, async request APIs, route prop helpers, and
    root params;
  - RSC data fetching, database/ORM access, fetch memoization, `React.cache`,
    preloading, parallel/sequential requests, `loading.tsx`/Suspense/`use`
    streaming, client data-fetching boundaries/cache coordination, and bot
    behavior;
  - Cache Components scopes and invalidation, request-time Suspense, `io()`/
    `connection()`, `ensureStatic`, `instant`, durable cache handlers,
    multi-instance tag coordination, auth-with-Cache-Components patterns, draft
    mode, and migration-only handling of apps on the previous model;
  - Current enablement: `cacheComponents: true` with `partialPrefetching: true`;
    explain the unset warning and that `partialPrefetching: false` is only for
    migration, never the default;
  - navigation hooks and redirects, prefetching/Partial Prefetching, `navigation()`/
    `prefetch()`, instant navigation, view transitions/`transitionTypes`,
    Activity state reset, and slow-network feedback;
  - Server Actions/forms validation/pending/optimistic/revalidation behavior;
    Route Handlers and Proxy mechanics, runtime, matcher, and limitations;
  - error boundaries/not-found/`catchError`/retry and expected-error handling;
  - auth/DAL/DTO, server-only/env vars, taint, CSP, Server Action
    origins/encryption/IDOR/rate limits, render-side-effect rules, and client
    prop leakage;
  - metadata/SEO/OG/streaming metadata, CSS/style integration, current
    `next/image`/`next/font`/`next/script`/lazy-loading/assets behavior;
  - production deployment/self-hosting/cache handlers/version skew/
    instrumentation/`after()`/CDN behavior, and current TypeScript build/typegen,
    testing, compiler, and analyzer tooling.
- Cache Components with Partial Prefetching is the recommended model for
  current work; apps without it receive migration-only guidance and never a
  mixed model.
- Covers current `docs/research/nextjs.md` items including `catchError`, root
  params, non-empty `generateStaticParams`, `React.cache` vs server cache,
  `next/image` defaults, bundle analysis, and version-matched docs.
- Does not teach Pages Router, `middleware.ts` as current, synchronous request
  APIs, or route segment caching configs under Cache Components.
- Explicitly excludes specialist/experimental topics named in the research note
  (MDX, PWA, i18n routing, multi-zone/multi-tenant, custom server/webpack,
  adapter authoring, AI SDK, analytics vendor setup, video optimization,
  durable background-job SDKs, platform-specific deployment, experimental 16.5
  features including auth interrupts (`forbidden`/`unauthorized`)) with
  pointers where useful.
- React fundamentals and React API semantics are referenced, not duplicated;
  Tailwind syntax is deferred to the Tailwind skill while Next.js owns CSS
  integration.
- Experimental 16.5 features are clearly labeled and not default guidance.

**Validation steps:**

- `npx tsx scripts/validate-skills.ts skills/nextjs`
- `npm test`
- Compare against the expanded `docs/research/nextjs.md` and the cited Next.js
  16.5 getting-started/guides/API docs.
- Audit the Next.js coverage map: every surface maps to exactly one expected
  reference, and every expected reference is routed from `SKILL.md`.
- Build a coverage checklist of every API/surface identifier in each Next.js
  coverage-map row and confirm it appears in its owning reference with concrete
  guidance/example or an explicit scoped exclusion; record the checklist result
  in the commit body.
- Verify the current Cache Components enablement contract: both
  `cacheComponents: true` and `partialPrefetching: true`, the warning when
  `partialPrefetching` is unset, and `partialPrefetching: false` only as a
  migration exception.
- Search for obsolete patterns (`getServerSideProps`, `middleware.ts` as
  current, `dynamic = 'force-dynamic'` as recommendation, `next lint`, AMP,
  `next/legacy/image`, `images.domains`).
- Verify the Next.js/Tailwind CSS integration against both the Next.js CSS docs
  and T10: Turbopack uses `@tailwindcss/turbopack`; PostCSS is the
  webpack/Rspack fallback; Tailwind syntax stays in T10.
- Check cross-framework claims about React, Redux, and RTK Query match the
  owning research and do not duplicate store or component tutorials.
- If official sources contradict `docs/research/nextjs.md`, correct that file
  (and `version-matrix.md` for a version change) in this commit and record the
  source/correction in the commit body.
- Run the example verification procedure with Next.js 16.5.3, React 19.3.1,
  matching React 19 types, and TypeScript 7.1.2; use a minimal scaffold for
  generated route types and record commands/outcomes in the commit body.
- Review the staged diff.

**Conventional Commit message:**

```text
docs(nextjs): add Next.js 16.5 App Router skill

- Route App Router structure, data fetching, caching, navigation,
  actions/forms, route handlers/Proxy, errors, security/auth, metadata,
  styling/assets, production, and tooling to focused references.
- Document current Next.js 16.5 APIs, cache persistence, deployment
  behavior, typed route helpers, and production guardrails.
- Add explicit specialist/experimental exclusions and avoid duplicating
  React, Redux, Tailwind, accessibility, or performance ownership.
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
- `docs/research/accessibility.md` (only if a verified source correction is required)

**Dependencies:** T03.

**Acceptance criteria:**

- Meets the common skill definition of done and the skill contract.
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

- `npx tsx scripts/validate-skills.ts skills/accessibility`
- `npm test`
- Verify success-criterion names/levels and thresholds against the W3C WCAG
  2.2 page and APG.
- Confirm no claim that automated scanning proves conformance.
- Verify HTML/ARIA examples against the specification and browser behavior;
  run any TypeScript examples through the example verification procedure and
  record versions/outcomes in the commit body.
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
- `docs/research/web-performance.md` (only if a verified source correction is required)

**Dependencies:** T03.

**Acceptance criteria:**

- Meets the common skill definition of done and the skill contract.
- States LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at p75, mobile and desktop
  separately; identifies TTFB/FCP/TBT correctly.
- Requires field-first diagnosis and reproduction before optimization.
- Covers LCP subparts, INP input/processing/presentation breakdown, and CLS
  causes/fixes.
- Includes ownership handoffs by name for React, Next.js, Tailwind, and
  debugging without linking outside the skill.
- Does not use FID as a current metric or recommend blanket lazy loading /
  blanket preloading.
- Verifies APIs not covered by the research note (such as `scheduler.yield`
  and LoAF guidance) against current official sources before including them;
  omit unverified claims.

**Validation steps:**

- `npx tsx scripts/validate-skills.ts skills/web-performance`
- `npm test`
- Cross-check thresholds and recommendations against
  `docs/research/web-performance.md` and web.dev pages.
- Search for FID-as-current and unverified API claims.
- Run the example verification procedure for runnable TypeScript/JavaScript
  measurement examples and record commands/outcomes in the commit body.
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
- `skills/redux-toolkit/references/selectors-and-entities.md`
- `skills/redux-toolkit/references/async-and-side-effects.md`
- `skills/redux-toolkit/references/react-integration.md`
- `skills/redux-toolkit/references/ssr-and-nextjs.md`
- `skills/redux-toolkit/references/testing.md`
- `docs/research/redux-toolkit.md` (only if a verified source correction is required)

**Dependencies:** T03, T04, T05.

**Acceptance criteria:**

- Meets the common skill definition of done and the skill contract.
- Uses RTK 2.17 patterns and `.withTypes` typed hooks; no `any`.
- Embeds type guidance beside the API it types: `RootState`/`AppDispatch`
  inference in `store-and-slices.md`; typed selectors and entity adapters in
  `selectors-and-entities.md`; thunk/listener payload and error types in
  `async-and-side-effects.md`; `.withTypes` hooks and component-facing types in
  `react-integration.md`; provider/initial-state types in `ssr-and-nextjs.md`;
  test store/helper types in `testing.md`. No standalone TypeScript reference.
- Covers the current-surface items in `docs/research/redux-toolkit.md`,
  including RTK-owned `Draft`/`Patch` types, entity `removeMany({ where })` and
  `selectByIds`, listener middleware `checkCurrent`, and `combineSlices`.
- Explains client-state scope: no duplicating server responses; no Redux for
  local/URL/form state by default.
- SSR guidance creates a store per request, never at module scope, and safely
  serializes preloaded state.
- Owns the Next.js client-store boundary: Client Component provider, lazy store
  factory, synchronous initialization, serializable props, route-state reset,
  and no RSC store access.
- Explicitly avoids copying Redux's `dynamic = 'force-dynamic'` example into
  Cache Components apps.
- Does not own or duplicate RTK Query API reducer/middleware wiring, cache
  seeding, invalidation, or SSR limits; it may name RTK Query as an optional
  companion.
- Testing coverage includes fresh stores per test and selector/side-effect
  behavior.

**Validation steps:**

- `npx tsx scripts/validate-skills.ts skills/redux-toolkit`
- `npm test`
- Verify against `docs/research/redux-toolkit.md` and official Redux docs for
  2.17/Next/SSR.
- Check for module-scope stores, `useEffect` initialization, duplicate server
  caches, and deprecated APIs.
- Confirm integration language matches the React and Next.js skills without
  duplicating their fundamentals, and leaves RTK Query cache wiring to T09.
- Confirm type patterns are embedded in the owning references and no standalone
  TypeScript reference exists.
- Run the example verification procedure with `@reduxjs/toolkit` 2.17.0,
  `react-redux` 9.3.3, React 19.3.1, matching types, and TypeScript 7.1.2;
  record commands/outcomes in the commit body.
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
- `skills/rtk-query/references/endpoints-and-base-queries.md`
- `skills/rtk-query/references/cache-and-request-lifecycle.md`
- `skills/rtk-query/references/mutations-and-optimistic-updates.md`
- `skills/rtk-query/references/framework-integration.md`
- `skills/rtk-query/references/ssr-and-hydration.md`
- `skills/rtk-query/references/testing.md`
- `docs/research/rtk-query.md` (only if a verified source correction is required)

**Dependencies:** T03, T04, T05, T08.

**Acceptance criteria:**

- Meets the common skill definition of done and the skill contract.
- Covers current 2.14–2.17 behavior: per-store runtime, `initiate()` result
  semantics, `upsertQueryData` Promise support, `upsertQueryEntries` options,
  guarded `undo`, `removeQueryData`, refetch max-age options, `prefetch`
  Promise, cache entry selectors, and the DevTools action sanitizer.
- Explains generated hooks, tagging, cache retention, polling/refetch controls,
  custom base queries, optimistic updates with rollback, and streaming cleanup.
- Clearly separates RTK Query client cache from Next.js server caches.
- For Next.js App Router: client-only fetching, RSC fetch for server data,
  per-store cache isolation, serializable cache seeding, and independent
  invalidation after mutations. It does not re-teach store factory, provider
  placement, route-state reset, or SSR store transfer owned by T08.
- Explicitly states that RTK Query's Pages Router `next-redux-wrapper` SSR recipe
  does not apply to App Router, and generic SSR support is unstable.
- No hard dependency on Redux Toolkit skill; includes a minimal store/ApiProvider
  setup floor when Redux Toolkit skill is absent, limited to enabling RTK Query.
- Owns API reducer/middleware wiring, per-store runtime, cache seeding,
  server/client cache separation, invalidation, and SSR limits.
- Strict TypeScript endpoint generics and error types; no `any`. Type guidance
  lives beside the owning API: endpoint argument/result/error generics and tag
  types in `endpoints-and-base-queries.md`; mutation/hook/cache-update types in
  `mutations-and-optimistic-updates.md`; store/middleware wiring types in
  `framework-integration.md`; SSR cache-seeding types in
  `ssr-and-hydration.md`; test types in `testing.md`. No standalone TypeScript
  reference.

**Validation steps:**

- `npx tsx scripts/validate-skills.ts skills/rtk-query`
- `npm test`
- Verify against `docs/research/rtk-query.md`, RTK 2.14–2.17 release notes, and
  current Redux RTK Query docs.
- Check for Pages Router SSR copied into App Router guidance, duplicate store
  data, missing cleanup, or `any`.
- Confirm integration wording matches Redux Toolkit, React, and Next skills
  without duplicating store/provider/route-reset guidance.
- Confirm type patterns are embedded in the owning references, the API
  reference is named `endpoints-and-base-queries.md`, and no standalone
  TypeScript reference exists.
- Run the example verification procedure with `@reduxjs/toolkit` 2.17.0,
  `react-redux` 9.3.3, React 19.3.1, matching types, and TypeScript 7.1.2;
  record commands/outcomes in the commit body.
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
composition, and narrowly scoped Tailwind-specific accessibility-expression and
build/output mechanics. WCAG criteria and performance measurement stay in their
owning skills.

**Expected files:**

- `skills/tailwind-css/SKILL.md`
- `skills/tailwind-css/references/setup-and-sources.md`
- `skills/tailwind-css/references/theme-and-tokens.md`
- `skills/tailwind-css/references/responsive-and-variants.md`
- `skills/tailwind-css/references/composition-and-maintainability.md`
- `skills/tailwind-css/references/accessible-styling.md`
- `skills/tailwind-css/references/build-and-output.md`
- `docs/research/tailwind-css.md` (only if a verified source correction is required)

**Dependencies:** T03.

**Acceptance criteria:**

- Meets the common skill definition of done and the skill contract.
- Uses `@import "tailwindcss";` and CSS-first `@theme`/`@source`/`@utility`
  patterns as the default; no v3 `tailwind.config.js` default.
- Covers Vite (`@tailwindcss/vite`), Next.js 16.5 default Turbopack
  (`@tailwindcss/turbopack` via `turbopack.rules`), the PostCSS fallback for
  webpack/Rspack, and dedicated webpack/CLI integrations without teaching
  framework internals.
- Explains the official-guide divergence: Next.js 16.5 CSS docs configure the
  Turbopack loader for the default bundler, while Tailwind's Next.js guide
  still shows PostCSS. Follow the project's actual bundler and never configure
  both for the same build.
- Covers v4.2/4.3 current features: logical properties, new neutral palettes,
  container size queries, scrollbar/zoom/tab utilities, stacked/compound
  variants, `--default()`, `font-features-*`, `@source not`, the dedicated
  webpack/Turbopack loaders, and `@config` only as a migration path.
- Warns against dynamic class-name construction, blanket
  `@source inline(...)`, and mixing Tailwind build integrations.
- Deprecated `start-*`/`end-*` are not primary examples.
- `accessible-styling.md` covers only Tailwind syntax/variants used to express
  accessible states and defers WCAG criteria to the accessibility skill.
  `build-and-output.md` covers only scanning/CSS generation and defers
  measurement/budgets to the web-performance skill.

**Validation steps:**

- `npx tsx scripts/validate-skills.ts skills/tailwind-css`
- `npm test`
- Verify setup and feature claims against Tailwind v4.3 install, Next.js 16.5
  CSS docs, Tailwind's Next.js guide, and v4.3 release notes; record the
  Turbopack-vs-PostCSS explanation accurately.
- Verify the `@tailwindcss/turbopack` 4.3.5 package/config against the current
  Next.js CSS documentation and confirm T05's styling reference does not
  contradict it. Record the exact config snippet/package version and whether it
  was compiled in a minimal Next 16.5 scaffold or docs-verified only.
- Check for v3 directives/config presented as default, dynamic class names in
  primary examples, or both Turbopack and PostCSS configured for one build.
- Compile a representative Tailwind/PostCSS sample with `tailwindcss` 4.3.5 and
  `@tailwindcss/postcss` 4.3.5; confirm expected utilities are emitted and
  record commands/outcomes in the commit body.
- Review the staged diff.

**Conventional Commit message:**

```text
docs(tailwind-css): add Tailwind CSS 4.3 engineering skill

- Document CSS-first setup, source scanning, theme tokens, and current
  build integrations for v4.3, including Next.js 16.5 Turbopack and
  PostCSS fallback paths.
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
- `skills/debugging/references/state-debugging.md`
- `skills/debugging/references/memory-and-leaks.md`
- `skills/debugging/references/production-debugging.md`
- `docs/research/debugging.md` (only if a verified source correction is required)

**Dependencies:** T03.

**Acceptance criteria:**

- Meets the common skill definition of done and the skill contract.
- Begins with reproduction and evidence, then one-variable changes and a
  regression test; no shotgun debugging.
- Covers React DevTools, React 19.2 Performance Tracks, React 19.3 hydration
  and Strict Mode effects, component stacks, and error boundaries.
- Covers Next.js 16.5 MCP tools, Request Insights, Instant Insights/Navigation
  Inspector, Cache Components validation insights, bundle analysis, and
  version-matched docs.
- Covers Redux DevTools, RTK Query cache/action inspection, and per-store
  isolation in a dedicated state-debugging reference.
- Covers memory/subscription leaks and cleanup in a dedicated reference.
- Includes production source maps, structured logging, redaction, and no-secrets
  rules.
- Labels experimental DevTools/MCP integrations (for example React DevTools
  MCP) as experimental and never required.
- Framework-specific correct behavior stays in owning skills; this skill owns
  diagnosis and verification.

**Validation steps:**

- `npx tsx scripts/validate-skills.ts skills/debugging`
- `npm test`
- Verify tools and flags against `docs/research/debugging.md` and current React
  and Next.js docs.
- Check that no guidance recommends disabling checks or suppressing hydration
  warnings without root-cause analysis.
- Run the example verification procedure for runnable debugging scripts and
  record commands/outcomes in the commit body.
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
boundaries, install/consumption instructions using the real repository
(`shiv-source/frontend-skills`), validation commands, research link, and
cross-skill recipes. Refresh `docs/index.md` and `CLAUDE.md` to the completed
layout and add a maintenance/refresh section. Do not use placeholder remote
URLs.

**Expected files:**

- `README.md`
- `docs/integration-recipes.md`
- `docs/index.md`
- `CLAUDE.md`

**Dependencies:** T03, T04–T11.

**Acceptance criteria:**

- README lists all eight skills with their supported baselines and primary use
  cases.
- Explains progressive disclosure and standalone installation, with
  consumption commands that match the verified skills CLI syntax and the real
  `shiv-source/frontend-skills` repository.
- Provides copy-paste prompts for React-only, Next.js-only, Redux/RTK Query,
  Tailwind, accessibility, performance, and debugging tasks.
- Documents that authored skills live in `skills/` while locally installed
  skills remain in `.agents/skills/`.
- Includes `npm test`, `npm run validate`, `npm run validate:all`, and the
  research index link.
- Integration recipes explicitly cover standalone React SPA and SSR, standalone
  React + Redux/RTK Query, standalone Next.js, Next.js + Redux + RTK Query, and
  cross-cutting Tailwind/accessibility/performance/debugging workflows without
  contradicting skill boundaries.
- Explains the maintenance process: re-check sources, update `**Version:**` and
  access dates, replace stale guidance, and keep the version matrix and docs
  index current.
- `docs/index.md` reflects the completed repository layout and links the README
  and normative guides; `CLAUDE.md` points to normative docs and contains no
  stale "skills empty"/"no tooling" status or duplicated numeric limits.
- All links resolve; no broken relative paths.

**Validation steps:**

- `npm run validate:all`
- `npm test`
- Check every README skill link and relative documentation link.
- Confirm every version in README matches `docs/research/version-matrix.md`.
- Search for stale status text (`skills/ is currently empty`, `no package.json`,
  `after implementation`, `planned`) in `CLAUDE.md` and `docs/index.md`.
- Run the example verification procedure for runnable README/recipe code.
- Review the staged diff.

**Conventional Commit message:**

```text
docs(readme): document frontend skill catalog and usage

- Add the eight-skill catalog, supported versions, and progressive
  disclosure model.
- Document installation, usage prompts, composition boundaries, validation
  commands, and the maintenance/refresh process.
- Add integration recipes for standalone React SPA/SSR, React + Redux/RTK
  Query, standalone Next.js, Next.js + Redux/RTK Query, and cross-cutting
  workflows.
- Refresh docs/index.md and CLAUDE.md to the completed layout.
```

---

## T13 — CI validation workflow

**Objective:** Run the repository quality gates automatically on pushes and pull
requests.

**Scope:** Add a minimal GitHub Actions workflow using the repository's Node
checks. Pin Node.js 26 (verified locally) and action major versions verified
against official tags before commit. Do not add deployment or publishing steps.

**Expected files:**

- `.github/workflows/ci.yaml`

**Dependencies:** T03, T12.

**Acceptance criteria:**

- Workflow triggers on pushes and pull requests.
- Uses Node.js 26 via `actions/setup-node`, installs the dev dependencies with
  `npm ci`, and runs `npm test` and `npm run validate:all` (including
  `lint:md` and `format:check`).
- Action major versions are checked against official release tags and recorded
  in the commit body before commit; no unverified floating major is used.
- Workflow YAML parses with a real YAML parser; the exact check command is
  recorded in the commit body (for example
  `ruby -ryaml -e 'YAML.load_file(".github/workflows/ci.yaml")'`).
- No secrets or separate product dependency installation beyond `npm ci`
  installing the committed devDependencies; network access is limited to the
  verified GitHub actions and the npm registry for `npm ci`.
- No release, publish, or deployment behavior.

**Validation steps:**

- Parse the workflow YAML with the recorded parser command.
- Run the same commands locally (`npm test && npm run validate:all`).
- Verify action tags with official release pages or
  `git ls-remote --tags https://github.com/actions/checkout.git` and the
  equivalent for `actions/setup-node`.
- Review the staged diff.

**Conventional Commit message:**

```text
ci: validate skill contracts and documentation

- Run the dependency-free tests and strict skill/documentation validation
  on pushes and pull requests with Node.js 26.
- Keep the workflow focused on repository integrity with verified action
  versions and no publishing steps.
```

---

## Final acceptance gate

After T13, verify without creating extra commits unless a fix is required:

- `npm test`
- `npm run typecheck`
- `npm run validate:all` (strict eight-skill manifest, isolation smoke check,
  documentation links, Markdown lint, and Prettier formatting)
- `npm run lint:md` and `npm run format:check` pass across authored skills and
  guides; diagrams use Mermaid, not ASCII art.
- All eight directories exist under `skills/` and validate individually.
- Each skill passes when copied alone into a temporary location; every file its
  `SKILL.md` links to is inside its directory.
- No relative link leaves a skill; no reference links to another reference or
  skill; every reference has a `**Version:**` line, `## Read this when`, and a
  `## Sources` section with a primary source and access date.
- Every row in the Progress table is `Complete`; none is `Pending`.
- `docs/index.md`, `README.md`, and `CLAUDE.md` reflect the completed layout and
  links resolve; no stale "skills empty" or "no tooling" status remains.
- Task commit bodies record the example verification commands, pinned versions,
  and results for code-bearing skills, plus T04/T05 coverage-checklist results
  and any verified research corrections.
- `git log --oneline` contains the existing pre-T02 history (baseline scaffold,
  research/docs index, original plan, repository guidance), the pre-T02
  plan/research revision commits, and the T02–T13 task commits; no history was
  rewritten.
- `git status --short` is empty. Ignored files under `.plans/` are not expected
  in that output; use `git status --ignored --short` only for a separate check.
- `origin` is configured as `git@github.com:shiv-source/frontend-skills.git` and
  `main` tracks `origin/main`. The initial baseline push already occurred; do
  not push additional task commits unless explicitly requested.

## Final deliverables

- `.plan/PLAN.md` with task breakdown, exact skill contract, and completed
  progress (tracked).
- `docs/index.md` and `CLAUDE.md` as current navigation/operational entry
  points.
- `docs/research/` with a source-backed index and focused topic files.
- `docs/skill-architecture.md` and `docs/authoring.md` as the normative skill
  contract and authoring rules.
- Eight skills under `skills/` with concise `SKILL.md` files and focused,
  one-concern references.
- `README.md` and `docs/integration-recipes.md`.
- Validation scripts, tests, strict `validate:all`, and CI workflow.
- A clean sequence of Conventional Commits, one per task.
