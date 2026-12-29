# Authoring Guide

**Verified:** 2026-12-30 **Status:** Normative. This document owns editorial standards, source policy, version gates,
TypeScript and security rules, the example verification procedure, and maintenance for authored skills.

**Related:** [Skill architecture](skill-architecture.md), [documentation index](index.md),
[version matrix](research/version-matrix.md), [implementation plan](../.plan/PLAN.md).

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
- Run `npm run format` before validation and `npm run format:check` and `npm run lint:md` before every commit.
- Fenced code blocks always declare a language (`text`, `ts`, `tsx`, `js`, `css`, `html`, `json`, `mermaid`, and so on).
- Use Mermaid fenced code blocks for diagrams and flows. Do not use ASCII art. Example:

````markdown
```mermaid
flowchart LR
  request --> proxy --> route --> suspense --> content
```
````

- Do not edit `docs/research/`, `.plan/PLAN.md`, `.agents/`, or `.claude/` for formatting reasons; those paths are
  excluded from lint and format checks.

## Version gates

Every skill states its verified baseline in `**Version:**` and checks the project before applying guidance.

| Skill             | Target baseline                          | Floor for current guidance                                    |
| ----------------- | ---------------------------------------- | ------------------------------------------------------------- |
| `react`           | React and React DOM 19.3.x               | 19.3+; route older projects to the React upgrade guide        |
| `nextjs`          | Next.js 16.5.x App Router                | 16.5+; Pages Router patterns are migration-only               |
| `redux-toolkit`   | Redux Toolkit 2.17.x + React Redux 9.3.x | 2.17+ and 9.3+                                                |
| `rtk-query`       | RTK Query in Redux Toolkit 2.17.x        | 2.17+; call out 2.15+ per-store runtime                       |
| `tailwind-css`    | Tailwind CSS 4.3.x                       | 4.3+; v3 projects need migration guidance first               |
| `accessibility`   | WCAG 2.2 AA / WAI-ARIA 1.2               | Standards-based; versions independent of packages             |
| `web-performance` | Stable Core Web Vitals                   | Metric definitions independent of framework versions          |
| `debugging`       | Current stable framework/tool lines      | Use version-matched docs bundled with the installed framework |

- Detect installed versions and configuration in `## Project check`; never assume the baseline.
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

Blogs and tutorials are supplemental only and do not satisfy the primary-source requirement.

### Primary-source allowlist

The validator accepts these hosts (with or without `www.` where applicable):

- `react.dev`
- `nextjs.org`
- `redux.js.org`
- `tailwindcss.com`
- `w3.org`
- `web.dev`
- `testing-library.com`
- `vitest.dev`
- `playwright.dev`
- `eslint.org`
- `developer.mozilla.org`
- `developer.chrome.com`
- `react-redux.js.org`
- `firefox-source-docs.mozilla.org`
- `typescriptlang.org`
- `npmjs.com`
- `agentskills.io`
- `github.com` — accepted only for official release/tag paths (`/<owner>/<repo>/releases...` or
  `/<owner>/<repo>/tags...`).

Reject non-primary domains such as personal blogs, content farms, Q&A sites, and unofficial mirrors. When a skill needs
an official source outside this list, add the official documentation domain to this section and to the validator's
allowlist in the same task, with a primary-source justification.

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
  allowed to group framework wrappers.
- Show cleanup in the same snippet whenever an example acquires a resource (listeners, timers, observers, fetches,
  sockets, workers, object URLs, subscriptions). Do not demonstrate unbounded module-level caches; show bounded eviction
  or `WeakMap` when teaching caching.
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

## Validation commands

Run these before every task commit:

- `npx tsx scripts/validate-skills.ts skills/<name>` — skill contract.
- `npm test` — TypeScript validator tests executed with `tsx`.
- `npm run typecheck` — strict `tsc --noEmit` over the validator scripts and tests.
- `npm run validate` — typecheck, docs links, all existing skills, Markdown lint, and formatting.
- `npm run validate:all` — strict eight-skill check with isolation and docs validation (used from T12 onward and in CI).
- Task-specific source checks and the example verification procedure.

## Maintenance

1. Re-check official release notes and docs before publishing or refreshing a skill.
2. Update each affected `**Version:**` line and `Accessed YYYY-MM-DD` date.
3. Replace stale guidance instead of appending a second version beside it.
4. Correct the matching file in `docs/research/` (and [version-matrix.md](research/version-matrix.md) for version
   changes) in the same commit when official sources contradict the recorded research; record the source, old claim, and
   correction in the commit body.
5. Keep the version matrix, `docs/index.md`, `CLAUDE.md`, and skill routing current when files or versions change.
6. Run the full validation suite and review `git diff --cached` before commit.
