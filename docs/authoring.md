---
title: Authoring Guide
description:
  Editorial standards, source policy, version gates, TypeScript and security rules, example verification, and
  maintenance for authored skills.
status: normative
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - authoring
  - validation
  - sources
related:
  - docs/skill-architecture.md
  - docs/index.md
  - docs/research/version-matrix.md
---

# Authoring Guide

## Editorial standards

- Write concise, imperative guidance. Prefer "Use `useActionState` for..." over prose that explains around the action.
- Use consistent terminology: React "Server Components" and "Server Functions", Next.js "App Router", "Cache
  Components", "Client Components", "Proxy", Redux Toolkit, RTK Query, and Tailwind CSS.
- Keep snippets minimal and current. Show the preferred pattern first.
- Put anti-patterns in a clearly labeled section or inline "Avoid" note, never as the primary example. Deprecated or
  experimental APIs appear only in labeled migration or anti-pattern notes.
- State when-not-to-use boundaries explicitly; a skill is as useful for what it rules out as for what it recommends.
- Do not duplicate prose across skills or across references. Name the owning skill for optional handoffs; never link to
  it.
- Route each task to one or two references. Keep judgment and routing in `SKILL.md` and depth in references.
- Titles describe one concern. Use `##` and `###` headings that describe user tasks or concepts, not generic "Notes" or
  "Misc".
- Do not write filler, marketing claims, or unsupported performance promises.

## Formatting and diagrams

- Authored Markdown must be formatted with Prettier using `.prettierrc` (`printWidth` 120, prose wrapped) and must pass
  `markdownlint-cli2` with `.markdownlint-cli2.jsonc`.
- Run `pnpm run format` before validation and `pnpm run format:check` and `pnpm run lint:md` before every commit.
- Fenced code blocks always declare a language (`text`, `ts`, `tsx`, `js`, `css`, `html`, `json`, `mermaid`, and so on).
- Every `ts`/`tsx` fence starts with a file-path comment (`// components/button/Button.tsx`) or carries `fragment` in
  its info string (` ```ts fragment `). A fence that shows multiple files introduces each file with its own path
  comment. `anti-pattern` and `migration` fences are excluded from path-label and compile checks. Paths are relative
  POSIX paths and must follow the naming convention under "TypeScript and safety rules".
- Add `test` to the info string (` ```ts test `) when a fence is a runnable test example.
- Deprecated or removed API patterns in code fences (`next lint`, `middleware.ts`, `tseslint.config(`, legacy React DOM
  APIs and lifecycles, `.defaultProps`, Tailwind v3 `@tailwind base/components/utilities`, `getInitialProps`,
  `next-redux-wrapper`, and `force-revalidate`) must appear only in fences labeled `anti-pattern` or `migration`.
- Use Mermaid fenced code blocks for diagrams and flows. Do not use ASCII art (box-drawing characters or ASCII
  arrow/tree diagrams outside a `mermaid` fence). Example:

````markdown
```mermaid
flowchart LR
  request --> proxy --> route --> suspense --> content
```
````

- Headings must describe a user task or concept; generic headings such as `## Notes` or `## Misc` fail validation.
  `## Read this when` must not be empty.
- Documentation Markdown under `docs/` uses the frontmatter contract in [Documentation metadata](metadata.md).
- Do not edit `docs/research/`, `.claude/`, `.opencode/commands/`, or vendored skills under `.agents/skills/` listed in
  `skills-lock.json` for formatting reasons; repo-local skills under `.agents/skills/` and commands under
  `.agents/commands/` are maintained source and follow lint/format checks.

## Skill structure rules

- `SKILL.md` frontmatter is parsed as YAML (duplicate keys fail) and must be a mapping that follows the Agent Skills
  schema: required `name` (lowercase letters, digits, and single hyphens; equal to the directory name; at most 64
  characters) and `description` (starts with `Use when` and names concrete trigger keywords after it; at most 1,024
  characters); optional `license` (string), `compatibility` (string, at most 500 characters), `metadata`
  (string-to-string map), and `allowed-tools` (string or list of strings). Unknown keys fail.
