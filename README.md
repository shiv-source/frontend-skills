# Frontend Skills

Nine standalone, version-gated Agent Skills for frontend engineering: React, React migration, Next.js, accessibility,
web performance, Redux Toolkit, RTK Query, Tailwind CSS, and debugging. Each skill is self-contained, uses progressive
disclosure (a concise `SKILL.md` plus focused references or reference sets loaded on demand), and cites primary sources
with a verified baseline date.

**Verified baseline (2026-12-30):** React/React DOM 19.3.1, React Compiler 1.0.0, Next.js 16.5.3, Redux Toolkit 2.17.0,
React Redux 9.3.3, Tailwind CSS 4.3.5, TypeScript 7.1.2, WCAG 2.2 AA, WAI-ARIA 1.2, stable Core Web Vitals. See
[docs/research/version-matrix.md](docs/research/version-matrix.md).

## Skill catalog

| Skill                                                | Baseline                                                                         | Primary use cases                                                                                                                                                                                                                                          | Files                                    |
| ---------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| [`react`](skills/react/SKILL.md)                     | React 19.3.1, React DOM 19.3.1, React Compiler 1.0.0                             | Component architecture/file layout, custom/async/external-store hooks, memory safety, components/state, hooks/Effects, Actions/forms, transitions/Suspense, compiler/lint, error boundaries, RSC/Server Function semantics, DOM/SSR, security/CSP, testing | `SKILL.md` + 18 references               |
| [`react-migration`](skills/react-migration/SKILL.md) | React 18.3.x → 19.0.x, 19.0.x → 19.1.x, 19.1.x → 19.2.x, 19.2.x → 19.3.x; 19.3.1 | One-step upgrade procedure, verified patch windows, effective runtime/framework checks, tooling and deprecation triage, deferred-feature recognition, security review, rollback, coverage closeout                                                         | `SKILL.md` + 4 reference sets (32 files) |
| [`nextjs`](skills/nextjs/SKILL.md)                   | Next.js 16.5.3 App Router, React 19.3.1                                          | Routing/boundaries, data fetching/streaming Suspense patterns, Cache Components, navigation/prefetching, Server Actions/forms, Route Handlers/Proxy, errors, auth/security, metadata, styling, assets, production, tooling                                 | `SKILL.md` + 18 references               |
| [`accessibility`](skills/accessibility/SKILL.md)     | WCAG 2.2 AA, WAI-ARIA 1.2, axe-core 4.14.1                                       | Semantics/navigation, forms/errors, keyboard/focus, pointer/touch, ARIA/APG widgets, media/captions, contrast/motion, testing/conformance                                                                                                                  | `SKILL.md` + 8 references                |
| [`web-performance`](skills/web-performance/SKILL.md) | Stable Core Web Vitals (LCP/INP/CLS)                                             | Field/CrUX data, lab measurement, budgets, LCP/INP/CLS, RUM/web-vitals, soft navigations, speculation rules, resource delivery, third-party impact, verification                                                                                           | `SKILL.md` + 9 references                |
| [`redux-toolkit`](skills/redux-toolkit/SKILL.md)     | Redux Toolkit 2.17.0, React Redux 9.3.3                                          | Store/slices, selectors/entities, thunks/listeners, React bindings, per-request SSR, Next.js client-store boundary, migration, persistence, middleware/DevTools, large-store architecture, testing                                                         | `SKILL.md` + 10 references               |
| [`rtk-query`](skills/rtk-query/SKILL.md)             | RTK Query in Redux Toolkit 2.17.0                                                | Endpoints/base queries, retry/auth refresh, cache lifecycle, mutations/optimistic updates/streaming, infinite queries, Standard Schema, code splitting, React/Next.js integration, SSR limits, testing                                                     | `SKILL.md` + 9 references                |
| [`tailwind-css`](skills/tailwind-css/SKILL.md)       | Tailwind CSS 4.3.5 and matching `@tailwindcss/*` packages                        | Setup/build integrations, source scanning, theme tokens, v3 migration, responsive/containers, variants/states, cascade/layers, forms/controls, composition, accessible styling syntax, build output                                                        | `SKILL.md` + 10 references               |
| [`debugging`](skills/debugging/SKILL.md)             | React 19.3.1, Next.js 16.5.3, Redux Toolkit 2.17.0, current DevTools             | Investigation workflow, browser/network tools, React/Next.js diagnostics, Redux/RTK Query state, memory leaks, production reporting                                                                                                                        | `SKILL.md` + 7 references                |

