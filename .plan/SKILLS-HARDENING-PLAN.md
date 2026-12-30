# Skills Hardening Plan — PR #1 Findings

**Status:** In progress — H00–H09 Complete; H10–H23 Pending
**Plan date:** 2026-12-30
**Revision:** 2026-12-30 — reconciled with independent plan-vs-report review (see §11)
**Source report:** [SKILLS-HARDENING-REPORT.md](SKILLS-HARDENING-REPORT.md)
**Prime PR:** [#1 — docs: add eight frontend engineering Agent Skills, validation tooling, and CI](https://github.com/shiv-source/frontend-skills/pull/1)
**Stack branch:** `feat/frontend-skills-hardening` (stacked on `feat/frontend-skills-implementation` at `2eecac8`)
**Baseline to preserve:** React 19.3.1, React DOM 19.3.1, React Compiler 1.0.0, Next.js 16.5.3 App Router, Redux Toolkit 2.17.0, React Redux 9.3.3, Tailwind CSS 4.3.5, TypeScript 7.1.2 strict, WCAG 2.2 AA, WAI-ARIA 1.2, stable Core Web Vitals.

## 1. Objective

Remediate the findings in `SKILLS-HARDENING-REPORT.md` (183 findings: 6 critical, 41 high, 99 medium, 37 low) and close the cross-cutting enforcement gaps so the eight skills are accurate, runnable, type-safe, memory-safe, well-routed, and backed by authoritative sources.

**Definition of done**

1. Every Critical and High finding is fixed and verified; every Medium/Low finding is either fixed or recorded as deferred with a rationale and explicit status in the H23 closure matrix. No finding is silently dropped.
2. Every runnable example either compiles under strict TypeScript with the pinned baseline or is explicitly marked as a fragment/non-compiling snippet; the example-verification harness (`npm run verify:examples`) runs in CI with an empty known-failure baseline.
3. New validator rules and tests enforce: path-label/naming conventions, route-table structure, `https` + official GitHub source allowlist, real YAML frontmatter parsing, source-date/anchor checks, deprecated-API placement, `## Read this when` non-empty, and Mermaid-only diagrams.
4. Every reference stays under the 9,500-character/500-line hard cap with a working target of **≤ 8,800 characters**; overloaded references are split, not expanded to the cap; CI reports files above the target.
5. New references are routed from `SKILL.md`, have `## Read this when`, `**Version:**`, `## Sources` with primary URLs and `Accessed YYYY-MM-DD`, and pass `npm run validate:all`.
6. CI is hardened (SHA-pinned actions, `persist-credentials: false`, concurrency, timeout, Node `.nvmrc` primary job + Node 22.20.0 engines-floor job, example verification, required workflow static analysis, scheduled link/freshness check, dependency update automation).
7. `docs/research/` contradictions, README counts, ownership-matrix companion rows/boundaries, `docs/authoring.md`, `.plan/PLAN.md` governance rows, and PR #1 metadata are reconciled; README counts are updated in the same commit as each reference-count change.
8. `npm test`, `npm run typecheck`, `npm run validate:all`, `npm run verify:examples` (strict/empty baseline), and all isolated skill checks pass; `.agents/skills/`, `.claude/skills`, and `skills-lock.json` remain untouched; no secrets or unrelated files are committed.
9. The H23 closure matrix lists every report finding ID with status, task/commit reference, and verification evidence.

## 2. Execution rules

- **Branch/stack:** work on `feat/frontend-skills-hardening` (based on `feat/frontend-skills-implementation`). Do not push, amend, rebase, or force-push unless the user explicitly asks. If a task becomes large, create a child stack branch from the last completed task commit and record it here.
- **Governance (H00 first):** before any content work, run H00 so repository policy recognizes this plan. Every task commit must update its task row/status in `.plan/PLAN.md` **and** this plan's §3 table (H00 defines the exact rows and rules). A commit cannot contain its own hash; note prior commit hashes only and leave the current task's hash for the next commit or the final summary.
- **One task per commit:** use the suggested Conventional Commit message, add a short body with the report IDs addressed, and append a validation block (commands, pinned versions checked, outcomes). Stage declared files explicitly; never `git add -A`.
- **Dependencies and lockfile:** any task that adds/updates a dependency (including the YAML parser in H01) must include the root `package-lock.json` in its declared `Files` list, regenerate it, and verify `npm ci` succeeds. The "never commit lockfiles" rule in `docs/authoring.md` applies only to temporary verification workspaces.
- **Sequencing matters:** H00 → H01 (build the verification harness so fixes are checked mechanically) → H02 (highest-risk security correction) → Phase 0 blockers; run per-skill splits **before** editing near-cap files.
- **Harness baseline:** H01 introduces path-label/snippet rules and a checked-in known-failure baseline (`scripts/verify-examples-baseline.json`) for existing unlabeled/non-compiling fences. Every task that adds, renames, removes, or fixes path-labeled examples must migrate/remove its entries. H23 requires the baseline to be empty and removed. Never weaken a rule to make a task pass.
- **Budget discipline:** never raise the 9,500 cap. Any task editing a file above 8,800 chars, or above 8,500 chars while adding more than ~300 chars, must trim/split it in the same task before or while adding content; explicit trim/split prerequisites and conditional new files are listed in each task's Files/Work items. New/split references target ≤ 8,800 chars; all files remain ≤ 9,500 chars/500 lines. H13 adds an 8,800-target report; H14 surfaces it in CI.
- **README counts:** every task that adds, removes, or splits a reference updates `README.md`'s catalog counts/use cases in the **same commit** (its `Files` list includes `README.md`); H22b performs the final catalog/count verification.
- **Source policy:** primary sources only for skill claims (official docs, release notes, W3C/WHATWG, npm); use `https`; verify links and anchors; record `Accessed YYYY-MM-DD`. Add source URLs in the same commit as the new claim; fix broken links via H22a's final sweep. Update matching `docs/research/` files in the same commit when official sources contradict them (H03/H08/H12/H15/H16/H18/H19 include their research files).
- **Type/memory safety bar:** strict TypeScript, no `any`, external input `unknown` + validation, explicit return types for hooks/helpers, cleanup for every acquired resource, AbortController for client-started cancellation, no secrets/PII in props/state/cache/logs.
- **Naming conventions:** `components/<kebab>/<Pascal>.tsx`, `pages/<route>/<Page>.tsx`, `hooks/useName.ts`, `features/<feature>/...`, camelCase `.ts` modules, Next.js framework files lowercase, route-local `_components/<Name>.tsx`; `store/hooks.ts` is the documented typed-binding exception.
- **No cross-skill links** inside skills; optional handoffs name the companion skill and include a self-contained fallback floor.
- **Do not edit** vendored `.agents/skills/`, `.claude/skills`, `skills-lock.json`, or `docs/research/` for formatting-only reasons. `.plan/` is excluded from lint/format.

## 3. Task status overview

| Task | Phase | Scope | Report references | Status |
| --- | --- | --- | --- | --- |
| H00 | 0 | Plan registration and progress governance | Report §2.7; AGENTS.md/CLAUDE.md/PLAN.md policy | Complete |
| H01 | 0 | Example verification harness + static validator rules | §2.1 Tier 1 (V1 harness), V2–V5, V7–V8 (+WHATWG allowlist) | Complete |
| H02 | 0 | Cross-skill DevTools sanitizer correction + redaction | RTK Query F1; DBG-01, DBG-12 | Complete |
| H03 | 0 | React correctness blockers + `dom-and-ssr` split | React F1–F10, F13, F16 | Complete |
| H04 | 0 | Next.js example correctness + cache split | Next.js F1–F7, F12–F15 | Complete |
| H05 | 0 | Security hardening (Next.js, React, Debugging) | Next F8–F11, F16–F17; React F20; DBG-02 | Complete |
| H06 | 0 | Accessibility normative/APG corrections | A11Y-04–18, 20–22; missing topics 4, 6 (extensions) | Complete |
| H07 | 0 | Accessibility coverage + new references | A11Y-01–03, 19, 23; missing topics 1–3, 5, 7 | Complete |
| H08 | 0 | Web performance correctness + measurement references | WP-01–15, 18–19; missing topics 1–4 | Complete |
| H09 | 0 | Redux Toolkit correctness + SSR isolation | Redux F-01–F-07, F-09, F-11 | Complete |
| H10 | 0 | RTK Query correctness + runtime examples | RTK Query F2–F7, F12–F16 | Complete |
| H11 | 0 | Tailwind correctness + v3 migration reference | Tailwind F1–F4, F8–F11 | Complete |
| H12 | 0 | Debugging correctness + Next.js server debugging | DBG-03, 05–11, 13–14, 18, 20–22; state-debugging fragments; hydration consolidation | Complete |
| H13 | 1 | Validator completion + harness Tier 2/3 + budget report | §2.1 Tier 2/3; §2.3 V6, V9–V12; §2.2 | Complete |
| H14 | 1 | CI hardening | C1–C10 | Complete |
| H15 | 1 | React coverage + new references | React F11–F12, F14–F15, F17–F19, F21–F25; missing topics 2–11 | Complete |
| H16 | 1 | Next.js coverage + new references | Next F18–F26; missing topics 3–10 | Complete |
| H17 | 1 | Web performance coverage/expansions | WP-16–17, WP-20, WP-22; missing topics 5–10 | Complete |
| H18 | 1 | Redux Toolkit coverage + new references | Redux F-08, F-10, F-12–F-15, F-17–F20; missing topics 1–8 | Complete |
| H19 | 1 | RTK Query coverage + new references | RTK Query F8–F11, F17–F19; missing topics 1–7 | Complete |
| H20 | 1 | Tailwind coverage + new references | Tailwind F5–F7, F12–F18, F21–F24; missing topics 2–7 | Complete |
| H21 | 1 | Debugging coverage + new references | DBG-04, 15–17, 19, 23–24; missing topics 1–7 | Complete |
| H22a | 1 | Sources and research corrections | §2.5; all per-skill Source audits; research contradictions | Complete |
| H22b | 1 | Docs, contract, ownership, README reconciliation | §2.6–2.7; docs/authoring/architecture/README/index | Complete |
| H23 | 2 | Final verification and release gate | All tasks and all 183 finding IDs | Complete |

## 4. Phase 0 — Foundation and blockers (H00–H12)

### H00 — Plan registration and progress governance

**Goal:** Make this hardening plan the recognized operational plan under repository policy so task commits do not violate `AGENTS.md` / `.plan/PLAN.md` progress rules.
**Report references:** §2.7 (plan governance/PLAN.md recommendation); `AGENTS.md` rule 1 and Git workflow; `CLAUDE.md`; `.plan/PLAN.md` execution rules 4/7.
**Files:** `.plan/PLAN.md`, `AGENTS.md`, `CLAUDE.md`, `.plan/SKILLS-HARDENING-PLAN.md`.

**Work items**

- Add a short "Hardening follow-up" section/table to `.plan/PLAN.md` listing tasks H00–H23 (including H22a/H22b) as Pending, with scope summary and a link to `.plan/SKILLS-HARDENING-PLAN.md`; keep T00–T13 history intact. This H00 registration commit is the authorized one-time `.plan/PLAN.md` section addition; also update `.plan/PLAN.md` execution rule 4 wording to explicitly allow this registered hardening section/status rows. The `.plan/PLAN.md` rows are the recognized progress rows.
- Update `AGENTS.md` and `CLAUDE.md` to say: `.plan/PLAN.md` remains the operational entry point; hardening tasks and their status/steps live in `.plan/SKILLS-HARDENING-PLAN.md` and are registered in `.plan/PLAN.md`; each hardening commit updates its task status in both places (or the canonical `.plan/PLAN.md` row plus this plan's mirror).
- Add an execution rule to this plan: each task commit updates its status row; no commit contains its own hash; record prior commit hashes only.

**Acceptance / validation**

- `npm run validate:docs` and `npm run validate:all` pass; links in updated docs resolve.
- `.plan/PLAN.md` contains H00–H23 rows; `AGENTS.md`/`CLAUDE.md` point to the hardening plan without weakening existing rules.
- Suggested commit: `docs(plan): register hardening plan in repository progress tracking`

### H01 — Example verification harness + static validator rules

**Goal:** Make example failures and convention drift mechanically catchable before fixing content.
**Report references:** §2.1 (Tier 1, V1 harness), §2.3 V2–V5/V7–V8, source allowlist note (WHATWG HTML and package-evidence policy).
**Files:** `scripts/verify-examples.ts` (new), `scripts/verify-examples-baseline.json` (new), `scripts/validate-skills.ts`, `tests/validate-skills.test.ts`, `tests/verify-examples.test.ts` (new), `package.json`, `package-lock.json`, `docs/authoring.md`.

**Work items**

- Add `npm run verify:examples` (separate script, not folded into `validate:all`): extract `ts`/`tsx` fences (skipping `anti-pattern`/`migration`/`fragment`/`text`), assemble path-labeled multi-file examples in a temp dir, and run strict `tsc --noEmit` with the pinned versions. Keep all temp files outside the repo and clean up.
- Add the checked-in known-failure baseline `scripts/verify-examples-baseline.json` for currently unlabeled/non-compiling fences/failures so the harness reports existing debt visibly (not hidden) and can ratchet down; H23 requires it empty/removed.
- Add validator rules:
  - Path-label/naming rule (report §2.1 Tier 1 + V7 extension): every TS/TSX fence has a path comment (`// ...tsx`) or explicit `fragment` marker; path-labeled files obey naming conventions; baseline file records existing exceptions.
  - V2: primary source URLs must use `https`; restrict GitHub URLs to `releases`/`tags` and `blob`/`tree` paths under an explicit official-repo allowlist (e.g., `reduxjs/redux-toolkit`, `reduxjs/redux-devtools`, `dequelabs/axe-core`, `tailwindlabs/tailwindcss`; document allowed path shapes in `docs/authoring.md`); add WHATWG HTML domains (`whatwg.org` / `html.spec.whatwg.org`) to `docs/authoring.md` and validator allowlist with tests (per accessibility Source audit); decide package-evidence policy: keep `unpkg.com` audit-only and cite allowlisted npmjs/official GitHub sources in skills.
  - V3: required sections must be non-empty, ordered, and `**Version:**` appears before the first required section.
  - V4: `## Route the task` table rows must contain task text and one or two reference links; every reference is routed exactly once; relative links are allowed only in the route table (anchors `#...` and external URLs remain allowed elsewhere).
  - V5: replace the hand-rolled frontmatter parser with a real YAML parser (`yaml` devDependency; update `package.json` and `package-lock.json`), duplicate-key errors, proper block scalars/lists/maps; validate against the Agent Skills schema.
  - V8: deprecated-API mentions inside code fences must carry `anti-pattern`/`migration` info strings; reject ASCII-art/diagram patterns outside Mermaid fences; flag generic headings (`Notes`, `Misc`); enforce non-empty `## Read this when`.
- Add unit tests for every new rule (pass and fail fixtures) and document the harness/rule additions in `docs/authoring.md`.
- Verify `npm ci` succeeds after adding the YAML dependency and lockfile.

**Acceptance / validation**

- `npm test` passes with new tests; `npm run verify:examples` runs and reports the checked-in baseline.
- `npx tsx scripts/validate-skills.ts --require-all --isolation` passes on current skills with the baseline file.
- `npm ci` succeeds with the updated `package-lock.json`.
- Suggested commit: `test(tooling): verify runnable examples and enforce skill conventions`

### H02 — Cross-skill DevTools sanitizer and redaction correction

**Goal:** Remove the security-misleading sanitizer claim and teach real DevTools redaction.
**Report references:** RTK Query F1 (Critical); Debugging DBG-01 (Critical), DBG-12 (Medium).
**Files:** `skills/rtk-query/references/cache-and-request-lifecycle.md`, `skills/rtk-query/references/framework-integration.md`, `skills/debugging/references/state-debugging.md`, `skills/debugging/references/production-debugging.md`, `docs/research/debugging.md`, `docs/research/rtk-query.md`.

**Work items**

- Replace all “redact/shrink large or sensitive payloads” descriptions of `createApiActionSanitizer(api)` with the verified behavior: it only appends ` (endpointName)` to the displayed action type; dispatched actions/payload/meta are unchanged.
- Add a real custom `devTools.actionSanitizer` example that strips `payload`, `meta.arg.originalArgs`, and `meta.baseQueryMeta` (and `stateSanitizer` when needed), plus `devTools: process.env.NODE_ENV !== 'production'` guidance in both `state-debugging.md` and `production-debugging.md` (DBG-12 locations). Place the full custom example in `cache-and-request-lifecycle.md` (7,472 chars, ample headroom) and keep `framework-integration.md` (8,693 chars) to a brief pointer/replacement so it stays ≤ 8,800; if growth is still needed, trim/split `framework-integration.md` before adding.
- Correct validation bullets that implied inspecting output for redaction; update the two research files.
- Keep snippets strict-TS compatible and run through H01’s harness.

**Acceptance / validation**

- `grep` confirms no skill/research says `createApiActionSanitizer` redacts/shrinks payloads.
- Touched files ≤ 8,800 target / ≤ 9,500 hard cap (`framework-integration.md` kept to a brief pointer; `cache-and-request-lifecycle.md` carries the full example).
- `npx tsx scripts/validate-skills.ts skills/rtk-query skills/debugging`; `npm run verify:examples`; source dates updated.
- Suggested commit: `fix(skills): correct DevTools sanitizer guidance and add redaction pattern`

### H03 — React correctness blockers and `dom-and-ssr` split

**Goal:** Fix every Critical/High React example and API defect; create headroom before editing.
**Report references:** React F1 (Critical), F2–F9 (High), F10, F13, F16 (Medium).
**Files:** new `skills/react/references/ssr-and-hydration.md`, new `skills/react/references/dom-client-and-resources.md`, `skills/react/references/dom-and-ssr.md` (removed or slimmed per split), new `skills/react/references/view-transitions-and-fragment-refs.md` (conditional split when `rendering-and-transitions.md` > 8,800 chars or > 500 lines, per work item below; add route/README), `error-handling.md`, `testing.md`, `compiler-and-lint.md`, `forms-and-actions.md`, `rendering-and-transitions.md`, `components-and-state.md`, `skills/react/SKILL.md`, `docs/research/react.md`, `README.md`.

**Work items**

- **Budget prerequisites:** split `dom-and-ssr.md` (9,497 chars) into `ssr-and-hydration.md` (server/static APIs, serialization, `bootstrapScripts`, abort/close, `browser()`/`onBrowserBailout`, `identifierPrefix`) and `dom-client-and-resources.md` (client roots/portals/`flushSync`/metadata/preload); split/trim `rendering-and-transitions.md` (9,401) in this task before editing F10 (e.g., move ViewTransition/Fragment refs into `view-transitions-and-fragment-refs.md`) so touched files target ≤ 8,800 and stay ≤ 9,500.
- Update route table and README reference count in this commit.
- F1: guard `captureOwnerStack()` by `NODE_ENV !== 'production'`/namespace import; prefer root error callbacks; update prose that says it works in production.
- F2: wrap initial Suspense render in `await act(async () => { render(...) })`, resolve inside `act`, keep assertion.
- F3/F4: add `bootstrapScripts`/`bootstrapModules`; remove nonexistent `signal` from `renderToPipeableStream`; use returned `abort()` and `response.on('close')` with `!response.writableEnded`; document `signal` support only on `renderToReadableStream`/`resume`/`prerender*`.
- F5: `browser()` example uses `'use client'` and a `<Suspense>` boundary with fallback; mention `reason`/`onBrowserBailout`.
- F6: production compiler example uses `panicThreshold: 'none'`; show stricter threshold only as dev-only.
- F7: ESLint example uses `defineConfig` from `eslint/config`; document the TypeScript 7.1.2 peer-range workaround and state what was verified.
- F8: remove/replace direct `requestFormReset` event-handler call with the documented `startTransition` pattern (or rely on automatic form action reset).
- F9: wrap post-`await` state updates inside `startTransition`; add the async transition caveat.
- F10: make the ViewTransition example actually mount/unmount (or use update) and map transition types to enter/exit classes.
- F13: remove synchronous `setState` in `useEffect` (`ToastPortal`/hydration guidance); use a prop/callback ref/client boundary/`useSyncExternalStore`/`browser()`/`suppressHydrationWarning` and keep the skill's own `react-hooks/set-state-in-effect` lint clean.
- Update `docs/research/react.md` with the verified corrections used here (dev-only `captureOwnerStack`, async transition post-await caveat, Web Streams/`prerender` version facts, `CacheSignal` type if recorded).
- Update H01 baseline entries for path labels/failures touched here.

**Acceptance / validation**

- Strict TypeScript 7.1.2 + React 19.3.1 + Testing Library/Vitest/jsdom examples pass in a temp workspace (including fixed Suspense test and SSR smoke); ESLint reference config produces no set-state-in-effect error on fixed examples.
- New/split React references ≤ 8,800 chars target; all touched React files ≤ 9,500 hard cap; README count updated; `docs/research/react.md` updated.
- `npx tsx scripts/validate-skills.ts skills/react`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(react): correct runnable examples and split SSR guidance`

### H04 — Next.js example correctness and cache reference split

**Goal:** Fix High correctness bugs and split the near-cap cache reference before adding content.
**Report references:** Next.js F1–F4 (High), F5–F7, F12–F15 (Medium).
**Files:** `skills/nextjs/references/assets-and-optimization.md`, `data-fetching-and-streaming.md`, `cache-components.md` → split into `cache-components.md` + `cache-storage-and-handlers.md`, `metadata-and-seo.md`, `route-handlers-and-proxy.md`, `routing-and-boundaries.md`, `navigation-and-prefetching.md`, new `skills/nextjs/references/navigation-traps.md` (conditional split when `navigation-and-prefetching.md` > 8,800 chars or > 500 lines; add route/README), `production-and-deployment.md`, `skills/nextjs/SKILL.md`, `README.md`.

**Work items**

- **Budget prerequisite:** trim `skills/nextjs/SKILL.md` (9,328 chars; duplicated anti-patterns per report F15) before adding route rows/description; split `cache-components.md` (9,498) along model vs storage/handlers lines; `navigation-and-prefetching.md` is 8,734 chars, so keep F12/F13 additions concise or move navigation-trap content into the declared conditional `navigation-traps.md` (route/README update) to stay ≤ 8,800; keep all touched/new files at ≤ 8,800 target and ≤ 9,500 hard cap.
- F1: `AnalyticsScript` adds `'use client'` + conventional path comment or removes `onLoad`; note `onLoad` incompatibility with `beforeInteractive`.
- F2: fix preload example: import `getProduct` from a shared memoized loader, use consistent `/posts` naming, ensure `ProductDetails` imports the same loader, and handle rejection.
- F3: correct `ensureStatic` semantics: only `'navigation'` adds complete static-output build validation; `'shell'`/`'prefetch'` shape client requests and do not add build validation.
- F4: sitemap uses `'use cache'` + `cacheLife('days')`; note the `○` static indicator check.
- F5: Route Handler `GET` cannot have `'use cache'` on the export; call a cached helper instead.
- F6: remove conflicting `openGraph.images` from `generateMetadata` when `opengraph-image.tsx` exists; explain precedence.
- F7: type `onRequestError` with `Instrumentation.onRequestError`; include `digest`.
- F12: `useLinkStatus` example rendered inside `<Link>` with fixed-size, always-rendered hint.
- F13: wrap `MobileMenu`/URL-hook example in `<Suspense>` guidance.
- F14: add `generateStaticParams` to root-params layout example.
- F15: split `cache-components.md` and trim `SKILL.md` duplicated anti-patterns; update route rows and README count.
- Update H01 baseline entries touched here.

**Acceptance / validation**

- Next.js 16.5 fixture build (temp workspace) compiles representative route/component examples; strict TypeScript; `next build` checks typed props if scaffolded.
- New/split references ≤ 8,800 target; all touched files ≤ 9,500 hard cap; README count updated.
- `npx tsx scripts/validate-skills.ts skills/nextjs`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(nextjs): correct examples and split cache storage guidance`

### H05 — Security hardening (Next.js, React, Debugging)

**Goal:** Replace placeholder/insecure copyable patterns with complete authorization, validation, and privacy controls.
**Report references:** Next.js F8, F9, F10, F11, F16, F17 (Medium); React F20 (Medium); Debugging DBG-02 (High).
**Files:** `skills/nextjs/references/security-and-auth.md` → split into `authentication-and-sessions.md` + `security-hardening.md`; `server-actions-and-forms.md`, new `skills/nextjs/references/action-validation-and-optimistic.md` (conditional split if `server-actions-and-forms.md` cannot stay ≤ 8,800 after trim; add route/README), `production-and-deployment.md`, `route-handlers-and-proxy.md`, `skills/nextjs/SKILL.md`, `README.md`; `skills/react/references/server-components-and-functions.md`; `skills/debugging/references/production-debugging.md`.

**Work items**

- **Budget prerequisites:** split `security-and-auth.md` into two focused references; trim `server-actions-and-forms.md` (9,386 chars, 114 headroom) before adding F10/F11/validation content—if trimming cannot keep it ≤ 8,800, split validation/optimistic content into `action-validation-and-optimistic.md` and update route/README; trim/split `server-components-and-functions.md` (9,064) before adding React F20 auth content; ensure `SKILL.md` was trimmed (H04) before adding security route rows; keep touched/new files ≤ 8,800 target and ≤ 9,500 hard cap.
- F8: validate `await request.json()` with `unknown` + schema, return 400 on malformed JSON, authenticate/rate-limit, type `after()` callback safely.
- F9: `requireUser` returns `UserDTO | null` or calls `redirect('/login')`/`notFound()`; do not throw for expected unauthenticated cases.
- F10: move `ActionResult` to a neutral module; `deletePost` revalidates (`revalidatePath`/`updateTag`) and returns new state.
- F11: inline `findPostForOwner(postId, session.userId)` and validate `postId`; remove placeholder `void` stub.
- F16: per-user Route Handler responses set `Cache-Control: private, no-store`; note GET must be side-effect-free for `<Link>` prefetch.
- F17: security reference split covers Route Handler CSRF/Origin, same-origin open-redirect validation, sanitization/`dangerouslySetInnerHTML`, rate-limit example with 429/`Retry-After`, nonce CSP Proxy snippet, login/logout/session-refresh cookie flags; add `serverActions.allowedOrigins` where relevant.
- React F20: canonical Server Function validates/authorizes the caller before mutation and returns safe errors/DTOs.
- DBG-02: replace regex-only redaction with allowlist/nested fields, recursive redaction, explicit error serialization, envelope protection. Add the runnable test as a `ts test` fence in `production-debugging.md` (self-contained helper + assertions for `email`/`apiKey`/`token`/`cookie` redaction and envelope protection); H13 executes it and H05 verifies it in a temp workspace.
- Update README count after the security split; update H01 baseline entries touched here.

**Acceptance / validation**

- Security snippets compile and the redaction `ts test` fence passes under a temp TypeScript/Vitest run (and later H13 harness); no secrets/PII in examples; source citations for Server Actions/CSP/auth added.
- New/split references ≤ 8,800 target; all touched files ≤ 9,500 hard cap; README count updated.
- `npx tsx scripts/validate-skills.ts skills/nextjs skills/react skills/debugging`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(skills): harden auth, Server Action, and log-redaction guidance`

### H06 — Accessibility normative and APG corrections

**Goal:** Correct standards statements and component patterns against WCAG 2.2, WAI-ARIA 1.2, APG, and axe-core 4.14.1.
**Report references:** A11Y-04–18, A11Y-20–22 (High and Medium; A11Y-08 is High); missing topics 4, 6 (extensions, shared with H07 for 1.4.5/4.1.3).
**Files:** `skills/accessibility/references/testing-and-audit.md`, `perception-and-motion.md`, `keyboard-and-focus.md`, `aria-and-widgets.md`, `semantics-and-forms.md`, `skills/accessibility/SKILL.md`, `README.md`.

**Work items**

- A11Y-04: axe tags include `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`; document axe 4.14.1 coverage limits and `incomplete` handling; add interaction-state scans; add a test/fixture asserting the tag set includes `wcag21a`/`wcag21aa` (executed by H13 harness).
- A11Y-05: replace global `0.01ms !important` motion reset with opt-in (`prefers-reduced-motion: no-preference`) or scoped reduce; preserve color transitions, stop scroll-driven/WAAPI/JS motion.
- A11Y-06: split 1.4.2 audio (>3s) and 2.2.2 moving/blinking/scrolling (>5s) and auto-updating content (any duration) rules; include essential exception.
- A11Y-07: 2.5.7 requires a single-pointer non-drag alternative; keyboard is 2.1.1; include exceptions.
- A11Y-08: add 1.4.13 body guidance (dismissible, hoverable, persistent; Escape; no focus move on hover).
- A11Y-09/10/11/12/13: 2.4.11 is “not entirely hidden”; APG corrections for tabs (`type="button"`, optional Home/End, vertical/activation), slider (name required, valuetext conditional, orientation default), combobox (focus stays on input/`aria-activedescendant`), menu button keys; add dialog cleanup/guard and live-region dedupe guidance.
- A11Y-14/15/16/17/18/20: dialog listener cleanup/`isConnected` focus return; live-region redundancy/update guidance; forms error summary/valid-state clearing/`novalidate`; 3.3.7/3.3.8 exact wording; 2.5.8 target-size exceptions; 2.3.1/1.4.11 precision.
- A11Y-21: add dark-theme tokens with verified contrast (`.error`, accent, focus ring/`color-scheme`).
- A11Y-22: trim Tailwind-specific/duplicated content, keep scope in accessibility; align companion naming (H22b aligns matrix).
- Use newly allowlisted WHATWG HTML sources for dialog/popover/inert/scrollable-region claims (H01); add Sources entries in this commit.
- Update H01 baseline entries and README counts/source links as needed.

**Acceptance / validation**

- Verify norms against W3C/APG/axe-core; strict HTML/JS examples compile/clean up; `npx tsx scripts/validate-skills.ts skills/accessibility`; `npm run verify:examples`; `npm run validate:all`; README count updated.
- Suggested commit: `fix(accessibility): correct WCAG, APG, and axe guidance`

### H07 — Accessibility coverage: media, semantics/navigation, forms/errors, pointer/touch

**Goal:** Provide substantive coverage for the 19 missing A/AA criteria found by the audit.
**Report references:** A11Y-01, A11Y-02, A11Y-03 (Critical/High), A11Y-19, A11Y-23 (Medium/Low); missing topics 1–3, 5, 7.
**Files:** new `skills/accessibility/references/media-and-alternatives.md`; split `semantics-and-forms.md` → `semantics-and-navigation.md` + `forms-and-errors.md`; new `pointer-and-touch.md`; expand `testing-and-audit.md`, `aria-and-widgets.md`, `keyboard-and-focus.md`, `perception-and-motion.md`; `skills/accessibility/SKILL.md`, `README.md`.

**Work items**

- Add media/AV: 1.2.1–1.2.5, 1.4.5, `<track kind="captions">`/WebVTT, transcripts, audio description, audio-only/video-only alternatives, live captions, player controls, testing.
- Add semantics/navigation coverage: `lang` (3.1.1/3.1.2), page title (2.4.2), skip link (2.4.1), landmarks/headings, links (2.4.4), images/SVG (1.1.1), tables (1.3.1), multiple ways (2.4.5), consistent nav/id (3.2.3/3.2.4), sensory instructions (1.3.3).
- Add forms/errors coverage: error summary/focus, suggestions (3.3.3), error prevention (3.3.4), redundant entry (3.3.7), accessible auth (3.3.8), status messages (4.1.3), timing (2.2.1), on-input (3.2.2), input purpose (1.3.5), consistent help (3.2.6), name/role/value and label-in-name (2.5.3) citations as identified in A11Y-03.
- Add pointer/touch: gestures (2.5.1), cancellation (2.5.2), motion actuation (2.5.4), dragging (2.5.7), target size (2.5.8), orientation (1.3.4), touch spacing.
- Add **2.1.4 Keyboard (shortcuts)** guidance: single-character shortcut disable/remap/active-only behavior, focus-scoped shortcuts, and conformance wording from A11Y-02.
- Add missing-topic 5 keyboard/focus items: hidden vs `inert` vs `aria-hidden` matrix, `scrollable-region-focusable`, non-modal `popover="auto"`/`popovertarget` guidance, route focus/title update and duplicate-announcer check.
- Add `testing-and-audit.md` conformance section: WCAG-EM/ACR, scope/complete processes, accessibility-supported, non-interference, AT matrix, interaction-state axe runs, keyboard/Playwright focus tests.
- Add an A/AA criteria-to-reference coverage table in `testing-and-audit.md` or `SKILL.md` enumerating all 55 A/AA criteria (including the 19 missing ones and where each is covered/justified); update description keywords/route rows (`a11y`, screen reader, NVDA/VoiceOver, captions, skip link, touch, hover, shortcuts, popover).
- Add a Mermaid native-element → ARIA-pattern decision tree if helpful.
- Update H01 baseline entries and README count after adding/splitting references.

**Acceptance / validation**

- All 55 A/AA criteria are covered substantively or explicitly justified; the per-criterion checklist maps each of the 19 missing criteria to a reference section; new references routed; line/char budgets pass (new refs ≤ 8,800 target, touched ≤ 9,500); README count updated.
- `npx tsx scripts/validate-skills.ts skills/accessibility`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `feat(accessibility): close WCAG 2.2 AA coverage gaps`

### H08 — Web performance correctness and measurement references

**Goal:** Fix critical metric definition, corrupt RUM example, and high coverage gaps.
**Report references:** WP-01 (Critical), WP-02–WP-08 (High), WP-09–WP-15, WP-18–WP-19 (Medium); missing topics 1–4.
**Files:** `skills/web-performance/references/visual-stability-and-cls.md`, `measurement-and-budgets.md`, `interactivity-and-inp.md`, `loading-and-lcp.md`, `runtime-resources-and-third-parties.md`; new `soft-navigations-and-spas.md`, `field-data-and-crux.md`, `speculation-rules-and-prerendering.md`, `rum-instrumentation.md`; `skills/web-performance/SKILL.md`; `docs/research/web-performance.md`, `README.md`.

**Work items**

- WP-01: rewrite CLS definition as largest session window (gaps <1s, max 5s, impact × distance, discrete-input exclusion); update measurement reference and research file.
- WP-02/03: rewrite RUM example with `Metric` typing, raw values, `delta`/`navigationType`/`navigationURL`, dedupe by `id`, remove fake `flush`, handle hidden reporting and cleanup, check `sendBeacon` return/keepalive fallback/64 KiB.
- WP-04: `size-adjust` on separate local fallback face (`Brand Fallback`), not primary `'Brand'`; note `next/font`.
- WP-05/06/07: add soft-navigation/SPA (`reportSoftNavs`, nav fields, Soft Navigation API limits), CrUX mechanics (`field-data-and-crux.md`), Speculation Rules/prerendering reference, and route/description keywords.
- WP-08/09/10: full thresholds (needs-improvement/poor, TTFB ≤800/1800, FCP ≤1.8/3.0, LCP subparts), `scheduler.yield` support (Firefox 142+, not Safari), precise INP selection/iframe caveats.
- WP-11/12/13/14/15: attribution fields + correct `onINP(onReport, opts)` signature; **web-vitals 6.2.3 baseline/upgrade notes and Project check** (v5 removed FID; v6 soft-nav/`includeProcessedEventEntries`); LayoutShift feature detection/Chromium-only note; beacon fallback/limits; `VizMetric`→`Metric` typing.
- WP-18/19: add Early Hints/image preload/`modulepreload` guidance; Lighthouse CI/throttling/statistics/RUM alerting guidance.
- Add source URLs in this same commit (`web-vitals` npm/package, CrUX, TTFB/FCP, soft navigation, Speculation Rules, Early Hints) and update README count for the 4 new references.
- Typecheck all snippets under strict TS 7.1.2 + `web-vitals@6.2.3`; update H01 baseline entries touched here.

**Acceptance / validation**

- Strict TS compile passes; no fake metrics/rounding; session-window definition matches web.dev; new/split references ≤ 8,800 target; touched files ≤ 9,500 hard cap; README count updated; research file updated; sources added.
- `npx tsx scripts/validate-skills.ts skills/web-performance`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(web-performance): correct metrics, RUM, and add field-data guidance`

### H09 — Redux Toolkit correctness and SSR isolation

**Goal:** Fix reproduced runtime/type bugs and cross-request listener leak.
**Report references:** Redux F-01–F-04 (High), F-05–F-07, F-09, F-11 (Medium).
**Files:** `skills/redux-toolkit/references/async-and-side-effects.md`, `testing.md`, `ssr-and-nextjs.md`, `react-integration.md`, `selectors-and-entities.md`, `store-and-slices.md`, `skills/redux-toolkit/SKILL.md`.

**Work items**

- F-01: remove waiting `condition()` or use synchronous state check/`checkCurrent: true`; debounce persists `getState()` after delay; add test.
- F-02: fix reducer test expectation (`quantity: 3` or dispatch 1 twice), rename accordingly.
- F-03: use untyped `createListenerMiddleware()` + `startListening.withTypes<RootState, AppDispatch>()`; wire middleware inside `makeStore`; remove duplicate module-scope store.
- F-04: create listener middleware per store for SSR/store isolation; add concurrent-request test; document client-only scope if shared.
- F-05: pass `window.__PRELOADED_STATE__` directly to `makeStore`, declare Window type, delete global after hydration; optional shape validation.
- F-06: correct Reselect 5 guidance (`weakMapMemoize` no default max size, primitive retention, `withTypes`, `maxSize` on both caches/factory guidance).
- F-07: rejected reducer ignores `action.meta.aborted`/`condition`; add abort test.
- F-09: unify duplicate `cartSlice` snippets into one coherent typed slice; keep `items: CartItem[]`/status/error.
- F-11: name `isAnyOf` matcher variable so action payload is typed; remove `void action`.
- Run strict `tsc` + Vitest in temp workspace to verify; update H01 baseline entries touched here.

**Acceptance / validation**

- Temp workspace strict `tsc` and Vitest pass for examples (including listener debounce and abort); SSR isolation test passes.
- `npx tsx scripts/validate-skills.ts skills/redux-toolkit`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(redux-toolkit): fix listener, SSR, and typing examples`

### H10 — RTK Query correctness and runtime examples

**Goal:** Fix broken imports/URLs/tests and wrong API contracts.
**Report references:** RTK Query F2–F7 (High), F12–F16 (Medium).
**Files:** `skills/rtk-query/references/testing.md`, `endpoints-and-base-queries.md`, `ssr-and-hydration.md`, `mutations-and-optimistic-updates.md`, `cache-and-request-lifecycle.md`, `framework-integration.md`, `skills/rtk-query/SKILL.md`.

**Work items**

- **Budget prerequisite:** `framework-integration.md` is 8,693 chars (807 headroom); trim it in place before adding F13/F16 content by moving duplicated store/entry/Next.js prose into `cache-and-request-lifecycle.md` (7,472 chars) or `ssr-and-hydration.md`; no new file is planned here. Coordinate with H19’s code-splitting/multi-API split; touched files stay ≤ 8,800 target/≤ 9,500 cap.
- F2: fix `app/providers/seed*.ts` imports to `'../store/store'`/`'../services/productsApi'`; import `Product` in `seedProduct`; add path comments/locations for hooks/components at conventional depths.
- F3: use env-derived absolute `baseUrl` for Node/tests/SSR (or injected test `baseQuery`/`fakeBaseQuery`); add SSR smoke test; document `new Request()` URL requirement.
- F4: replace nonexistent `meta`/`meta.requestStatus` with actual `initiate()` result fields (`requestId`, `arg`, `abort`, `isSubscribed`, `unsubscribe`, `refetch`, `unwrap`); document `subscribe: true` default and cleanup.
- F5: add tag invalidation/refetch alongside guarded `undo`; patch/invalidate list queries; document `updateQueryData` missing-entry no-op/seed-first.
- F6: add built-in `retry` (`maxRetries`/`backoff`/`retryCondition`/`retry.fail`) and auth-refresh mutex base-query example; preserve signal; structure error types (keep status/data); fix prose/code mismatch.
- F7: polling test uses Response factory (`mockImplementation(() => Promise.resolve(Response.json([])))`) or MSW; move cleanup to `afterEach`; assert later polls.
- F12: limit SSR ref to RTK Query seeding/`getRunningQueriesThunk`/`resetApiState`; hand store/provider/hydration to `redux-toolkit` or show full escaping+`hydrateRoot` if kept.
- F13: move module-scope `setupListeners`/store to client entry with unsubscribe; document `ApiProvider` `setupListeners` prop.
- F14/F15/F16: error guards/`SerializedError` typing/unwrap unknown; fix streaming wording (no provided AbortSignal) and `cacheDataLoaded` try/catch; show client invalidation/RTK mutation after Server Action and clarify two cache layers.
- Update H01 baseline entries touched here.

**Acceptance / validation**

- Temp workspace `tsc` + Vitest + SSR smoke pass with 2.17.0; no consumed Response errors; touched files ≤ 8,800 target/≤ 9,500 hard cap.
- `npx tsx scripts/validate-skills.ts skills/rtk-query`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(rtk-query): repair examples, retry, and optimistic update guidance`

### H11 — Tailwind CSS correctness and v3 migration reference

**Goal:** Correct core v4 mental models and add required migration path.
**Report references:** Tailwind F1–F4 (High), F8–F11 (Medium).
**Files:** `skills/tailwind-css/references/setup-and-sources.md`, `theme-and-tokens.md`, `accessible-styling.md`, `composition-and-maintainability.md`, `SKILL.md`, new `migration-from-v3.md`, `README.md` (`build-and-output.md` source cleanup stays H22a).

**Work items**

- F1: rewrite source detection: auto scan starts at cwd, `@source` relative to stylesheet, exclusions (`.gitignore`, `node_modules`, binaries, CSS, lockfiles), `source("../src")`, `source(none)`, package scanning.
- F2: correct `@theme inline` (utilities emit substituted value instead of variable reference); add used-only emission, `@theme static`, `:root` vs `@theme`, top-level rule, runtime theming examples.
- F3: add `migration-from-v3.md` + route row: upgrade tool, renamed utilities/defaults, ring/border changes, `space-*`/`divide-*`, trailing `!`, `theme()` deprecation, unsupported `@config` keys, `@plugin`; include browser floor.
- F4: document `@reference` for CSS Modules/Vue/Svelte with example; cross-route from setup.
- F8: define `--color-brand-700` (and `800` if used) in theme block or fix usages.
- F9: strict TS CSS custom property example (`as CSSProperties` or typed helper/module augmentation).
- F10: clarify Next.js `--webpack`/Rspack uses PostCSS per Next docs; `@tailwindcss/webpack` for standalone webpack configs.
- F11: add browser floor (Safari 16.4+, Chrome 111+, Firefox 128+) to Project check/version gate.
- Run Tailwind 4.3.5 compile fixture to confirm emitted utilities/classes; update README count and H01 baseline entries touched here.

**Acceptance / validation**

- Compile fixture emits expected utilities (including `brand-700`, `inset-s-*`, `aria-invalid:`); strict TS; new reference routed; new/split files ≤ 8,800 target, touched files ≤ 9,500 cap; README count updated.
- `npx tsx scripts/validate-skills.ts skills/tailwind-css`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(tailwind-css): correct theme/source semantics and add v3 migration`

### H12 — Debugging correctness, Next.js server debugging, and fragment fixes

**Goal:** Fix inaccurate tool claims, safety issues, strict-TS fragment failures, and add server/RSC/prerender debugging workflow plus consolidated hydration workflow.
**Report references:** DBG-03 (High), DBG-05–DBG-11, DBG-13–DBG-14, DBG-18, DBG-20–DBG-22 (Medium/Low); debugging code-example issues (`state-debugging.md:62-83`, `react-debugging.md:54-75`); missing topic 6 (hydration consolidation).
**Files:** `skills/debugging/references/nextjs-debugging.md`, `react-debugging.md`, `browser-and-network.md`, `production-debugging.md`, `memory-and-leaks.md`, `investigation-workflow.md`, `state-debugging.md`, `skills/debugging/SKILL.md`, `docs/research/debugging.md` (labels).

**Work items**

- DBG-03: add server/RSC/prerender debugging commands: `next dev --inspect`, `--experimental-cpu-prof` (`.next-profiles/`), `next build --debug-prerender` (never deploy), `--debug-build-paths`, `--debug`, `--profile`, `--no-mangling`; include warnings.
- DBG-05: Performance Tracks labels `Mount`/`Unmount`/`Reconnect`/`Disconnect`, Server track, dev/profiling-only/production-off constraints, `<Profiler>` and Chrome extensibility requirements.
- DBG-06/07/08: Navigation Inspector prerequisites (Cache Components), remove “Inspector for prefetch” claim; add dev cache-bypass gotcha (Disable cache/Draft Mode/hard reload); Request Insights CLI/overlay + `experimental.mcpServer: false`; `instant = false`/`validationLevel`.
- DBG-09/10: `captureOwnerStack` dev-only caveat/guard; remove “React 19.3 hydration/resource diagnostics” claim; hydration via overlay/`get_errors`/`onRecoverableError`; `use(browser())` rules + `<Suspense>`.
- DBG-11: Event Timing: cleanup/disconnect, `durationThreshold: 16`, compute input/processing/presentation phases.
- DBG-13: Next source-map flags (`productionBrowserSourceMaps`, `experimental.serverSourceMaps`, `enablePrerenderSourceMaps`, `--debug-prerender`, `turbopack.debugIds`).
- DBG-14: add version/config/validation bullets to `## Project check` with below-gate upgrade path.
- DBG-18 + missing topic 6: consolidate the end-to-end hydration debugging workflow in `react-debugging.md` (dev JSX diff → first divergent node → server HTML vs client → App Router overlay/`get_errors`/console diff → `use(browser())` in `<Suspense>`/`ssr:false` → Strict Mode + production verify) and cross-name it from `nextjs-debugging.md`; include causes/fixes.
- DBG-20/21/22: callback-ref fix for `useResizeReporter`; bfcache detection wording, path PII allowlist/hash, `transferSize` cross-origin caveat; replace dangling “server-actions reference” with “see the `nextjs` skill”.
- Fix `state-debugging.md:62-83` strict-TS fragments: provide typed context/self-contained setup so they pass strict TypeScript; fix `react-debugging.md:54-75` logging route/digest and production componentStack gating.
- Verify claims against bundled `node_modules/next/dist/docs/`; typecheck snippets; update H01 baseline entries touched here.

**Acceptance / validation**

- Strict TS snippets pass (including `state-debugging.md:62-83`); no unverifiable claims remain; command flags match bundled Next 16.5 docs; touched files ≤ 8,800 target/≤ 9,500 cap.
- `npx tsx scripts/validate-skills.ts skills/debugging`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(debugging): correct diagnostics and add Next.js server debugging`

## 5. Phase 1 — Automation, CI, coverage, documentation (H13–H22b)

### H13 — Complete validator rules, harness Tier 2/3, regression fixtures, and budget report

**Goal:** Enforce the remaining contract rules and run deeper example verification.
**Report references:** §2.1 Tier 2/3; §2.3 V6, V9–V12; §2.2/§4.4 budget guardrail and regression fixtures.
**Files:** `scripts/validate-skills.ts`, `scripts/validate-docs.ts`, `scripts/verify-examples.ts`, `tests/*.test.ts`, `docs/authoring.md`, `package.json` (and `package-lock.json` only if dependencies change).

**Work items**

- V6 split into static and network checks: default static checks validate ISO date shape + not-in-future, primary = allowlisted host (with documented exceptions), non-allowlisted links must be `Supplemental:`-prefixed, and canonical/expected anchors for non-network cases; add an opt-in `--check-links` network mode (HTTP status + fragment/anchor check, tolerant of transient failures) invoked only by the scheduled freshness workflow (H14) after H22a source repairs. Update `docs/authoring.md` and tests to define the primary/supplemental rule explicitly.
- V9: scope forbidden-marker scans to prose outside fences (keep placeholder/`{{...}}` checks in code); V10: discover root docs dynamically + validate `#fragment` anchors; V11: description trigger-keyword checks; V12: freshness reporting.
- Add an 8,800-character target report/warning (list files above target) to validator output so H14 CI surfaces drift without failing hard-cap passes.
- Tier 2/3 harness: run Vitest for `ts test` fences; `next build` for a minimal Next.js fixture; Tailwind compile fixture; add explicit Tier 3 tests: SSR render+hydrate smoke, streaming/SSE cleanup test, polling/retry timer assertions, axe tag-set assertion (includes `wcag21a`/`wcag21aa`), and regression fixtures for every Phase-0 example bug (Suspense test, SSR bootstrap, listener debounce, Redux test expectation, RTK Query relative baseUrl, polling Response factory, Script `onLoad`, `brand-700`, `--accent` typing, state-debugging typed fragments, log redaction).
- V11 upgrade-path check: add a validator fixture/test for the required concrete upgrade-path guidance in skills (or record a documented deferral in `docs/authoring.md`); keep the rule documented.
- Ensure the harness fails on any regression fixture from H01/H03–H12; keep `verify:examples` a separate npm script (not folded into `validate:all`); H14 runs it as its own CI step.

**Acceptance / validation**

- All validator/harness tests pass; `npm test`; `npm run verify:examples` (strict mode with baseline) passes; `npm run validate:all` passes with no false positives on the current tree; network `--check-links` is documented as scheduled/non-blocking until H22a.
- Suggested commit: `test(tooling): complete validator rules and runnable example checks`

### H14 — CI hardening

**Goal:** Apply least-privilege/supply-chain hardening and run example verification in CI.
**Report references:** §2.4 C1–C10.
**Files:** `.github/workflows/ci.yaml`, `.github/dependabot.yml` (required), `.github/workflows/freshness.yml` (required), `package.json`, `package-lock.json` (only if dependencies change).

**Work items**

- Pin `actions/checkout` and `actions/setup-node` to full commit SHAs with version comments; create/configure `.github/dependabot.yml` with `github-actions` and `npm` ecosystems (required; an external pinned Renovate config is only a documented alternative if Dependabot cannot be used).
- Add `persist-credentials: false` on checkout; add `concurrency` (cancel-in-progress), `timeout-minutes`, `workflow_dispatch`; scope `push` to `main` if appropriate while keeping `pull_request`.
- Specify Node coverage with two jobs: primary `validate` job using `node-version-file: '.nvmrc'` (26.x) and a `validate-min-node` job using `node-version: '22.20.0'` (matching `package.json` engines floor); both run `npm ci` and tests/validation.
- Add `npm run verify:examples` as its own CI step (baseline-aware; strict at H23) after `npm ci`.
- Add workflow static analysis: `actionlint` and `zizmor` steps with pinned versions/commits inline in the workflow (or SHA-pinned action steps; no extra config/version file is planned) on workflow-touching changes; do not mark them optional silently—if a tool cannot run in CI, record the deferral and rationale in the commit.
- Add `.github/workflows/freshness.yml` scheduled (monthly) + `workflow_dispatch` invoking validator freshness report and `--check-links` (non-blocking on third-party network errors).
- Review whether `npm ci --ignore-scripts` is safe for this repo’s devDependencies and document the decision.

**Acceptance / validation**

- Workflow YAML lints with actionlint; zizmor runs (or documented deferral); `npm test`, `npm run validate:all`, `npm run verify:examples` pass locally; CI jobs verified for least privilege and `npm ci` succeeds with the committed lockfile.
- Suggested commit: `ci: harden validation workflow and add example checks`

### H15 — React coverage and new references

**Goal:** Close remaining React gaps beyond the Phase 0 blockers.
**Report references:** React F11–F12, F14–F15, F17–F19, F21–F25; missing topics 2–11.
**Files:** new `skills/react/references/security-and-csp.md`; new `skills/react/references/async-hooks.md` (required split for the async hook example); new `skills/react/references/forms-validation-and-optimistic.md` (conditional split if `forms-and-actions.md` cannot stay ≤ 8,800 after trim; add route/README); new `skills/react/references/external-store-hooks.md` (conditional split if `custom-hooks.md` cannot stay ≤ 8,800 after trim; add route/README); split `view-transitions-and-fragment-refs.md` (trigger: `rendering-and-transitions.md` > 8,800 chars or > 500 lines; if already split in H03, update it); `resource-cleanup.md` (trigger: `memory-safety.md` > 8,800 or > 500 lines after moving content); `compiler-and-lint.md`, `testing.md`, `forms-and-actions.md`, `error-handling.md`, `rendering-and-transitions.md`, `hooks-and-effects.md`, `components-and-state.md`, `custom-hooks.md`, `memory-safety.md`, `server-components-and-functions.md`, `dom-client-and-resources.md`, `ssr-and-hydration.md`, `SKILL.md`, `docs/research/react.md`, `README.md`.

**Work items**

- **Budget prerequisites:** create `async-hooks.md` for the async custom-hook example so `custom-hooks.md` (8,564) is not overloaded; trim `forms-and-actions.md` (8,575) before adding and split form-validation/optimistic examples into `forms-validation-and-optimistic.md` if > 8,800/500 lines; split subscription-hook content into `external-store-hooks.md` if `custom-hooks.md` exceeds 8,800/500; trim/split `memory-safety.md` (9,056) and `hooks-and-effects.md` (8,958) before adding; add `view-transitions-and-fragment-refs.md` if `rendering-and-transitions.md` exceeds 8,800/500; any conditional new file is declared in Files above with route/README updates.
- F11: remove `no-deriving-state-in-effects` from the recommended-preset claim or document it as opt-in with manual config.
- F12: correct `gating`/`dynamicGating`/`logger` config shapes and runtime caveats in `compiler-and-lint.md`.
- F14: `Field` derives IDs via `useId()`/explicit `id`, never `name`; update `components-and-state.md`.
- F15: fix Context Server Component contradiction (React 19.3 Server Components may render client Context directly; `createContext` stays in client modules).
- F17: correct Web Streams availability attribution (only `resume`/`resumeAndPrerender` are 19.2; `prerender*` shipped in 19.0; `renderToReadableStream` predates 19.2).
- F18: fix `flushSync` forbidden contexts (`useEffect`/`useLayoutEffect`/class lifecycles), allowed event/browser callbacks, microtask caveat in `dom-client-and-resources.md`.
- F19: document `use()` conditional/loop allowance, no promise-status conditionals, no `try`/`catch`, no `use(Context)` in Server Components.
- F21: distinguish standalone `startTransition` error reporting (`reportError`) from `useTransition`'s component-associated boundary in `error-handling.md`.
- F22: `CacheSignal` `extends AbortSignal` type augmentation with `@types/react-dom`, usage example, and outside-render caveat in `server-components-and-functions.md`.
- F23: remove non-null assertions/unused params/dead setState/`useImperativeHandle` missing deps in `error-handling.md`/`hooks-and-effects.md`.
- F24: correct module-scope `preload` wording in `dom-client-and-resources.md` (browser calls allowed; SSR/Server Component calls ignored).
- F25: move RTK Query/Next specifics out of React `memory-safety.md` to owning skills; keep generic ownership rule/handoff.
- Add `security-and-csp.md` (XSS/sanitizer, Trusted Types, CSP nonces for hoisted scripts/styles/preloads, SSR escaping, secrets/RSC props, `server-only`, taint, error/owner-stack redaction) + route row/keywords.
- Expand `compiler-and-lint.md` (installation/plugin order, Vite/Next integration, TS 7 lint workaround), add `async-hooks.md` (async hook with discriminated state/AbortController/stale guard/typed return/cleanup + rendered tests), expand `custom-hooks.md` with the `useSyncExternalStore` subscription hook (trim if needed), `testing.md` (actions/optimistic, error boundary/root callbacks, hydration `onRecoverableError`, StrictMode consistency), `forms-and-actions.md` (reset pattern, optimistic error recovery, payload `useActionState`, `useFormStatus`, FormData `unknown` narrowing), `error-handling.md` (reset keys, production redaction, standalone transition errors), `hooks-and-effects.md` (`useImperativeHandle` deps, ref-callback cleanup), `components-and-state.md` (useId/Context), `memory-safety.md` (resource/cleanup split/trim), `rendering-and-transitions.md` (`use()` call sites, ViewTransition/Activity/FragmentInstance), `dom-client-and-resources.md`/`ssr-and-hydration.md` (F17/F18/F24), `server-components-and-functions.md` (F22).
- Include the report's missing-topic details for items 4–11: Activity hidden-DOM/`useLayoutEffect` media cleanup and FragmentInstance `focus`/`observeUsing`/`unobserveUsing` (rendering); Worker/`MessagePort`/WebSocket/object URL/ref-callback cleanup, bounded cache `get`/`clear`, client-only module caches (memory safety); router gaps (security row, hydration disambiguation, compiler-install wording, description keywords).
- Update `SKILL.md` description keywords/routes (security/CSP, hydration disambiguation, compiler install wording, 19.2 vs 19.3 feature mini-table), README count, `docs/research/react.md`; update H01 baseline entries.

**Acceptance / validation**

- All snippets compile/run under pinned React 19.3.1; new/split references ≤ 8,800 target (including `async-hooks.md` and conditional forms/view-transition splits); `memory-safety.md` (9,056), `hooks-and-effects.md` (8,958), `forms-and-actions.md` (8,575), and `custom-hooks.md` (8,564) tracked/trimmed/split before adding; all touched files ≤ 9,500; README count updated; new references routed.
- `npx tsx scripts/validate-skills.ts skills/react`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `feat(react): expand security, hooks, compiler, and testing guidance`

### H16 — Next.js coverage and new references

**Goal:** Close remaining Next.js medium/low gaps and add focused references.
**Report references:** Next.js F18–F26; missing topics 3–10.
**Files:** `cache-storage-and-handlers.md` (constraints/serialization/nesting/short-lived cacheLife/GET export restriction), `route-handlers-and-proxy.md` (webhooks HMAC/raw body/timing-safe/idempotency), new `streaming-and-suspense-patterns.md`, `testing-and-tooling.md`, `metadata-and-seo.md`, `production-and-deployment.md`, `server-actions-and-forms.md`, `action-validation-and-optimistic.md` (conditional: if created by H05, route validation/optimistic expansions there; add route/README if newly created in H16), `security-hardening.md`, `authentication-and-sessions.md`, `navigation-and-prefetching.md` (Link-to-handler/onNavigate/form caveats) + new `navigation-traps.md` (conditional split when > 8,800 chars/500 lines; route/README update), `styling.md` (Card location), `error-handling.md` (`WidgetBoundary` path), `SKILL.md`, `docs/research/nextjs.md`, `README.md`.

**Work items**

- F18: add `use cache` constraints: serializable args/returns, thrown error serialization, remote/private nesting, short-lived cacheLife thresholds, cache key composition, `io()` import.
- F19: add cache-handler contract: five methods, single-use stream, never retain, new stream per `get()`, eviction/TTL, `cacheMaxMemorySize`, `refreshTags` caller; expand `after()`/instrumentation edge cases, `--keepAliveTimeout`/Server Action ID rotation UX, `instrumentation-client.ts`.
- F20: add webhook verification snippet + `Cache-Control: no-store`/`X-Accel-Buffering: no`; add navigation traps (Link-to-handler/download, `onNavigate`, `router.prefetch(href,{kind})`, `next/form` caveats) and create/populate `streaming-and-suspense-patterns.md` (component vs `loading.tsx` boundaries, promises to `use()`, URL-hook Suspense, fallback accessibility, proxy streaming).
- F21: add concrete one-line fallback floors per companion in `SKILL.md`.
- F22: fix `testing-and-tooling.md` `Counter` import (`./Counter`) and weak assertion (`toHaveTextContent`/`toBeInTheDocument`); typed `useReportWebVitals` callback and `sendBeacon` fallback.
- F23/F24/F25/F26: fix Card location (`components/card/Card.tsx` + CSS module), `WidgetBoundary` path labels, path comments on all examples, ViewTransition stability wording; expand `testing-and-tooling.md` (Server Action/RSC tests, `next typegen`, typed routes, `next analyze export --snapshot`, `next-env.d.ts` note), `metadata-and-seo.md` (manifest, `generateImageMetadata`, `metadataBase`, metadata caching, OG/Twitter precedence, JSON-LD typing), `production-and-deployment.md`, and place schema validation/`useOptimistic`/`requestFormReset`/allowedOrigins/rate-limit/idempotency in `server-actions-and-forms.md` or `action-validation-and-optimistic.md` per the post-H05 layout.
- Include report missing-topic details for items 3–10 where not already added: `alt.txt`, serverless `waitUntil` contract, progressive-enhancement action-result shape, previous-model cache migration checklist, and other items listed in the report.
- Add source URLs in this same commit for new claims/references; fix source hygiene items in H22a.
- **Budget prerequisite:** check the post-H05 layout/size of `server-actions-and-forms.md` and `action-validation-and-optimistic.md` (if H05 split it) before expanding; trim/split if either would exceed 8,800; keep `navigation-and-prefetching.md` (8,734) concise for F20 or move traps into the declared conditional `navigation-traps.md` if > 8,800; trim `SKILL.md` (already in H04) before new route rows; ensure any ref crossing 8,800 is split/trimmed; update README count and `docs/research/nextjs.md`; update H01 baseline entries.

**Acceptance / validation**

- Next fixture build + strict TS; validation suite; new/split refs ≤ 8,800 target; touched files ≤ 9,500; README updated; research updated; new refs routed.
- Suggested commit: `feat(nextjs): expand cache, security, webhook, and testing guidance`

### H17 — Web performance coverage and expansions

**Goal:** Complete remaining performance coverage and polish.
**Report references:** WP-16, WP-17, WP-20, WP-22 (Medium/Low); missing topics 5–10.
**Files:** `loading-and-lcp.md`, `runtime-resources-and-third-parties.md`, `interactivity-and-inp.md`, `visual-stability-and-cls.md`, `measurement-and-budgets.md`, `SKILL.md`, `docs/research/web-performance.md`, `README.md` (if adding an optional reference).

**Work items**

- WP-16/WP-17/WP-20: add iframe INP/CrUX caveats, Navigation/Resource Timing observers with disconnect cleanup, bfcache eligibility/`pageshow` persisted handling/restore dedupe.
- Missing topics 5–10 expansions: measurement/budgets (Lighthouse CI budget/assert example with throttle assumptions, RUM sampling/alerting, A/B/statistics pitfalls), interactivity (passive listeners, `scheduler.postTask`, Web Workers), visual stability (CLS attribution/bfcache detail), loading/LCP (LCP candidate exclusions, sync head scripts/render-blocking CSS), runtime/resources (consent/CMP/facades/third-party LoAF/`stale-while-revalidate`/`Vary`), optional DevTools/Lighthouse workflow folded into measurement/budgets unless cap requires a split.
- WP-22: add description keywords (CrUX, PSI, Lighthouse, web-vitals, TTFB, FCP, bfcache, preload) and router rows for new refs.
- Dedupe resource-hint prose; update H01 baseline entries; update README only if a new reference is added.

**Acceptance / validation**

- Strict TS examples; budgets pass (new refs ≤ 8,800; touched ≤ 9,500); `npx tsx scripts/validate-skills.ts skills/web-performance`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `feat(web-performance): expand diagnostics, bfcache, and budget guidance`

### H18 — Redux Toolkit coverage and new references

**Goal:** Add migration, persistence, middleware/DevTools, large-store guidance, and remaining correctness/naming fixes.
**Report references:** Redux F-08, F-10, F-12–F-15, F-17–F-20; missing topics 1–8 (F-16 source labels assigned H22a).
**Files:** new `skills/redux-toolkit/references/migration.md`, `persistence-and-state-versioning.md`, `middleware-and-devtools.md`, `large-store-architecture.md`; expand `async-and-side-effects.md`, `selectors-and-entities.md`, `testing.md`, `ssr-and-nextjs.md`, `store-and-slices.md`, `react-integration.md`; `skills/redux-toolkit/SKILL.md`, `docs/research/redux-toolkit.md`, `README.md`.

**Work items**

- F-08: add `combineSlices` lazy-slice example with `LazyLoadedSlices` augmentation + `injectInto`/`inject`, optional root keys/selector proxy/overrideExisting caution.
- F-10: add `migration.md` (RTK 2.x / React Redux 9 / Redux 5 / Immer 11 / Reselect 5 upgrade path, codemods `@reduxjs/rtk-codemods`, TS 5.4 floor, 2.14–2.17 feature gates) + route row.
- F-12: expand `testing.md` listener/abort/entity-adapter tests, `afterEach` mock cleanup, fresh listener middleware per test.
- F-13: `ssr-and-nextjs.md` provider `useState(() => makeStore(...))` and `key={resourceId}` resets.
- F-14: add `persistence-and-state-versioning.md` (rehydration validation, version/`migrate`, storage errors/quota/security, secrets/PII exclusion, debounced writes cleanup).
- F-15: naming/path fixes: relocate provider per component-folder convention or document; add path comments/import fixes for Redux test and component examples.
- F-17/F-18/F-19: document `selectByIds` memoization on `ids` reference, `removeMany({ where })` `===`/empty no-op/`RemoveManyFilter<T>`; explain `Partial<RootState>` is top-level only; memoize `useCartActions` callbacks/object, dedupe `selectCartItems`, document type-only selector cycle.
- F-20: add `createAsyncThunk` `condition`, `dispatchConditionRejection`, `idGenerator`/`nanoid`, typed `extra`/`extraArgument` example.
- Add `middleware-and-devtools.md` (middleware order/Tuple/prepend/concat, extraArgument, listener onError/unsubscribe, DevTools/sanitizers, tuned checks) and `large-store-architecture.md` (feature folders, slice boundaries, lazy injection, normalization, undo/redo).
- Expand `async-and-side-effects.md` (`condition`/`dispatchConditionRejection`, abort-aware reducers, fork/take/error handling, decision table), `selectors-and-entities.md` (Reselect 5 semantics/memoize options/`withTypes`, entity edge notes), `store-and-slices.md` (combineSlices/partial-state).
- Fix source labels in `testing.md`/`react-integration.md` (F-16) in H22a; add source URLs in this same commit for new claims/references, including Redux missing sources (`migrating-rtk-2`, `react.dev/reference/react/useState`); update `docs/research/redux-toolkit.md` in this commit (404 SSR URL removal, Draft/Patch precision, 2.14–2.17 capabilities); update README count and H01 baseline entries.

**Acceptance / validation**

- Strict TS + Vitest temp workspace; new/split refs ≤ 8,800 target; `ssr-and-nextjs.md` (8,107) kept ≤ 8,800 by trimming in place (no new file planned), other near-target refs tracked; all touched files ≤ 9,500; README updated; research updated.
- `npx tsx scripts/validate-skills.ts skills/redux-toolkit`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `feat(redux-toolkit): add migration, persistence, middleware, and architecture guidance`

### H19 — RTK Query coverage and new references

**Goal:** Cover 2.14–2.17 APIs, infinite queries, custom base queries/retry refinements, and code splitting.
**Report references:** RTK Query F8–F11, F17–F19; missing topics 1–7.
**Files:** new `skills/rtk-query/references/infinite-queries-and-pagination.md`, `custom-base-queries-and-retry.md`, `code-splitting-and-multi-api.md`; expand `cache-and-request-lifecycle.md`, `endpoints-and-base-queries.md`, `testing.md`, `framework-integration.md`, `mutations-and-optimistic-updates.md`; `skills/rtk-query/SKILL.md`, `docs/research/rtk-query.md`, `README.md`.

**Work items**

- F8: add 2.14–2.16 APIs (`selectEntriesForEndpoint`, `selectAllQueryEntries`, `retainFor`, function `pollingInterval`, `skipPollingIfUnfocused`, `getRunningQuery`, `getMiddlewareState`, `isSubscribed`, `invalidationBehavior`, `startReason`) and correct cache-entry selector naming.
- F9: add infinite queries (`builder.infiniteQuery`, `infiniteQueryOptions`, hooks fields/methods, initiate direction/param, sequential refetch/eviction, index pagination `PARTIAL-LIST`, post-mutation consistency) + `usage/infinite-queries` source.
- F10: add Standard Schema validation (`responseSchema`, `rawResponseSchema`, `argSchema`, `errorResponseSchema`, `rawErrorResponseSchema`, `metaSchema`, `catchSchemaFailure`, `onSchemaFailure`, `skipSchemaValidation`, `NamedSchemaError`) with example.
- F11: add code splitting/multi-API (`injectEndpoints`, `overrideExisting`, `enhanceEndpoints`, distinct `reducerPath`, multi-API middleware, `ApiProvider` scope).
- F17: expand testing (MSW primary, invalidation/rollback/streaming/abort/error examples, fake timers/userEvent, `renderWithProviders`, `setupListeners` cleanup).
- F18: hooks/invalidation (`usePrefetch`, `useLazyQuery`/`preferCacheValue`/`reset`, `skipToken`, `useQueryState`/`useQuerySubscription`, `isFetching`/`currentData`, mutation `fixedCacheKey`/`selectFromResult`, `api.util.invalidateTags`, `PARTIAL-LIST`, `invalidationBehavior`).
- F19: router/description nits, README count, `removeQueryData`/`upsertQueryData`/`Patch` details.
- Add `custom-base-queries-and-retry.md` detail beyond H10 (queryFn bypass, auth mutex per-store, tests), SSR/ownership refinements, Server Action coordination; add source URLs in this commit; update `docs/research/rtk-query.md` (retry, Standard Schema, code splitting, infinite-query shape, 2.15 APIs, sanitizer semantics); update H01 baseline entries.

**Acceptance / validation**

- Strict TS + Vitest examples pass; new/split refs ≤ 8,800 target; touched files ≤ 9,500; README/research updated; new refs routed.
- `npx tsx scripts/validate-skills.ts skills/rtk-query`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `feat(rtk-query): add infinite query, retry, and code-splitting guidance`

### H20 — Tailwind CSS coverage and new references

**Goal:** Complete v4.3 coverage and split overloaded variant reference.
**Report references:** Tailwind F5–F7, F12–F18, F21–F24; missing topics 2–7.
**Files:** new `cascade-and-layers.md`, `forms-and-controls.md`; split `responsive-and-variants.md` → `responsive-and-containers.md` + `variants-and-states.md`; expand `theme-and-tokens.md`, `composition-and-maintainability.md`, `accessible-styling.md`, `build-and-output.md`, `SKILL.md`, `README.md`; optional `plugin-and-directive-reference.md` (add trigger: content exceeds 8,800 or plugin/directive scope > cap).

**Work items**

- F5: expand theme namespaces (`--text-*`, tracking/leading, shadows/blur/ease/animate/keyframes, `--default-*`, spacing function/`--alpha()`, `--*: initial`, `@theme static`), `@keyframes` in `@theme`.
- F6: add full variant catalog (`not-*`, `in-*`, `starting`, `details-content`, `inert`, `forced-colors`, `print`, pointer, RTL, `nth-*`, `*`/`**`, named group/peer, `group-has-*`) and breakpoint/container ranges/arbitrary/named containers; split responsive/variants into two references.
- F7: add v4 accessibility mechanics (`outline-hidden`, `forced-colors:`/`not-forced-colors:` variants, `inert:`, `not-sr-only`, named `aria-*` boolean set; replace hand-written forced-colors block).
- F12: add dark mode/`@custom-variant`/runtime token theming/`color-scheme` route row/description.
- F13: add tailwind-merge/`clsx`/CVA example with `className` passthrough/conflict resolution.
- F14: add forms/controls variants (`user-invalid`, `user-valid`, `invalid`, `autofill`, `placeholder-shown`, `file:`, `accent-*`, `caret-*`, `field-sizing-content`, `color-scheme`).
- F15: add range/arbitrary breakpoint and container examples, named containers (`@container/main`, `@sm/main`).
- F16: rename built-in `tab-*` `@utility` example to `indent-*`/`gutter-*`; add static/negative/modifier examples; clarify bare vs arbitrary value types.
- F17: split `responsive-and-variants.md` into `responsive-and-containers.md` + `variants-and-states.md` (one concern per file).
- F18: add `cascade-and-layers.md` (layer order, preflight/subpath imports, `@layer base`, specificity/`!`, `@apply`/CSS Modules) and `forms-and-controls.md`.
- F21/F22/F23/F24: fix container-size block size, checkbox peer, `@variant` semantics, anti-pattern fence label, component paths/ReactNode, accessible-styling scope wording; dedupe scanning/safelist ownership and route rows.
- Fix sources (F19/F20) in H22a; add source URLs in this same commit for new claims/references (including v4.3.5 source/theme/upgrade docs as needed); update README count and H01 baseline entries.

**Acceptance / validation**

- Tailwind 4.3.5 compile fixture + strict TS pass; new/split refs ≤ 8,800 target; touched files ≤ 9,500; README count updated; new/split refs routed.
- `npx tsx scripts/validate-skills.ts skills/tailwind-css`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `feat(tailwind-css): complete v4.3 theme, variant, cascade, and forms guidance`

### H21 — Debugging coverage and new references

**Goal:** Close remaining debugging coverage gaps and polish scope.
**Report references:** DBG-04, DBG-15–DBG-17, DBG-19, DBG-23–DBG-24; missing topics 1–7.
**Files:** `skills/debugging/references/investigation-workflow.md`, `browser-and-network.md`, `production-debugging.md`, `memory-and-leaks.md`, `nextjs-debugging.md`, `react-debugging.md`, `skills/debugging/SKILL.md`, `README.md`; optional `test-flakiness.md`, `cleanup-testing.md` (trigger: content exceeds 8,800 chars/500 lines).

**Work items**

- DBG-04/DBG-15: add `git bisect`/`bisect run`, feature flags/kill switches, experiment log, incident timeline, flake triage; add fail-before/pass-after Vitest + Testing Library and Playwright/`instant()` regression-test examples.
- DBG-16: add CPU profiling (Performance Main flame chart/Call tree/Bottom-up/Event log, `console.profile()`/`profileEnd()`) and event-handler breakpoints (Sources/XHR/fetch/DOM), WebSocket/EventStream panes, throttling presets, mobile/Safari/remote inspection (missing topic 7), symptom→tool decision table.
- DBG-17: add description keywords (hydration, Strict Mode, error boundaries, source maps, heap snapshot, CPU profile, flaky tests, git bisect) and route rows (server/RSC/hydration).
- DBG-19: Chrome naming ("Allocations on timeline", "Collect garbage") and Detached elements profile; missing topic 5 memory polish (cleanup test, `getEventListeners()`/`queryObjects()`).
- Missing topic 4 production hardening: extend `production-debugging.md` with DevTools/MCP supply-chain caution (pinned official tools, clean profile), real-device capture, and incident response/evidence handling (DBG-13 source-map flags are in H12; DBG-02 redaction tests are in H05).
- DBG-23/DBG-24: fix remaining dangling reference/source entries in H22a; trim duplicated React implementation guidance and name owning skills; hydration consolidation is completed in H12.
- Update H01 baseline entries and README only if adding optional references.

**Acceptance / validation**

- Strict TS examples; budgets pass (new refs ≤ 8,800; touched ≤ 9,500); `npx tsx scripts/validate-skills.ts skills/debugging`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `feat(debugging): add profiling, bisect, flake, and memory workflows`

### H22a — Sources and research corrections

**Goal:** Bring all evidence, source lists, and research notes in line with the hardening changes.
**Report references:** §2.5; all per-skill Source audits; research contradictions/drift (§2.8).
**Files:** all `skills/*/references/*.md` Sources sections needing fixes; `docs/research/*.md` (remaining corrections); `docs/research/index.md`; `scripts/validate-skills.ts`, `tests/validate-skills.test.ts`, `docs/authoring.md` (only if the Firefox or other source-allowlist change requires updating allowlist/tests/docs).

**Work items**

- Apply remaining source-audit fixes: canonical URLs/anchors, broken Tailwind anchor/v3 redirect, Firefox URL (use allowlisted `firefox-source-docs.mozilla.org` or add `source.firefox.dev` to allowlist/tests/docs in this commit's Files), `useEffect` anchor, MDN canonical redirects, duplicate sources, mislabeled Redux (F-16) and RTK Query sources, missing React/Next/Redux/RTK/web-vitals/CrUX/APG/Understanding/WAI sources not added by owning tasks (including Redux `migrating-rtk-2` and `react.dev/reference/react/useState`), research-only 404 removal/correction, source date updates.
- Update `docs/research/` contradictions not already handled in owning tasks (CLS in H08, React in H03/H15, Redux in H18, RTK Query in H19, debugging labels in H12); update `docs/research/index.md` stale status/open items.
- Confirm WHATWG HTML allowlist additions (H01) and package-evidence policy (unpkg audit-only vs npmjs/official GitHub citations) are reflected in source lists and validator tests.
- Ensure every Sources link is primary/allowlisted or explicitly `Supplemental:`-prefixed per H13's rule; run static validation and scheduled `--check-links` when available.

**Acceptance / validation**

- `npm run validate:docs`, `npx tsx scripts/validate-skills.ts --require-all --isolation`, `npm test`, `npm run verify:examples`, `npm run validate:all`; no broken anchors/redirects remain in static checks (network check run if available).
- Suggested commit: `docs(research): reconcile hardening source and research corrections`

### H22b — Docs, contract, ownership matrix, README reconciliation

**Goal:** Keep normative docs and catalog metadata consistent with all hardening changes.
**Report references:** §2.6–2.7; PR/README/research drift; ownership matrix/authoring updates.
**Files:** `docs/authoring.md`, `docs/skill-architecture.md`, `README.md`, `docs/index.md` (if needed), `.plan/PLAN.md` (coverage map/pointer only; task rows registered in H00).

**Work items**

- Update `docs/authoring.md`: path labels/snippet markers, 8,800 working target, https/GitHub allowlist, source canonical/access/primary-vs-supplemental rules, cleanup enforcement, concrete upgrade-path requirement, YAML schema, DOM-lib cast exception note, harness commands.
- Reconcile `docs/skill-architecture.md` companion rows with each skill's `## Scope and fallback` section and update the dependency-direction Mermaid graph/notes (not just the accessibility row): decide whether the matrix lists cross-cutting companions only or all optional handoffs, document it, and align all rows (React, Next.js, Redux Toolkit, RTK Query, Tailwind CSS, Debugging, Accessibility).
- Clarify ownership-boundary notes (React memory-safety vs RTK/Next; RTK Query SSR vs Redux Toolkit; debugging vs React; Tailwind vs accessibility).
- Verify `README.md` reference counts/catalog/use cases match the final file layout (all tasks update their own counts; H22b performs the final audit); update `docs/index.md` if navigation changed.
- Update H22b's own status row and any hardening coverage/pointer note in `.plan/PLAN.md`; do not edit other task rows (each task updates its own row per §2).

**Acceptance / validation**

- `npm run validate:docs`, `npm run lint:md`, `npm run format:check`, `npm run validate:all`; README counts match `find skills -path '*/references/*.md'`; docs links resolve.
- Suggested commit: `docs(contract): align authoring, ownership, and catalog docs`

## 6. Phase 2 — Final verification (H23)

### H23 — Final verification and release gate

**Goal:** Prove the hardening is complete and consistent before handing back to PR review.
**Report references:** all findings; §1.2 scorecard; §2.1–2.8 acceptance criteria.
**Files:** `.plan/SKILLS-HARDENING-CLOSURE.md` (new), `.plan/SKILLS-HARDENING-PLAN.md`, `.plan/PLAN.md`.

**Work items**

- Produce a **complete per-finding closure matrix** in `.plan/SKILLS-HARDENING-CLOSURE.md` covering every report finding ID (React F1–F25, Next.js F1–F26, A11Y-01–23, WP-01–22, Redux F-01–F20, RTK Query F1–F19, Tailwind F1–F24, DBG-01–24): ID → status (Fixed / Deferred with rationale) → task/commit reference → verification evidence. Programmatically cross-check the matrix against report IDs; zero missing IDs. Every Critical/High must be Fixed; every Medium/Low Fixed or explicitly deferred with rationale.
- Confirm the report's missing-topics lists, Source audits, cross-cutting V1–V12/C1–C10, and §2.1–2.8 items are represented in the closure matrix/tasks.
- Confirm H01 baseline is empty and removed; `npm run verify:examples` (strict/empty-baseline mode) passes and covers all runnable fences plus Tier 3 tests (SSR hydrate smoke, streaming cleanup, polling/retry timers, axe tag-set assertion, regression fixtures).
- Run full suite: `npm test`, `npm run typecheck`, `npx tsx scripts/validate-skills.ts --require-all`, `npx tsx scripts/validate-skills.ts --require-all --isolation`, `npm run validate:docs`, `npm run lint:md`, `npm run format:check`, `npm run verify:examples`.
- Re-run representative temp-workspace checks for React (tsc/Vitest/ESLint), Next.js (build), Redux/RTK Query (tsc/Vitest/SSR smoke), Tailwind (compile), and axe tag assertion; ensure `npm ci` passes from the committed lockfile.
- Recompute PR #1 metadata with `git diff --numstat origin/main...HEAD` for H00–H22b (or H00–H23 after the H23 commit if updating PR post-commit) including insertions and deletions, and prepare the updated PR body/narrative; update PR only if the user asks to push/update. State which range the stats cover. Do not push unless asked.
- Verify H00–H22b rows are Complete in both `.plan/PLAN.md` and this plan, and backfill prior commit references; mark H23's own row Complete (no self-hash; record the H23 commit hash in the final response or a subsequent follow-up). Prepare reviewer guide.
- Verify repository hygiene: `.agents/skills/`, `.claude/skills`, `skills-lock.json` untouched; no secrets; only declared files changed; `git status` clean after commit; conventional commit messages.

**Acceptance / validation**

- All commands exit 0; closure matrix file exists with zero missing IDs and zero open Critical/High; all Medium/Low statuses are Fixed or explicitly deferred with rationale; baseline empty; README/research/docs reconciled; H00–H22b status rows Complete; H23 row marked Complete after its commit; PR stats range stated.
- Suggested commit: `docs(plan): mark skills hardening complete with verification evidence`

## 7. Traceability matrix (report findings → tasks)

All 183 finding IDs are covered below. F-16 (Redux source labels) is a source-only fix assigned to H22a. H23 verifies a per-ID closure matrix against the report.

| Skill | Critical / High findings | Tasks | Medium / Low coverage tasks |
| --- | --- | --- | --- |
| React | F1 → H03; F2–F9 → H03 | H03, H05 (F20) | F10, F13, F16 → H03; F11–F12, F14–F15, F17–F19, F21–F25 → H15; sources/README → H15/H22a/H22b |
| Next.js | F1–F4 → H04 | H04, H05 | F5–F7, F12–F15 → H04; F8–F11, F16–F17 → H05; F18–F26 → H16; sources/README → H16/H22a/H22b |
| Accessibility | A11Y-01–03 → H07; A11Y-04–08 → H06 | H06, H07 | A11Y-09–18, 20–22 → H06; A11Y-19, 23 → H07; sources/README → H06/H07/H22a/H22b |
| Web Performance | WP-01 → H08; WP-02–08 → H08 | H08 | WP-09–15, 18–19 → H08; WP-16–17, 20, 22 → H17; WP-21 → H22a; README → H08/H17 |
| Redux Toolkit | F-01–F-04 → H09 | H09 | F-05–F-07, F-09, F-11 → H09; F-08, F-10, F-12–F-15, F-17–F-20 → H18; F-16 → H22a; README → H18 |
| RTK Query | F1 → H02; F2–F7 → H10 | H02, H10 | F12–F16 → H10; F8–F11, F17–F19 → H19; sources/README → H19/H22a |
| Tailwind CSS | F1–F4 → H11 | H11 | F8–F11 → H11; F5–F7, F12–F18, F21–F24 → H20; F19–F20 → H22a; README → H11/H20 |
| Debugging | DBG-01 → H02; DBG-02 → H05; DBG-03 → H12 | H02, H05, H12 | DBG-05–11, 13–14, 18, 20–22 → H12; DBG-04, 15–17, 19, 23–24 → H21; DBG-12 → H02; code-example issues → H12/H21; sources → H22a |
| Cross-cutting | §2.1–2.4 → H01, H13, H14; §2.2 splits → H03/H04/H05/H07/H10/H11/H15/H20; §2.5–2.8 → H22a/H22b | H01, H13, H14, H22a, H22b | §2.2 budget report → H13/H14; §2.7 governance → H00/H23; PR metadata → H23 |

### Missing-topics mapping (report numbered lists → tasks)

| Skill | Missing topics items | Where covered |
| --- | --- | --- |
| React | 1–11 | Item 1 split → H03; items 2–11 → H15 (security/CSP, compiler, custom hooks, transitions/fragment split, testing, forms, error handling, memory safety, hooks trim, router gaps); details enumerated in H15 work items |
| Next.js | 1–10 | Item 1 cache split → H04; item 2 security split → H05; items 3, 5–10 → H16; item 4 streaming ref → H16; details enumerated in H16 work items |
| Accessibility | 1–7 | Items 1–3 → H07 (media, semantics split, pointer/touch); item 4 aria/widgets extensions → H06; item 5 keyboard/focus → H07; item 6 perception/motion → H06; item 7 testing/conformance → H06 (axe/interaction scans) and H07 (WCAG-EM/ACR/AT matrix) |
| Web Performance | 1–10 | Items 1–4 → H08; items 5–10 → H17 |
| Redux Toolkit | 1–8 | Items 1–4 new refs, items 5–8 expansions → H18 (plus H09 fixes) |
| RTK Query | 1–7 | Items 1–3 splits/new refs, items 4–7 expansions → H10/H19 |
| Tailwind CSS | 1–7 | Item 1 migration → H11; items 2–7 → H20 |
| Debugging | 1–7 | Items 1, 6 → H12; item 4 → H21 (with source-map flags in H12 and redaction tests in H05); items 2–3, 5, 7 → H21 |

## 8. Validation playbook

Run after every task (minimum) and at H23 (full):

```bash
npx tsx scripts/validate-skills.ts skills/<name>     # targeted contract check
npm test                                             # validator + harness unit tests
npm run typecheck                                    # strict tsc over scripts/tests
npm run validate:all                                 # typecheck, docs, strict skills, isolation, markdownlint, prettier
npm run verify:examples                              # separate harness script (H01/H13); strict/empty baseline at H23
npm run lint:md && npm run format:check              # included in validate:all
```

Task-specific verification (record versions/commands/outcomes in commit body):

- **React/Redux/RTK Query/Debugging TS snippets:** temp workspace with pinned React 19.3.1, RTK 2.17.0, React Redux 9.3.3, TypeScript 7.1.2, Vitest 5.1.2, Testing Library 16.3.3; `tsc --noEmit`, relevant Vitest tests, ESLint where applicable; delete temp workspace.
- **Next.js examples:** temp scaffold with Next 16.5.3, React 19.3.1, TypeScript 7.1.2; `next build` / `next typegen` where route props are used; delete temp workspace.
- **Tailwind examples:** compile with `tailwindcss` 4.3.5 + `@tailwindcss/postcss` 4.3.5 (or Turbopack fixture); assert emitted classes; delete temp workspace.
- **Accessibility:** verify against W3C/APG/axe-core 4.14.1; the harness asserts the axe tag set includes `wcag21a`/`wcag21aa`; keep cleanup in examples.
- **Sources:** fetch/verify canonical URLs and anchors; record access dates; update matching research files in the same commit; network link check runs scheduled/non-blocking until H22a repairs.

## 9. Risks and rollback

- **Risk:** splitting references breaks routing/counts. **Mitigation:** update `SKILL.md` route table, README count (same commit per execution rules), and run validator/isolation.
- **Risk:** adding validator rules blocks unrelated work. **Mitigation:** H01 baseline ratchet; each task removes its own entries; H23 requires empty baseline; V6 network checks scheduled/non-blocking until repairs.
- **Risk:** source web changes/redirects make link checks flaky. **Mitigation:** static source checks in PR CI; network `--check-links` scheduled with failure tolerance; record dates; final sweep in H22a.
- **Risk:** near-cap files fail validation mid-task. **Mitigation:** explicit split/trim prerequisites in H03/H04/H05/H10/H15/H16/H20; 8,800 target report in H13/H14; hard cap never raised.
- **Risk:** scope creep into skill redesign. **Mitigation:** tasks map to report IDs; new topics only as listed in the report’s missing-topics inventory; no unrelated refactors.
- **Rollback:** documentation/tooling only; each task is one independently revertable commit; no production runtime code or production dependencies (the only dependency addition is the YAML parser devDependency + root lockfile in H01). Revert in reverse task order if needed; never amend/rebase/force-push/push without request.
- **Risk:** governance drift if `.plan/PLAN.md` rows are not updated. **Mitigation:** H00 registers rows and execution rules require per-task updates; H23 verifies H00–H22b rows Complete.

## 10. Open decisions / resolved assumptions

1. **Adopted:** 8,800-character working target (hard cap remains 9,500); adjust only by an explicit plan revision. H13/H14 report files above target.
2. **Adopted:** use the report’s proposed reference names as starting points; adjust names only if routing clarity improves (document in the task commit and README).
3. **Adopted:** hardening lands as commits on `feat/frontend-skills-hardening` (stacked on PR #1 branch); no push without explicit request.
4. **Resolved:** harness npm script is `npm run verify:examples` (separate from `validate:all`); H14 runs it as its own CI step.
5. **Resolved:** README reference counts/catalog are updated in the same commit as each add/remove/split; H22b performs the final audit.
6. **Resolved:** H00 adds H00–H23 rows to `.plan/PLAN.md` and updates `AGENTS.md`/`CLAUDE.md` pointers; every task updates its status row in both `.plan/PLAN.md` and this plan.
7. **Resolved:** source URLs added in the same commit as new claims; research corrections updated in the same commit; network link check is scheduled/non-blocking until H22a.
8. **Resolved:** dependency changes (H01 YAML parser) include the root `package-lock.json` in the declared `Files` list and verify `npm ci`.

## 11. Review remediation log (plan revision 2026-12-30)

Independent review findings addressed in this revision:

| Review item | Severity | Resolution in this plan |
| --- | --- | --- |
| Critical 1: A11Y-02 keyboard shortcuts (2.1.4) + missing-topic 5 items omitted from work items | Critical | H07 now explicitly covers 2.1.4 shortcuts, hidden/`inert`/`aria-hidden` matrix, `scrollable-region-focusable`, non-modal `popover`, route focus/title + duplicate-announcer check, and a per-criterion coverage checklist; H06/H07 list all 19 missing criteria. |
| Critical 2: Findings claimed by ranges but without explicit work items/files (`ToastPortal` F13, F17/F18/F22/F24/F23, WP-12, Redux F-17–F-19/F-15/F-19, Tailwind F7/F16/F24, Next F22, `state-debugging.md:62-83`, hydration consolidation) | Critical | H03 adds F13 + `components-and-state.md`; H03/H15/H08/H18/H20/H16/H12 add explicit work items and Files; H12 adds `state-debugging.md` + hydration consolidation in `react-debugging.md`; H23 requires a per-ID closure matrix for all 183 IDs; traceability matrix rewritten with exact ranges/assignments (F-16 → H22a). |
| Critical 3: Governance vs `.plan/PLAN.md`/`AGENTS.md` progress rules; no self-hash handling | Critical | Added H00 to register H00–H23 rows in `.plan/PLAN.md` and update AGENTS/CLAUDE pointers; execution rules require per-task status updates in both plans; H23 records prior hashes only (no self-hash). |
| Critical 4: H03 budget acceptance unachievable; near-cap files edited without trim/split prerequisites; no 8,800 reporting | Critical | Execution rules add the >8,800 trim/split-before-edit rule; H03 adds split/trim prerequisites for `rendering-and-transitions.md` and scopes acceptance to new/split files ≤ 8,800 and touched files ≤ 9,500; H04 trims `SKILL.md`; H05 trims `server-actions-and-forms.md`/`server-components-and-functions.md`; H10 trims/splits `framework-integration.md`; H15 trims/splits `memory-safety.md`/`hooks-and-effects.md`; H13/H14 add 8,800 target reporting. |
| Critical 5: YAML parser dependency requires `package-lock.json`; lockfile not in H01 Files | Critical | H01 Files add `package-lock.json`; execution rule requires root lockfile regeneration + `npm ci`; H01 acceptance verifies `npm ci`; temporary-workspace lockfile rule clarified. |
| Important 6: Traceability/status range errors (Next Medium mislabeled High; H07/H08/H13/H17 rows; F16 mis-cited; Redux omissions; DBG-12) | Important | Status table and traceability matrix corrected; H07 drops A11Y-08; H08 includes WP-18–19; H17 limited to WP-16–17, WP-20, WP-22; H13 refs V6/V9–V12; H04 refs remove F16; DBG-12 in Medium column; per-ID mapping guidance added. |
| Important 7: README ownership conflicts with Files lists | Important | Execution rule + every reference-changing task's Files list includes `README.md`, same-commit; H22b final audit; open decision #5 resolved. |
| Important 8: Same-commit research corrections skipped in H03/H18/H19 | Important | H03 adds `docs/research/react.md`; H18 adds `docs/research/redux-toolkit.md`; H19 adds `docs/research/rtk-query.md` with specific corrections. |
| Important 9: V6 link checks before source repairs; primary/supplemental ambiguity | Important | H13 splits V6 into static offline checks + opt-in `--check-links` scheduled/non-blocking; defines primary=allowlisted host, non-allowlisted `Supplemental:`-prefixed; H14 scheduled freshness workflow. |
| Important 10: CI optional artifacts C1/C7/C9 and ambiguous C5 Node matrix | Important | H14 makes `dependabot.yml`, `freshness.yml`, actionlint/zizmor required (or documented deferral with rationale); specifies two jobs: `.nvmrc` primary + `node-version: '22.20.0'` minimum. |
| Important 11: Tier 3 tests/regression fixtures under-specified; baseline file undeclared | Important | H01 Files add `scripts/verify-examples-baseline.json`; H13 adds SSR smoke, streaming cleanup, polling/retry timer, axe tag-set assertion, and regression fixtures for every Phase-0 bug; H23 verifies strict/empty baseline. |
| Important 12: WHATWG HTML/unpkg allowlist decisions unassigned | Important | H01 V2 adds WHATWG HTML domains to docs/validator with tests and resolves package-evidence policy (unpkg audit-only; cite allowlisted npmjs/official GitHub); H22a confirms source lists. |
| Important 13: H22 multi-commit vs one-task-per-commit; hardcoded pre-hardening PR stats | Important | H22 split into H22a (sources/research) and H22b (docs/contract/ownership/README); PR stats recomputed from `git diff --numstat origin/main...HEAD` (including deletions) in H23, updated only if requested/pushed. |
| Important 14: DBG-12 second file and redaction test location undeclared | Important | H02 Files add `production-debugging.md`; H05 declares a `ts test` fence in `production-debugging.md` and H13 executes it; H05 acceptance verifies. |
| Minor items (V labels, V4 anchors, V8 read-when, streaming ref work item, optional split triggers, baseline maintenance, companion matrix, source/README scope, H14 rationale, H03/04/05 budget acceptance, H01 baseline failure policy, H22 PLAN wording) | Minor | V labels corrected (H01 V2–V5/V7–V8; H13 V6/V9–V12; path-label rule identified as Tier 1/V7 extension); V4 anchor exception documented; V8 enforces non-empty `## Read this when`; H16 adds streaming ref work item; H15/H21 optional splits have explicit >8,800/500-line triggers; execution rules require baseline maintenance in every task; H22b aligns all companion rows/Mermaid; source same-commit policy explicit; H14 rationale rule added; budget acceptance lines added; H01 baseline file allows visible known failures; H22 PLAN wording clarified. |

### Re-review remediation (2026-12-30, second pass — 0 Critical, 3 Important, 11 Minor)

| Re-review item | Severity | Resolution in this plan |
| --- | --- | --- |
| Important 1: residual near-cap/conditional-split scope gaps (`framework-integration.md`, `navigation-and-prefetching.md`, `forms-and-actions.md`/`custom-hooks.md`, `ssr-and-nextjs.md`, undeclared conditional files, 8,500-trigger rule) | Important | Execution budget rule extended to files >8,500 adding >~300 chars; H02 places full sanitizer example in `cache-and-request-lifecycle.md` (7,472) and keeps `framework-integration.md` brief with budget acceptance; H04/H16 keep `navigation-and-prefetching.md` ≤8,800 or trim/split; H15 declares `async-hooks.md` required and `forms-validation-and-optimistic.md` conditional with trim/split prerequisites for `forms-and-actions.md`/`custom-hooks.md`; H18 sets explicit `ssr-and-nextjs.md` ≤8,800 threshold; H03/H05/H15 declare conditional split files in `Files` with route/README updates; H10 commits to trimming in place into `cache-and-request-lifecycle.md`/`ssr-and-hydration.md` (no undeclared file). |
| Important 2: Debugging missing-topic 4 production hardening unassigned | Important | H21 adds `production-debugging.md` work item for DevTools/MCP supply-chain caution, real-device capture, incident response/evidence handling; missing-topics mapping corrected (item 4 → H21, with H12/H05 parts). |
| Important 3: Status-row governance wording conflicts (H22b/H23/H00) | Important | H00 notes the one-time authorized `.plan/PLAN.md` section/rule-4 addition; H22b now updates only its own row + pointer; H23 verifies/backfills H00–H22b rows and marks its own row Complete after commit (no self-hash). |
| Minor 1: revision cross-reference §12 → §11 | Minor | Fixed in header. |
| Minor 2: V1 harness not cited in H01 refs | Minor | H01 status/body now cite `§2.1 Tier 1 (V1 harness)`. |
| Minor 3: missing-topics mapping A11Y/Next rows imprecise | Minor | Accessibility row now lists items 1–7 explicitly (including item 7); Next row distinguishes item 1→H04, item 2→H05, item 4→H16, etc.; H06/H07 refs updated to missing topics 4/6 and 1–3/5/7. |
| Minor 4: H05 label `(Medium/High)` and cross-cutting split attribution | Minor | H05 corrected to `(Medium)`; traceability cross-cutting row now attributes splits to §2.2. |
| Minor 5: H14 dependabot required vs Renovate; actionlint/zizmor pinning | Minor | Files require `.github/dependabot.yml`; Renovate only documented external alternative; actionlint/zizmor pin versions inline or via a declared config/version file. |
| Minor 6: H01 V2 GitHub path policy (official repo blob/tree) | Minor | V2 now explicitly allows official-repo `releases`/`tags` and `blob`/`tree` paths for an enumerated allowlist; docs/authoring + tests updated. |
| Minor 7: H22a Firefox allowlist file scope | Minor | H22a Files now include `scripts/validate-skills.ts`, `tests/validate-skills.test.ts`, `docs/authoring.md` when needed; work allows allowlisted `firefox-source-docs.mozilla.org` or allowlist/tests update in H22a. |
| Minor 8: H22a missing Redux sources; H16/H18/H20 same-commit sources | Minor | H22a adds Redux missing sources (`migrating-rtk-2`, `react.dev/reference/react/useState`); H16/H18/H20 work items require source URLs in the same commit. |
| Minor 9: concrete upgrade-path test examples | Minor | H13 adds a validator fixture/test (or documented deferral) for required upgrade-path guidance under V11. |
| Minor 10: missing-topic detail terseness (React/H16) | Minor | H15/H16 work items now name the specific missing-topic subitems (Activity hidden-DOM/`useLayoutEffect`, FragmentInstance methods, Worker/MessagePort/WebSocket/object URL/ref-callback/cache, `alt.txt`, `waitUntil`, progressive-enhancement result shape, previous-model cache migration checklist). |
| Minor 11: H23 closure-matrix location, own row, PR stats range | Minor | H23 Files add `.plan/SKILLS-HARDENING-CLOSURE.md`; acceptance includes H23 row Complete after commit; PR stats range explicitly H00–H22b or H00–H23 stated in PR update. |
| Pass 3 — Important: H16 not updated for H05's conditional `action-validation-and-optimistic.md` split | Important | H16 Files/work items now include `action-validation-and-optimistic.md` (conditional) and validation/optimistic work is routed to the post-H05 file; H16 budget prerequisite references post-H05 layout/size instead of stale 9,386. |
| Pass 3 — Minor: unnamed conditional split targets (navigation, Redux SSR, external-store hooks) and H14 config-file scope | Minor | H04/H16 declare conditional `navigation-traps.md`; H15 declares conditional `external-store-hooks.md`; H18 commits to trimming `ssr-and-nextjs.md` in place (no new file); H14 requires inline pinning/SHA-pinned action steps (no extra config file). |