- `**Version:**` appears before the first required section. `## Project check`, `## Route the task`,
  `## Scope and fallback`, and `## Validation` are required, non-empty, and must appear in that order.
- The `## Route the task` table maps each row's task text to one or two standalone entries: `references/*.md` links or
  root-level `<major>.<minor>-to-<major>.<minor>/index.md` set-index links. Every entry is routed exactly once; a route
  link to a set part is invalid. Relative Markdown links are allowed only in the route table and from a set index to its
  own parts; anchors (`#...`) and external URLs remain allowed elsewhere.
- A root-level reference set contains `index.md` and flat sibling Markdown parts. The index links only its own parts,
  each exactly once, using bare relative paths with no query or fragment. Flat references and set parts contain no
  relative links. Every set Markdown file must be the index or an indexed part; missing indexes, nested directories,
  unexpected files, and orphans fail.
- References, set indexes, and set parts start with a title, then a non-empty `## Read this when` as the first level-2
  section, include `**Version:**`, and end with `## Sources`. Existing flat references remain valid.
- A migration `tooling-and-types.md` part is a migration tooling concern (types, compiler, lint, test, and build
  constraints), not a standalone TypeScript API reference. A migration `new-features.md` part records new APIs only to
  recognize and defer adoption; it is not feature guidance.

## Version gates

[`frontend-skills-lock.json`](../frontend-skills-lock.json) is the single source of truth for tracked package versions.
Root `package.json` keeps repository tooling only, and example verification installs the generated
`tools/verify-examples/deps/` workspace. See the [version manifest guide](version-manifest.md) for the manifest shape,
field meanings, lockstep groups, update workflow, and release-watch issue behavior before changing a version.

Every skill states its verified baseline in `**Version:**` and checks the project before applying guidance.

| Skill             | Target baseline                          | Floor for current guidance                                    |
| ----------------- | ---------------------------------------- | ------------------------------------------------------------- |
| `react`           | React and React DOM 19.3.x               | 19.3+; route older projects to the React upgrade guide        |
| `react-migration` | React and React DOM 19.3.x               | Below 19.3, use React migration step guidance (prose below)   |
| `nextjs`          | Next.js 16.5.x App Router                | 16.5+; Pages Router patterns are migration-only               |
| `redux-toolkit`   | Redux Toolkit 2.17.x + React Redux 9.3.x | 2.17+ and 9.3+                                                |
| `rtk-query`       | RTK Query in Redux Toolkit 2.17.x        | 2.17+; call out 2.15+ per-store runtime                       |
| `tailwind-css`    | Tailwind CSS 4.3.x                       | 4.3+; v3 projects need migration guidance first               |
| `accessibility`   | WCAG 2.2 AA / WAI-ARIA 1.2               | Standards-based; versions independent of packages             |
| `web-performance` | Stable Core Web Vitals                   | Metric definitions independent of framework versions          |
| `debugging`       | Current stable framework/tool lines      | Use version-matched docs bundled with the installed framework |

`react-migration` owns the verified 18.3.x → 19.0.x, 19.0.x → 19.1.x, 19.1.x → 19.2.x, and 19.2.x → 19.3.x step windows.
Historical step lines are evidence in the research note and step files, not manifest entries; the parsed Target baseline
cell above contains only the current manifest line.

- Detect installed versions and configuration in `## Project check`; never assume the baseline. The validator requires
  each `SKILL.md` to contain a concrete version-gate/upgrade cue (for example below-gate guidance, migration notes, or a
  documented floor/stay-on path) in addition to the version line.
- Below the floor, give an upgrade path and do not present newer APIs as available. Do not write tutorials for older
  lines.
- Label experimental features and never make them required for normal apps.
- Prefer installed-version docs (for example Next.js bundled docs) when they differ from the verified research baseline.
- Re-check official sources before changing version-sensitive guidance; record the verified date in `**Version:**` or
  the Sources access date.

## Source policy

Every reference ends with a `## Sources` section containing at least one primary-source URL and an `Accessed YYYY-MM-DD`
date. List the primary sources used for that reference's claims.

Primary sources are:

- official product documentation and API references;
- official release notes and changelogs;
- W3C, WHATWG, and other standards specifications;
- official package registry metadata (npm metadata, official package pages);
- official organization release notes on GitHub.