## How skills work

Each skill follows the portable Agent Skills layout:

- `skills/<name>/SKILL.md` is the compact judgment layer: frontmatter (`name`, `description`), verified `**Version:**`,
  project check, task route table, scope/fallback, and validation guidance.
- `skills/<name>/references/*.md` and root-level `<major>.<minor>-to-<major>.<minor>/` sets hold focused, one-concern
  depth loaded only when routed. `SKILL.md` routes entries; a set `index.md` routes only its own parts, and flat
  references or parts never chain to other files or skills.
- No skill requires a sibling. Optional handoffs name a companion skill and include a self-contained fallback.
- Ownership is explicit (React owns React; Next.js owns framework behavior; Redux Toolkit owns client state; RTK Query
  owns server-state cache; cross-cutting skills own criteria/method). See
  [docs/skill-architecture.md](docs/skill-architecture.md).

## Installation and consumption

Authoring source lives in `skills/`. Repo-local skills (`code-review`, `git-workflow`, `frontend-skills-maintainer`) and
the vendored skills listed in `skills-lock.json` live in `.agents/skills/`; installed copies are not the authoring
source.

Install with the Agent Skills CLI (Node.js ≥ 22.20):

```bash
# Interactive install into the current project (pick the skills you want)
npx skills add shiv-source/frontend-skills

# Install specific skills for a specific agent
npx skills add shiv-source/frontend-skills --skill react -a claude-code
npx skills add shiv-source/frontend-skills --skill nextjs --skill accessibility -a claude-code

# User-wide/global install
npx skills add shiv-source/frontend-skills -g

# List installed skills
npx skills list
```

Repository URL: <https://github.com/shiv-source/frontend-skills>. You can also copy a single `skills/<name>/` directory
into your agent's skills location; because every skill is self-contained, it works without the others.

## Usage prompts

Copy a prompt and let the agent load the routed skill/references:

- **React only:** "Use the react skill to refactor this component's form handling with React 19 `useActionState`, add
  `useOptimistic` pending UI, strict TypeScript types, and tests with Testing Library."
- **React migration:** "Use react-migration to upgrade this React 19.1 app to 19.2 in one verified, revertible step;
  keep 19.2 feature adoption separate and do not start 19.3 until this gate passes."
- **Next.js only:** "Use the nextjs skill to build this App Router page with Cache Components (`cacheComponents: true`,
  `partialPrefetching: true`), Suspense streaming for request data, typed route props, and metadata."
- **Redux + RTK Query:** "Use redux-toolkit and rtk-query to wire a per-request store for this Next.js App Router app,
  pass serializable seed data from a Server Component to the client store provider (which seeds the RTK Query cache
  during client store creation), and invalidate Next.js cache tags plus client cache after a Server Action mutation."
- **Tailwind:** "Use tailwind-css to migrate this v3 config to CSS-first `@theme` tokens and fix dynamically constructed
  class names; follow the project's actual bundler integration."
- **Accessibility:** "Use accessibility to audit this dialog and form against WCAG 2.2 AA: focus management, accessible
  names/errors, keyboard path, live regions, and manual + automated test evidence."
- **Performance:** "Use web-performance to diagnose this route's LCP and INP using field data, reproduce the bottleneck,
  change one cause, and prove improvement with before/after measurements."
- **Debugging:** "Use debugging to reproduce this hydration mismatch with evidence, isolate whether it is server render
  or client render, fix the owning layer, and add a regression test."

## Integration recipes

See [docs/integration-recipes.md](docs/integration-recipes.md) for standalone React SPA/SSR, React + Redux/RTK Query,
standalone Next.js, Next.js + Redux + RTK Query, and cross-cutting Tailwind/accessibility/performance/debugging
workflows.

## Repository layout

```text
frontend-skills-lock.json          # tracked skill package versions (single source of truth)
skills-lock.json                   # lockfile for vendored skills
schemas/frontend-skills-lock.schema.json # manifest JSON Schema
skills/<name>/SKILL.md             # nine authored skills
skills/<name>/references/*.md      # focused, on-demand flat references
skills/<name>/<major>.<minor>-to-<major>.<minor>/ # root-level reference set (index + parts)
docs/index.md                      # documentation map
docs/skill-architecture.md         # normative ownership and skill contract
docs/authoring.md                  # normative editorial/source/verification rules
docs/metadata.md                   # documentation frontmatter contract
docs/scripts.md                    # validator and example harness tooling architecture
docs/integration-recipes.md        # cross-skill recipes
docs/design/                       # design records for authored and repository-local skills
docs/research/                     # dated, source-backed research
.github/                           # CI validation workflow and PR template
.husky/                            # pre-commit branch protection and validation hook
scripts/protect-main-branch.sh     # pre-commit guard that blocks direct commits on main
AGENTS.md                          # repository policy and agent pointer
.agents/skills/                    # local and vendored skills; vendored skills in skills-lock.json are read-only
.agents/commands/                  # canonical repo-local command templates
.claude/skills/                    # discovery symlinks for local/vendored skills
.claude/commands/                  # discovery symlinks for canonical commands
.opencode/commands/                # discovery symlinks for canonical commands
tools/                             # validators, harness, shared modules, co-located tests
```