Blogs and tutorials are supplemental only and do not satisfy the primary-source requirement. Primary-source URLs must
use `https`. Package evidence from `unpkg.com` is audit-only: cite allowlisted `npmjs.com` or official GitHub links in
skills.

### Primary-source allowlist

The validator accepts these hosts (with or without `www.` where applicable):

- `react.dev`
- `nextjs.org`
- `redux.js.org`
- `tailwindcss.com`
- `w3.org`
- `whatwg.org`
- `html.spec.whatwg.org` (WHATWG HTML Living Standard)
- `web.dev`
- `testing-library.com`
- `vitest.dev`
- `playwright.dev`
- `eslint.org`
- `developer.mozilla.org`
- `developer.chrome.com`
- `react-redux.js.org`
- `firefox-source-docs.mozilla.org`
- `source.firefox.dev`
- `typescriptlang.org`
- `npmjs.com`
- `agentskills.io`
- `github.com` — accepted only under the official repository allowlist (`react/react`, `vercel/next.js`,
  `reduxjs/redux-toolkit`, `reduxjs/redux-devtools`, `dequelabs/axe-core`, `tailwindlabs/tailwindcss`) and only for
  `releases`/`tags` paths (`/<owner>/<repo>/releases...` or `/<owner>/<repo>/tags...`) or `blob`/`tree` paths with a
  branch/file path (`/<owner>/<repo>/blob/<ref>/<path>` or `/<owner>/<repo>/tree/<ref>/<path>`). Other GitHub
  repositories are rejected.

Reject non-primary domains such as personal blogs, content farms, Q&A sites, and unofficial mirrors. When a skill needs
an official source outside this list, add the official documentation domain to this section and to the validator's
allowlist in the same task, with a primary-source justification.

Every Sources link must use `https`, and every non-primary link (for example a supplemental blog) must prefix its link
text with `Supplemental:` (`[Supplemental: Release walkthrough](https://example.com/post)`) while at least one
allowlisted primary source remains. `unpkg.com` is audit-only and is rejected in skill Sources; cite allowlisted
`npmjs.com` or official GitHub links instead. Access dates must be valid ISO `YYYY-MM-DD` values and must not be in the
future. The validator prints a freshness report (dated references, oldest/newest date, references stale after 180 days)
and lists files above the **8,800-character working target** as non-failing `Budget target warning` lines; the 9,500
hard cap still fails. Default validation is offline; `pnpm exec tsx tools/validate-skills/index.ts --check-links` is an
opt-in network mode (HTTP status plus `#fragment` check, tolerant of transient network/5xx/403/429 failures) reserved
for the scheduled freshness workflow until H22a source repairs land, and it is non-blocking there.

## TypeScript and safety rules

- All TypeScript examples compile under strict mode with no `any`. Use `unknown` for external input and validate or
  narrow before use.
- Do not use `@ts-ignore` or `@ts-expect-error` outside fences explicitly labeled as anti-pattern or migration examples.
  Do not use `as any`.
- Type props, refs, action state, event handlers, and public function signatures. Prefer `ComponentProps<'element'>` and
  `ComponentProps<typeof Component>` over handwritten DOM prop types.
- Embed type guidance beside the API or workflow it types. Do not create a standalone TypeScript-only reference unless
  the user explicitly requests one.
- Clean up Effects, listeners, observers, subscriptions, timers, and requests. Use `AbortController` for cancellation
  started from client code.
- Component and hook examples follow the architecture the skills teach: one exported component per file; when a fence
  illustrates multiple files, label each file path (prefer separate fences); keep page files thin; exported hooks
  declare explicit return types.
- Follow the naming convention in examples: lowercase/kebab-case component folders with PascalCase files matching the
  exported component (`components/button/Button.tsx`); pages `pages/<route>/<Page>.tsx` (`pages/home/Home.tsx`); hooks
  `useName.ts`; other modules camelCase `.ts`; Next.js framework files lowercase (`page.tsx`, `layout.tsx`, `route.ts`)
  and route-local UI under `_components/<Name>.tsx`. Typed Redux binding modules (`store/hooks.ts`) are the exception
  allowed to group framework wrappers. The validator checks path labels, directory naming, PascalCase component files
  and their exported names, `use<Name>` hook files, camelCase modules, and Next.js route segments for every path-labeled
  `ts`/`tsx` fence.
- Show cleanup in the same snippet whenever an example acquires a resource (listeners, timers, observers, fetches,
  sockets, workers, object URLs, subscriptions); clean up in `finally`/Effect teardown and test unmount cleanup. Do not
  demonstrate unbounded module-level caches; show bounded eviction or `WeakMap` when teaching caching. `as unknown as`
  guards for missing DOM-lib typings are allowed only with a narrow feature-detected comment and no `any`.
- Never put secrets, tokens, or unfiltered user data in client props, RSC props, serialized SSR state, Redux preloaded
  state, RTK Query cache, URLs, or logs.
- Sanitize untrusted HTML or render it as text; never pass unsanitized input to `dangerouslySetInnerHTML`. Escape
  serialized state in hand-built HTML SSR.
- Treat HTML, CSS, and ARIA examples as standards-checked code: verify them against the relevant specification and
  current browser behavior.
- Anti-pattern code blocks that intentionally demonstrate a forbidden API must be fenced with an info string containing
  `anti-pattern` or `migration` (for example ` ```ts anti-pattern`) so the validator can distinguish them from preferred
  examples.

## Example verification procedure

For every code-bearing skill task, before committing:

1. Create a temporary workspace **outside this repository** and install the exact versions from
   [version-matrix.md](research/version-matrix.md) needed for the skill: React 19.3.1, React DOM 19.3.1, `@types/react`
   19.3.4, `@types/react-dom` 19.3.0, `@types/node` 26.6.12, Next.js 16.5.3, `@reduxjs/toolkit` 2.17.0, `react-redux`
   9.3.3, `tailwindcss` 4.3.5, `@tailwindcss/postcss` 4.3.5, `@tailwindcss/turbopack` 4.3.5, and TypeScript 7.1.2.
2. Put representative runnable examples in the workspace, including the preferred patterns shown in the skill. Typecheck
   TypeScript with `strict` and `jsx: react-jsx` using `tsc --noEmit`. Snippets using framework-generated types (for
   example Next.js route props) are checked in a minimal scaffold or against the framework's current generated types.
   Node API examples use `@types/node`.
3. Compile representative Tailwind CSS/PostCSS input and confirm the expected utilities are emitted. Do not commit
   generated CSS. For the Next.js 16.5 Turbopack path, either compile in a minimal Next 16.5 scaffold with
   `@tailwindcss/turbopack` or explicitly record that the loader/package and configuration were docs-verified only.
4. Record the exact commands, versions, and outcomes in the task commit body. Delete the temporary workspace. Never
   commit `node_modules`, lockfiles, or fixture projects. If a check cannot run, state that plainly and do not claim it
   passed.

If a fixture workflow is introduced locally later, add `node_modules/` to `.gitignore` first.

### Example verification harness

`pnpm run verify:examples` runs the checked-in harness (`tools/verify-examples/`) against every runnable `ts`/`tsx`
fence in `skills/`. It extracts fences that are not labeled `anti-pattern`, `migration`, `fragment`, or `text`,
assembles path-labeled multi-file examples into temporary workspaces **outside the repository** (symlinking the pinned
`node_modules`), and runs strict `tsc --noEmit` (TypeScript 7.1.2) with `jsx: react-jsx`, `skipLibCheck`, and the Node,
DOM, and CSS-module type environment. For the `nextjs` skill it runs `next typegen` in the workspace first so generated
route types (`PageProps`, `LayoutProps`, `RouteContext`) are checked. Temporary workspaces are deleted after each run.

The harness also runs Tier 2/3 checks: `ts test` fences execute with Vitest in the assembled workspace after strict
typechecking; the Tailwind 4.3.5 CLI compiles a representative fixture and asserts emitted selectors (`brand-500/700`,
`aria-invalid:`, `outline-hidden`, `forced-colors:`, `indent-2`, `inset-s-4`, `@container-size`); and when the
repository has Next.js installed, a minimal Next.js App Router fixture runs `next build --webpack` as a build smoke
check. Regression fixtures and Tier 3 runtime checks (SSR render smoke, streaming/SSE cleanup, polling/retry timer
assertions, axe tag set, and one fixture per Phase-0 bug class) live in `tools/verify-examples/tests/tier3-ssr.test.ts`
and `tools/verify-examples/tests/tier3-runtime.test.ts`; any reintroduced bug must fail the harness/tests.

The harness reads the checked-in known-failure baseline `tools/verify-examples/verify-examples-baseline.json`:

- `unlabeledFences` records existing `ts`/`tsx` fences that lack a path comment or `fragment` marker.
- `deprecatedApiFences` records existing deprecated-API fences that still lack an `anti-pattern`/`migration` label.
- `exampleFailures` records existing path-labeled examples that do not yet compile under strict TypeScript.

Every baseline entry is reported visibly in the harness output; entries not in the baseline fail the run, and stale
baseline entries fail the run so the baseline only ratchets down. Every task that adds, renames, removes, or fixes a
path-labeled example, unlabeled fence, or deprecated-API fence updates its baseline entries in the same commit. Maintain
the file with `pnpm exec tsx tools/verify-examples/index.ts --update-baseline` (review the diff, then run
`pnpm run format`), or edit entries by hand. The final hardening gate (H23) requires the baseline to be empty and
removed, and `pnpm run verify:examples` is a separate script — it is not folded into `pnpm run validate:all`.

### Historical-version verification

The shared example environment is pinned to the current React line (React and React DOM 19.3.1, `@types/react` 19.3.4,
and `@types/react-dom` 19.3.0). It cannot prove behavior that existed only in React 19.1 or 19.2. Historical step
verification must use a temporary workspace outside the repository with the exact starting and target versions, record
the commands, versions, and observed results in `docs/research/react-migration.md` and the task commit body, and delete
the workspace afterward. That evidence does not enter `frontend-skills-lock.json`, the manifest schema, the generated
`tools/verify-examples/deps/` workspace, or release watch.

## Validation commands

On a fresh clone, run `pnpm install --frozen-lockfile` first; the pnpm workspace installs both repository tooling and
the generated example dependency workspace.

Run these before every task commit:

- `pnpm exec tsx tools/validate-skills/index.ts skills/<name>` — skill contract.
- `pnpm test` — TypeScript validator and harness tests executed with `tsx`.
- `pnpm run typecheck` — strict `tsc --noEmit` over `tools/`.
- `pnpm run validate` — typecheck, docs links and metadata, manifest checks, all existing skills, Markdown lint, and
  formatting.
- `pnpm run validate:all` — strict nine-skill check with isolation and docs validation (links and metadata) (used from
  T12 onward and in CI).
- `pnpm run validate:manifest` — JSON manifest/drift validation plus npm freshness per package/release line; use
  `--text`, `--fail-on-outdated`, or `--create-issues` (with `GITHUB_TOKEN` and `GITHUB_REPOSITORY`).
- `pnpm run sync:example-deps` — regenerate `tools/verify-examples/deps/` from the manifest.
- `pnpm run check:releases` — alias for `validate:manifest --text`.
- `pnpm run verify:examples` — strict example verification harness with Tier 2/3 checks (baseline-aware; empty baseline
  at H23).
- `pnpm exec tsx tools/validate-skills/index.ts --check-links` — opt-in network source-status/fragment check for the
  scheduled freshness workflow (non-blocking on transient failures; not part of PR validation).
- Task-specific source checks and the example verification procedure.

## Maintenance

1. Re-check official release notes and docs before publishing or refreshing a skill.
2. Update each affected `**Version:**` line and `Accessed YYYY-MM-DD` date.
3. Replace stale guidance instead of appending a second version beside it.
4. Correct the matching file in `docs/research/` (and [version-matrix.md](research/version-matrix.md) for version
   changes) in the same commit when official sources contradict the recorded research; record the source, old claim, and
   correction in the commit body.
5. Keep the version matrix, `docs/index.md`, `AGENTS.md`, and skill routing current when files or versions change.
6. Run the full validation suite and review `git diff --cached` before commit.