## Validation

On a fresh clone, run `pnpm install --frozen-lockfile` before the commands below; the pnpm workspace installs both
repository tooling and the generated example dependency workspace, and its `prepare` script enables the Husky pre-commit
hook.

- `pnpm test` — validator tests (`tsx --test tools/*.test.ts tools/*/tests/*.test.ts`).
- `pnpm run typecheck` — `tsc --noEmit` over tools/.
- `pnpm run validate` — typecheck, docs links and metadata, manifest checks, existing skills, Markdown lint, Prettier
  format check.
- `pnpm run validate:all` — strict nine-skill manifest, copy-isolation smoke check, docs links and metadata, lint,
  format.
- `pnpm run validate:manifest` — JSON manifest/drift validation plus npm freshness per package/release line; use
  `--text`, `--fail-on-outdated`, or `--create-issues` (with `GITHUB_TOKEN` and `GITHUB_REPOSITORY`).
- `pnpm run sync:example-deps` — regenerate `tools/verify-examples/deps/` from the manifest after a version change.
- `pnpm run check:releases` — alias for `validate:manifest --text`.
- `pnpm run verify:examples` — strict TypeScript examples, Vitest `ts test` fences, Tailwind compile and minimal Next.js
  build fixtures against the generated workspace installed by `pnpm install --frozen-lockfile`.
- `pnpm exec tsx tools/validate-skills/index.ts --check-links` — scheduled/non-blocking network source status/fragment
  check.
- `pnpm run lint:md` / `pnpm run format:check` — markdownlint-cli2 and Prettier (`printWidth` 120).
- `pnpm exec tsx tools/validate-skills/index.ts skills/<name>` — validate one skill.

Formatting: authored Markdown uses Prettier (`printWidth` 120) and `markdownlint-cli2` via `.markdownlint-cli2.jsonc` /
`.prettierrc`. Diagrams use Mermaid fenced blocks, not ASCII art. `docs/research/`, `.claude/`, `.opencode/commands/`,
and vendored skills under `.agents/skills/` listed in `skills-lock.json` are excluded from lint/format; repo-local
skills under `.agents/skills/` and commands under `.agents/commands/` are maintained source.

## Maintenance and refresh

1. Re-check official release notes/docs before refreshing a skill; the verified baseline date is 2026-12-30.
2. Update affected `**Version:**` lines and `Accessed YYYY-MM-DD` source dates; replace stale guidance rather than
   appending a second version.
3. Keep [docs/research/version-matrix.md](docs/research/version-matrix.md) and
   [docs/research/index.md](docs/research/index.md) current; correct research notes when official sources contradict
   them.
4. Keep skill routing/ownership aligned with [docs/skill-architecture.md](docs/skill-architecture.md) and run
   `pnpm run validate:all` plus the example verification procedure in [docs/authoring.md](docs/authoring.md).
5. Refresh this README and [docs/index.md](docs/index.md) when skills, baselines, or commands change; do not modify or
   review vendored `.agents/skills/` content or `skills-lock.json` (the lockfile for vendored skills).
6. Track skill package versions in [`frontend-skills-lock.json`](frontend-skills-lock.json), not root `package.json`;
   see the [version manifest guide](docs/version-manifest.md) for fields, lockstep groups, update workflow, and
   release-watch behavior.

## Documentation

- [Documentation index](docs/index.md)
- [Version manifest](docs/version-manifest.md)
- [Research index](docs/research/index.md)
- [Version matrix](docs/research/version-matrix.md)
- [Skill architecture](docs/skill-architecture.md)
- [Authoring guide](docs/authoring.md)
- [Validation scripts](docs/scripts.md)
- [Tool guides](docs/tools/index.md)
- [Integration recipes](docs/integration-recipes.md)
- [Design records](docs/design/index.md)
