# Skills Hardening Plan — PR #1 Findings

**Status:** Ready to execute (no tasks started)
**Plan date:** 2026-12-30
**Source report:** [SKILLS-HARDENING-REPORT.md](SKILLS-HARDENING-REPORT.md)
**Prime PR:** [#1 — docs: add eight frontend engineering Agent Skills, validation tooling, and CI](https://github.com/shiv-source/frontend-skills/pull/1)
**Stack branch:** `feat/frontend-skills-hardening` (stacked on `feat/frontend-skills-implementation` at `2eecac8`)
**Baseline to preserve:** React 19.3.1, React DOM 19.3.1, React Compiler 1.0.0, Next.js 16.5.3 App Router, Redux Toolkit 2.17.0, React Redux 9.3.3, Tailwind CSS 4.3.5, TypeScript 7.1.2 strict, WCAG 2.2 AA, WAI-ARIA 1.2, stable Core Web Vitals.

## 1. Objective

Remediate the findings in `SKILLS-HARDENING-REPORT.md` (183 findings: 6 critical, 41 high, 99 medium, 37 low) and close the cross-cutting enforcement gaps so the eight skills are accurate, runnable, type-safe, memory-safe, well-routed, and backed by authoritative sources.

**Definition of done**

1. Every Critical and High finding is fixed and verified; no finding is silently dropped (deferred items require a written rationale and an explicit status).
2. Every runnable example either compiles under strict TypeScript with the pinned baseline or is explicitly marked as a fragment/non-compiling snippet; the example-verification harness runs in CI.
3. New validator rules and tests enforce: path-label/naming conventions, route-table structure, `https` + official GitHub source allowlist, real YAML frontmatter parsing, source-date/anchor checks, deprecated-API placement, and Mermaid-only diagrams.
4. Every reference stays under the 9,500-character/500-line hard cap with a working target of **≤ 8,800 characters**; overloaded references are split, not expanded to the cap.
5. New references are routed from `SKILL.md`, have `## Read this when`, `**Version:**`, `## Sources` with primary URLs and `Accessed YYYY-MM-DD`, and pass `npm run validate:all`.
6. CI is hardened (SHA-pinned actions, `persist-credentials: false`, concurrency, timeout, minimum-Node matrix, example verification, optional workflow linting).
7. `docs/research/` contradictions, README counts, ownership matrix inconsistencies, `docs/authoring.md`, `.plan/PLAN.md` references, and PR #1 metadata are reconciled.
8. `npm test`, `npm run typecheck`, `npm run validate:all`, and `npm run verify:examples` pass; `.agents/skills/`, `.claude/skills`, and `skills-lock.json` remain untouched; no secrets or unrelated files are committed.

## 2. Execution rules

- **Branch/stack:** work on `feat/frontend-skills-hardening` (based on `feat/frontend-skills-implementation`). Do not push, amend, rebase, or force-push unless the user explicitly asks. If a task becomes large, create a child stack branch from the last completed task commit and record it here.
- **One task per commit:** use the suggested Conventional Commit message, add a short body with the report IDs addressed, and append a validation block (commands, pinned versions checked, outcomes). Stage declared files explicitly; never `git add -A`.
- **Sequencing matters:** H01 first (build the verification harness so fixes are checked mechanically), then H02 (highest-risk security correction), then Phase 0 blockers; run the per-skill splits **before** editing near-cap files.
- **Harness baseline:** H01 introduces path-label/snippet rules with a checked-in baseline for existing unlabeled fences. Each skill task removes its own baseline entries; H23 requires the baseline to be empty and removes it. Never weaken a rule to make a task pass.
- **Budget discipline:** never raise the 9,500 cap. Prefer a split into a new focused reference and update `SKILL.md` routing and README counts. Target ≤ 8,800 chars per reference.
- **Type/memory safety bar:** strict TypeScript, no `any`, external input `unknown` + validation, explicit return types for hooks/helpers, cleanup for every acquired resource, AbortController for client-started cancellation, no secrets/PII in props/state/cache/logs.
- **Naming conventions:** `components/<kebab>/<Pascal>.tsx`, `pages/<route>/<Page>.tsx`, `hooks/useName.ts`, `features/<feature>/...`, camelCase `.ts` modules, Next.js framework files lowercase, route-local `_components/<Name>.tsx`; `store/hooks.ts` is the documented typed-binding exception.
- **Source policy:** primary sources only for skill claims (official docs, release notes, W3C/WHATWG, npm); use `https`; verify links and anchors; record `Accessed YYYY-MM-DD`; update matching `docs/research/` files in the same commit when official sources contradict them.
- **No cross-skill links** inside skills; optional handoffs name the companion skill and include a self-contained fallback floor.
- **Do not edit** vendored `.agents/skills/`, `.claude/skills`, `skills-lock.json`, or `docs/research/` for formatting-only reasons. `.plan/` is excluded from lint/format.

## 3. Task status overview

| Task | Phase | Scope | Report references | Status |
| --- | --- | --- | --- | --- |
| H01 | 0 | Example verification harness + static validator rules | §2.1, V1–V5, V7–V8 | Pending |
| H02 | 0 | Cross-skill DevTools sanitizer correction + redaction | RTK Query F1; DBG-01, DBG-12 | Pending |
| H03 | 0 | React correctness blockers + `dom-and-ssr` split | React F1–F10, F16 | Pending |
| H04 | 0 | Next.js example correctness + cache split | Next.js F1–F7, F12–F15 | Pending |
| H05 | 0 | Security hardening (Next.js, React, Debugging) | Next F8–F11, F16–F17; React F20; DBG-02 | Pending |
| H06 | 0 | Accessibility normative/APG corrections | A11Y-04–18, 20–22 | Pending |
| H07 | 0 | Accessibility coverage + new references | A11Y-01–03, 08, 19, 23; missing topics 1–3, 5–6 | Pending |
| H08 | 0 | Web performance correctness + measurement references | WP-01–15; missing topics 1–4 | Pending |
| H09 | 0 | Redux Toolkit correctness + SSR isolation | Redux F-01–F-07, F-09, F-11 | Pending |
| H10 | 0 | RTK Query correctness + runtime examples | RTK Query F2–F7, F12–F16 | Pending |
| H11 | 0 | Tailwind correctness + v3 migration reference | Tailwind F1–F4, F8–F11 | Pending |
| H12 | 0 | Debugging correctness + Next.js server debugging | DBG-03, 05–11, 13–14, 18, 20–22 | Pending |
| H13 | 1 | Validator completion + harness Tier 2/3 | V5–V6, V9–V12, §2.1 Tier 2/3 | Pending |
| H14 | 1 | CI hardening | C1–C10 | Pending |
| H15 | 1 | React coverage + new references | React F11–F15, F17–F19, F21–F25; missing topics 2–11 | Pending |
| H16 | 1 | Next.js coverage + new references | Next F18–F26; missing topics 3–10 | Pending |
| H17 | 1 | Web performance coverage/expansions | WP-16–20, WP-22; missing topics 5–10 | Pending |
| H18 | 1 | Redux Toolkit coverage + new references | Redux F-08, F-10, F-12–F-16, F-20; missing topics 1–8 | Pending |
| H19 | 1 | RTK Query coverage + new references | RTK Query F8–F11, F17–F19; missing topics 1–7 | Pending |
| H20 | 1 | Tailwind coverage + new references | Tailwind F5–F7, F12–F18, F21–F24; missing topics 2–7 | Pending |
| H21 | 1 | Debugging coverage + new references | DBG-04, 15–17, 19, 23–24; missing topics 1–7 | Pending |
| H22 | 1 | Sources, research, docs, README, PR reconciliation | §2.5–2.8, all Source audits, README/PR drift | Pending |
| H23 | 2 | Final verification and release gate | All tasks | Pending |

## 4. Phase 0 — Foundation and blockers (H01–H12)

### H01 — Example verification harness + static validator rules

**Goal:** Make example failures and convention drift mechanically catchable before fixing content.
**Report references:** §2.1 (Tier 1), §2.3 V1–V5/V7–V8.
**Files:** `scripts/verify-examples.ts` (new), `scripts/validate-skills.ts`, `tests/validate-skills.test.ts`, `tests/verify-examples.test.ts` (new), `package.json`, `docs/authoring.md`.

**Work items**

- Add `npm run verify:examples`: extract `ts`/`tsx` fences (skipping `anti-pattern`/`migration`/`fragment`/`text`), assemble path-labeled multi-file examples in a temp dir, and run strict `tsc --noEmit` with the pinned versions. Keep all temp files outside the repo and clean up.
- Add validator rules:
  - V1: path comment (`// ...tsx`) or explicit `fragment` marker on every TS/TSX fence, with a checked-in baseline for existing unlabeled fences.
  - V2: primary source URLs must use `https`; restrict GitHub release/tag URLs to official project repositories (allowlist derived from tracked package repos or explicit list).
  - V3: required sections must be non-empty, in order, and `**Version:**` appears before the first required section.
  - V4: `## Route the task` table rows must contain task text and one or two reference links; every reference is routed exactly once; no relative links outside the route table.
  - V5: replace the hand-rolled frontmatter parser with a real YAML parser (duplicate-key errors, proper block scalars/lists/maps); validate against the Agent Skills schema.
  - V7: path-labeled `.tsx`/`.ts` fences must follow naming conventions (`components/<kebab>/<Pascal>.tsx`, `pages/<route>/<Page>.tsx`, `hooks/useName.ts`, camelCase `.ts`, Next.js lowercase framework files, route-local `_components/<Name>.tsx`, `store/hooks.ts` exception).
  - V8: deprecated-API mentions inside code fences must carry `anti-pattern`/`migration` info strings; reject ASCII-art/diagram patterns outside Mermaid fences; flag generic headings (`Notes`, `Misc`).
- Add unit tests for every new rule (pass and fail fixtures) and document the harness/rule additions in `docs/authoring.md`.

**Acceptance / validation**

- `npm test` passes with new tests; `npm run verify:examples` runs and reports the current baseline (failures not yet fixed must be visible, not hidden).
- `npx tsx scripts/validate-skills.ts --require-all --isolation` passes on current skills with the baseline file.
- Suggested commit: `test(tooling): verify runnable examples and enforce skill conventions`

### H02 — Cross-skill DevTools sanitizer and redaction correction

**Goal:** Remove the security-misleading sanitizer claim and teach real DevTools redaction.
**Report references:** RTK Query F1 (Critical); Debugging DBG-01 (Critical), DBG-12 (Medium).
**Files:** `skills/rtk-query/references/cache-and-request-lifecycle.md`, `skills/rtk-query/references/framework-integration.md`, `skills/debugging/references/state-debugging.md`, `docs/research/debugging.md`, `docs/research/rtk-query.md`.

**Work items**

- Replace all “redact/shrink large or sensitive payloads” descriptions of `createApiActionSanitizer(api)` with the verified behavior: it only appends ` (endpointName)` to the displayed action type; dispatched actions/payload/meta are unchanged.
- Add a real custom `devTools.actionSanitizer` example that strips `payload`, `meta.arg.originalArgs`, and `meta.baseQueryMeta` (and `stateSanitizer` when needed), plus `devTools: process.env.NODE_ENV !== 'production'` guidance for production builds.
- Correct validation bullets that implied inspecting output for redaction; update the two research files.
- Keep snippets strict-TS compatible and run through H01’s harness.

**Acceptance / validation**

- `grep` confirms no skill/research says `createApiActionSanitizer` redacts/shrinks payloads.
- `npx tsx scripts/validate-skills.ts skills/rtk-query skills/debugging`; `npm run verify:examples`; source dates updated.
- Suggested commit: `fix(skills): correct DevTools sanitizer guidance and add redaction pattern`

### H03 — React correctness blockers and `dom-and-ssr` split

**Goal:** Fix every Critical/High React example and API defect; create headroom before editing.
**Report references:** React F1 (Critical), F2–F9 (High), F10 (Medium), F16 (budget split).
**Files:** new `skills/react/references/ssr-and-hydration.md`, new `skills/react/references/dom-client-and-resources.md`, `skills/react/references/dom-and-ssr.md` (removed or slimmed, whichever split preserves routing), `error-handling.md`, `testing.md`, `compiler-and-lint.md`, `forms-and-actions.md`, `rendering-and-transitions.md`, `skills/react/SKILL.md`.

**Work items**

- Split `dom-and-ssr.md` (9,497 chars): SSR/hydration APIs, serialization, `bootstrapScripts`, abort/close, `browser()`/`onBrowserBailout`, `identifierPrefix` into `ssr-and-hydration.md`; client roots/portals/`flushSync`/metadata/preload into `dom-client-and-resources.md`. Update route table and README count (README in H22 or same commit).
- F1: guard `captureOwnerStack()` by `NODE_ENV !== 'production'`/namespace import; prefer root error callbacks; update the prose that says it works in production.
- F2: wrap initial Suspense render in `await act(async () => { render(...) })`, resolve inside `act`, keep assertion.
- F3/F4: add `bootstrapScripts`/`bootstrapModules`; remove nonexistent `signal` from `renderToPipeableStream`; use returned `abort()` and `response.on('close')` with `!response.writableEnded`; document `signal` support only on `renderToReadableStream`/`resume`/`prerender*`.
- F5: `browser()` example uses `'use client'` and a `<Suspense>` boundary with fallback; mention `reason`/`onBrowserBailout`.
- F6: production compiler example uses `panicThreshold: 'none'`; show stricter threshold only as dev-only.
- F7: ESLint example uses `defineConfig` from `eslint/config`; document the TypeScript 7.1.2 peer-range workaround and state what was verified.
- F8: remove/replace direct `requestFormReset` event-handler call with the documented `startTransition` pattern (or rely on automatic form action reset).
- F9: wrap post-`await` state updates inside `startTransition`; add the async transition caveat.
- F10: make the ViewTransition example actually mount/unmount (or use update) and map transition types to enter/exit classes.
- Update H01 baseline entries for path labels touched here.

**Acceptance / validation**

- Strict TypeScript 7.1.2 + React 19.3.1 + Testing Library/Vitest/jsdom examples pass in a temp workspace (including fixed Suspense test and SSR smoke).
- New references routed from `SKILL.md`; all React files ≤ 8,800 chars target and under hard cap.
- `npx tsx scripts/validate-skills.ts skills/react`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(react): correct runnable examples and split SSR guidance`

### H04 — Next.js example correctness and cache reference split

**Goal:** Fix High correctness bugs and split the near-cap cache reference before adding content.
**Report references:** Next.js F1–F4 (High), F5–F7, F12–F15 (Medium), F16 wording overlap.
**Files:** `skills/nextjs/references/assets-and-optimization.md`, `data-fetching-and-streaming.md`, `cache-components.md` → split into `cache-components.md` + `cache-storage-and-handlers.md`, `metadata-and-seo.md`, `route-handlers-and-proxy.md`, `routing-and-boundaries.md`, `navigation-and-prefetching.md`, `production-and-deployment.md`, `skills/nextjs/SKILL.md`.

**Work items**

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
- F15: split `cache-components.md` along model vs storage/handlers lines; keep both files routed and under target.
- Update any `SKILL.md` route rows and README reference counts.

**Acceptance / validation**

- Next.js 16.5 fixture build (temp workspace) compiles representative route/component examples; strict TypeScript; `next build` checks typed props if scaffolded.
- `npx tsx scripts/validate-skills.ts skills/nextjs`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(nextjs): correct examples and split cache storage guidance`

### H05 — Security hardening (Next.js, React, Debugging)

**Goal:** Replace placeholder/insecure copyable patterns with complete authorization, validation, and privacy controls.
**Report references:** Next.js F8, F9, F10, F11, F16, F17 (Medium/High); React F20 (Medium); Debugging DBG-02 (High).
**Files:** `skills/nextjs/references/security-and-auth.md` → split into `authentication-and-sessions.md` + `security-hardening.md`; `server-actions-and-forms.md`, `production-and-deployment.md`, `route-handlers-and-proxy.md`, `skills/nextjs/SKILL.md`; `skills/react/references/server-components-and-functions.md`; `skills/debugging/references/production-debugging.md`.

**Work items**

- F8: validate `await request.json()` with `unknown` + schema, return 400 on malformed JSON, authenticate/rate-limit, type `after()` callback safely.
- F9: `requireUser` returns `UserDTO | null` or calls `redirect('/login')`/`notFound()`; do not throw for expected unauthenticated cases.
- F10: move `ActionResult` to a neutral module; `deletePost` revalidates (`revalidatePath`/`updateTag`) and returns new state.
- F11: inline `findPostForOwner(postId, session.userId)` and validate `postId`; remove placeholder `void` stub.
- F16: per-user Route Handler responses set `Cache-Control: private, no-store`; note GET must be side-effect-free for `<Link>` prefetch.
- F17: security reference split covers Route Handler CSRF/Origin, same-origin open-redirect validation, sanitization/`dangerouslySetInnerHTML`, rate-limit example with 429/`Retry-After`, nonce CSP Proxy snippet, login/logout/session-refresh cookie flags; add `serverActions.allowedOrigins` where relevant.
- React F20: canonical Server Function validates/authorizes the caller before mutation and returns safe errors/DTOs.
- DBG-02: replace regex-only redaction with allowlist/nested fields, recursive redaction, explicit error serialization, envelope protection, and a unit test asserting `email`/`apiKey`/`token`/`cookie` become redacted and cannot overwrite `level`/`event`/`ts`.

**Acceptance / validation**

- Security snippets compile and the redaction test passes; no secrets/PII in examples; source citations for Server Actions/CSP/auth added.
- `npx tsx scripts/validate-skills.ts skills/nextjs skills/react skills/debugging`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(skills): harden auth, Server Action, and log-redaction guidance`

### H06 — Accessibility normative and APG corrections

**Goal:** Correct standards statements and component patterns against WCAG 2.2, WAI-ARIA 1.2, APG, and axe-core 4.14.1.
**Report references:** A11Y-04–18, A11Y-20–22 (High and Medium; A11Y-08 is High).
**Files:** `skills/accessibility/references/testing-and-audit.md`, `perception-and-motion.md`, `keyboard-and-focus.md`, `aria-and-widgets.md`, `semantics-and-forms.md`, `skills/accessibility/SKILL.md`.

**Work items**

- A11Y-04: axe tags include `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`; document axe 4.14.1 coverage limits and `incomplete` handling; add interaction-state scans.
- A11Y-05: replace global `0.01ms !important` motion reset with opt-in (`prefers-reduced-motion: no-preference`) or scoped reduce; preserve color transitions, stop scroll-driven/WAAPI/JS motion.
- A11Y-06: split 1.4.2 audio (>3s) and 2.2.2 moving/blinking/scrolling (>5s) and auto-updating content (any duration) rules; include essential exception.
- A11Y-07: 2.5.7 requires a single-pointer non-drag alternative; keyboard is 2.1.1; include exceptions.
- A11Y-08: add 1.4.13 body guidance (dismissible, hoverable, persistent; Escape; no focus move on hover).
- A11Y-09/10/11/12/13: 2.4.11 is “not entirely hidden”; APG corrections for tabs (`type="button"`, optional Home/End, vertical/activation), slider (name required, valuetext conditional, orientation default), combobox (focus stays on input/`aria-activedescendant`), menu button keys; add dialog cleanup/guard and live-region dedupe guidance.
- A11Y-14/15/16/17/18/20: dialog listener cleanup/`isConnected` focus return; live-region redundancy/update guidance; forms error summary/valid-state clearing/`novalidate`; 3.3.7/3.3.8 exact wording; 2.5.8 target-size exceptions; 2.3.1/1.4.11 precision.
- A11Y-21: add dark-theme tokens with verified contrast (`.error`, accent, focus ring/`color-scheme`).
- A11Y-22: trim Tailwind-specific/duplicated content, keep scope in accessibility; align companion naming (also H22 for ownership matrix).
- Update H01 baseline entries and README counts/source links as needed.

**Acceptance / validation**

- Verify norms against W3C/APG/axe-core; strict HTML/JS examples compile/clean up; `npx tsx scripts/validate-skills.ts skills/accessibility`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(accessibility): correct WCAG, APG, and axe guidance`

### H07 — Accessibility coverage: media, semantics/navigation, forms/errors, pointer/touch

**Goal:** Provide substantive coverage for the 19 missing A/AA criteria found by the audit.
**Report references:** A11Y-01, A11Y-02, A11Y-03 (Critical), A11Y-19, A11Y-23 (Medium/Low); missing topics 1–3, 5–6.
**Files:** new `skills/accessibility/references/media-and-alternatives.md`; split `semantics-and-forms.md` → `semantics-and-navigation.md` + `forms-and-errors.md`; new `pointer-and-touch.md`; expand `testing-and-audit.md`, `aria-and-widgets.md`, `keyboard-and-focus.md`, `perception-and-motion.md`; `skills/accessibility/SKILL.md`.

**Work items**

- Add media/AV: 1.2.1–1.2.5, 1.4.5, `<track kind="captions">`/WebVTT, transcripts, audio description, audio-only/video-only alternatives, live captions, player controls, testing.
- Add semantics/navigation coverage: `lang` (3.1.1/3.1.2), page title (2.4.2), skip link (2.4.1), landmarks/headings, links (2.4.4), images/SVG (1.1.1), tables (1.3.1), multiple ways (2.4.5), consistent nav/id (3.2.3/3.2.4), sensory instructions (1.3.3).
- Add forms/errors coverage: error summary/focus, suggestions (3.3.3), error prevention (3.3.4), redundant entry (3.3.7), accessible auth (3.3.8), status messages (4.1.3), timing (2.2.1), on-input (3.2.2), input purpose (1.3.5), consistent help (3.2.6).
- Add pointer/touch: gestures (2.5.1), cancellation (2.5.2), motion actuation (2.5.4), dragging (2.5.7), target size (2.5.8), orientation (1.3.4), touch spacing.
- Add `testing-and-audit.md` conformance section: WCAG-EM/ACR, scope/complete processes, accessibility-supported, non-interference, AT matrix, interaction-state axe runs, keyboard/Playwright focus tests.
- Add an A/AA criteria-to-reference coverage table in `testing-and-audit.md` or `SKILL.md`; update description keywords/route rows (`a11y`, screen reader, NVDA/VoiceOver, captions, skip link, touch, hover).
- Add a Mermaid native-element → ARIA-pattern decision tree if helpful.

**Acceptance / validation**

- All 55 A/AA criteria are covered substantively or explicitly justified; new references routed; line/char budgets pass; `npx tsx scripts/validate-skills.ts skills/accessibility`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `feat(accessibility): close WCAG 2.2 AA coverage gaps`

### H08 — Web performance correctness and measurement references

**Goal:** Fix critical metric definition, corrupt RUM example, and high coverage gaps.
**Report references:** WP-01 (Critical), WP-02–WP-08 (High), WP-09–WP-15, WP-18–WP-19 (Medium); missing topics 1–4.
**Files:** `skills/web-performance/references/visual-stability-and-cls.md`, `measurement-and-budgets.md`, `interactivity-and-inp.md`, `loading-and-lcp.md`, `runtime-resources-and-third-parties.md`; new `soft-navigations-and-spas.md`, `field-data-and-crux.md`, `speculation-rules-and-prerendering.md`, `rum-instrumentation.md`; `skills/web-performance/SKILL.md`; `docs/research/web-performance.md`.

**Work items**

- WP-01: rewrite CLS definition as largest session window (gaps <1s, max 5s, impact × distance, discrete-input exclusion); update measurement reference and research file.
- WP-02/03: rewrite RUM example with `Metric` typing, raw values, `delta`/`navigationType`/`navigationURL`, dedupe by `id`, remove fake `flush`, handle hidden reporting and cleanup, check `sendBeacon` return/keepalive fallback/64 KiB.
- WP-04: `size-adjust` on separate local fallback face (`Brand Fallback`), not primary `'Brand'`; note `next/font`.
- WP-05/06/07: add soft-navigation/SPA (`reportSoftNavs`, nav fields, Soft Navigation API limits), CrUX mechanics (`field-data-and-crux.md`), Speculation Rules/prerendering reference, and route/description keywords.
- WP-08/09/10: full thresholds (needs-improvement/poor, TTFB ≤800/1800, FCP ≤1.8/3.0, LCP subparts), `scheduler.yield` support (Firefox 142+, not Safari), precise INP selection/iframe caveats.
- WP-11/13/14/15: attribution fields + correct `onINP(onReport, opts)` signature; LayoutShift feature detection/Chromium-only note; beacon fallback/limits; `VizMetric`→`Metric` typing.
- WP-18/19: add Early Hints/image preload/`modulepreload` guidance; Lighthouse CI/throttling/statistics/RUM alerting guidance.
- Update README count/routes; add source URLs (`web-vitals`, CrUX, TTFB/FCP, soft navigation, Speculation Rules, Early Hints) in H22 or same commit.
- Typecheck all snippets under strict TS 7.1.2 + `web-vitals@6.2.3`.

**Acceptance / validation**

- Strict TS compile passes; no fake metrics/rounding; session-window definition matches web.dev; new references routed; budgets pass.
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
- Run strict `tsc` + Vitest in temp workspace to verify.

**Acceptance / validation**

- Temp workspace strict `tsc` and Vitest pass for examples (including listener debounce and abort); SSR isolation test passes.
- `npx tsx scripts/validate-skills.ts skills/redux-toolkit`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(redux-toolkit): fix listener, SSR, and typing examples`

### H10 — RTK Query correctness and runtime examples

**Goal:** Fix broken imports/URLs/tests and wrong API contracts.
**Report references:** RTK Query F2–F7 (High), F12–F16 (Medium).
**Files:** `skills/rtk-query/references/testing.md`, `endpoints-and-base-queries.md`, `ssr-and-hydration.md`, `mutations-and-optimistic-updates.md`, `cache-and-request-lifecycle.md`, `framework-integration.md`, `skills/rtk-query/SKILL.md`.

**Work items**

- F2: fix `app/providers/seed*.ts` imports to `'../store/store'`/`'../services/productsApi'`; import `Product` in `seedProduct`; add path comments/locations for hooks/components at conventional depths.
- F3: use env-derived absolute `baseUrl` for Node/tests/SSR (or injected test `baseQuery`/`fakeBaseQuery`); add SSR smoke test; document `new Request()` URL requirement.
- F4: replace nonexistent `meta`/`meta.requestStatus` with actual `initiate()` result fields (`requestId`, `arg`, `abort`, `isSubscribed`, `unsubscribe`, `refetch`, `unwrap`); document `subscribe: true` default and cleanup.
- F5: add tag invalidation/refetch alongside guarded `undo`; patch/invalidate list queries; document `updateQueryData` missing-entry no-op/seed-first.
- F6: add built-in `retry` (`maxRetries`/`backoff`/`retryCondition`/`retry.fail`) and auth-refresh mutex base-query example; preserve signal; structure error types (keep status/data); fix prose/code mismatch.
- F7: polling test uses Response factory (`mockImplementation(() => Promise.resolve(Response.json([])))`) or MSW; move cleanup to `afterEach`; assert later polls.
- F12: limit SSR ref to RTK Query seeding/`getRunningQueriesThunk`/`resetApiState`; hand store/provider/hydration to `redux-toolkit` or show full escaping+`hydrateRoot` if kept.
- F13: move module-scope `setupListeners`/store to client entry with unsubscribe; document `ApiProvider` `setupListeners` prop.
- F14/F15/F16: error guards/`SerializedError` typing/unwrap unknown; fix streaming wording (no provided AbortSignal) and `cacheDataLoaded` try/catch; show client invalidation/RTK mutation after Server Action and clarify two cache layers.

**Acceptance / validation**

- Temp workspace `tsc` + Vitest + SSR smoke pass with 2.17.0; no consumed Response errors; harness baseline updated.
- `npx tsx scripts/validate-skills.ts skills/rtk-query`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(rtk-query): repair examples, retry, and optimistic update guidance`

### H11 — Tailwind CSS correctness and v3 migration reference

**Goal:** Correct core v4 mental models and add required migration path.
**Report references:** Tailwind F1–F4 (High), F8–F11 (Medium).
**Files:** `skills/tailwind-css/references/setup-and-sources.md`, `theme-and-tokens.md`, `accessible-styling.md`, `composition-and-maintainability.md`, `SKILL.md`; new `migration-from-v3.md`; `build-and-output.md` (source cleanup in H22).

**Work items**

- F1: rewrite source detection: auto scan starts at cwd, `@source` relative to stylesheet, exclusions (`.gitignore`, `node_modules`, binaries, CSS, lockfiles), `source("../src")`, `source(none)`, package scanning.
- F2: correct `@theme inline` (utilities emit substituted value instead of variable reference); add used-only emission, `@theme static`, `:root` vs `@theme`, top-level rule, runtime theming examples.
- F3: add `migration-from-v3.md` + route row: upgrade tool, renamed utilities/defaults, ring/border changes, `space-*`/`divide-*`, trailing `!`, `theme()` deprecation, unsupported `@config` keys, `@plugin`; include browser floor.
- F4: document `@reference` for CSS Modules/Vue/Svelte with example; cross-route from setup.
- F8: define `--color-brand-700` (and `800` if used) in theme block or fix usages.
- F9: strict TS CSS custom property example (`as CSSProperties` or typed helper/module augmentation).
- F10: clarify Next.js `--webpack`/Rspack uses PostCSS per Next docs; `@tailwindcss/webpack` for standalone webpack configs.
- F11: add browser floor (Safari 16.4+, Chrome 111+, Firefox 128+) to Project check/version gate.
- Run Tailwind 4.3.5 compile fixture to confirm emitted utilities/classes.

**Acceptance / validation**

- Compile fixture emits expected utilities (including `brand-700`, `inset-s-*`, `aria-invalid:`); strict TS; new reference routed; all files under target.
- `npx tsx scripts/validate-skills.ts skills/tailwind-css`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(tailwind-css): correct theme/source semantics and add v3 migration`

### H12 — Debugging correctness and Next.js server debugging

**Goal:** Fix inaccurate tool claims, safety issues, and add server/RSC/prerender debugging workflow.
**Report references:** DBG-03 (High), DBG-05–DBG-11, DBG-13–DBG-14, DBG-18, DBG-20–DBG-22 (Medium/Low).
**Files:** `skills/debugging/references/nextjs-debugging.md`, `react-debugging.md`, `browser-and-network.md`, `production-debugging.md`, `memory-and-leaks.md`, `investigation-workflow.md`, `skills/debugging/SKILL.md`, `docs/research/debugging.md` (labels).

**Work items**

- DBG-03: add server/RSC/prerender debugging commands: `next dev --inspect`, `--experimental-cpu-prof` (`.next-profiles/`), `next build --debug-prerender` (never deploy), `--debug-build-paths`, `--debug`, `--profile`, `--no-mangling`; include warnings.
- DBG-05: Performance Tracks labels `Mount`/`Unmount`/`Reconnect`/`Disconnect`, Server track, dev/profiling-only/production-off constraints, `<Profiler>` and Chrome extensibility requirements.
- DBG-06/07/08: Navigation Inspector prerequisites (Cache Components), remove “Inspector for prefetch” claim; add dev cache-bypass gotcha (Disable cache/Draft Mode/hard reload); Request Insights CLI/overlay + `experimental.mcpServer: false`; `instant = false`/`validationLevel`.
- DBG-09/10: `captureOwnerStack` dev-only caveat/guard; remove “React 19.3 hydration/resource diagnostics” claim; hydration via overlay/`get_errors`/`onRecoverableError`; `use(browser())` rules + `<Suspense>`.
- DBG-11: Event Timing: cleanup/disconnect, `durationThreshold: 16`, compute input/processing/presentation phases.
- DBG-13: Next source-map flags (`productionBrowserSourceMaps`, `experimental.serverSourceMaps`, `enablePrerenderSourceMaps`, `--debug-prerender`, `turbopack.debugIds`).
- DBG-14: add version/config/validation bullets to `## Project check` with below-gate upgrade path.
- DBG-18: App Router hydration workflow (overlay/`get_errors`/console diff, `use(browser())` Suspense, `ssr:false`, causes).
- DBG-20/21/22: callback-ref fix for `useResizeReporter`; bfcache detection wording, path PII allowlist/hash, `transferSize` cross-origin caveat; replace dangling “server-actions reference” with “see the `nextjs` skill”.
- Verify claims against bundled `node_modules/next/dist/docs/`; typecheck snippets.

**Acceptance / validation**

- Strict TS snippets pass; no unverifiable claims remain; command flags match bundled Next 16.5 docs; harness baseline updated.
- `npx tsx scripts/validate-skills.ts skills/debugging`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `fix(debugging): correct diagnostics and add Next.js server debugging`

## 5. Phase 1 — Automation, CI, coverage, documentation (H13–H22)

### H13 — Complete validator rules and example harness Tier 2/3

**Goal:** Enforce the remaining contract rules and run deeper example verification.
**Report references:** §2.1 Tier 2/3; §2.3 V5–V6, V9–V12.
**Files:** `scripts/validate-skills.ts`, `scripts/validate-docs.ts`, `scripts/verify-examples.ts`, `tests/*.test.ts`, `docs/authoring.md`, `package.json`.

**Work items**

- V6: validate source date shape/not-future, every Sources link primary or `Supplemental:`-marked, canonical URL/anchor checks; add link-check mode (tolerate network failures locally).
- V9: scope forbidden-marker scans to prose outside fences (keep placeholders/`{{...}}` checks in code); V10: discover root docs dynamically + validate `#fragment` anchors; V11: description trigger-keyword checks; V12: freshness reporting.
- Tier 2/3 harness: run Vitest for test fences, `next build` for a minimal Next.js fixture, Tailwind compile fixture; record pinned versions; clean temp dirs.
- Ensure the harness fails on any regression fixture from H01/H03–H12.

**Acceptance / validation**

- All validator/harness tests pass; `npm run validate:all` includes new `verify:examples` or a dedicated script; no false positives on current tree.
- Suggested commit: `test(tooling): complete validator rules and runnable example checks`

### H14 — CI hardening

**Goal:** Apply least-privilege/supply-chain hardening and run example verification in CI.
**Report references:** §2.4 C1–C10.
**Files:** `.github/workflows/ci.yaml`, optional `.github/dependabot.yml`, `.github/workflows/freshness.yml`, `package.json`.

**Work items**

- Pin `actions/checkout` and `actions/setup-node` to full commit SHAs with version comments (configure Dependabot/Renovate for updates); add `persist-credentials: false`; add `concurrency` (cancel-in-progress), `timeout-minutes`, `workflow_dispatch`.
- Add Node matrix for minimum `engines` 22.20 + `.nvmrc` 26.x; retain `node-version-file: .nvmrc` for primary.
- Add `npm run verify:examples` job/step after `npm ci`; add optional `actionlint`/`zizmor`; add scheduled link/freshness check.
- Review whether `npm ci --ignore-scripts` is safe for this repo’s devDependencies; document decision.
- Scope `push` trigger to `main` if appropriate while keeping `pull_request`.

**Acceptance / validation**

- Workflow lints (`actionlint` if available or YAML validation); `npm test`, `npm run validate:all`, `npm run verify:examples` pass locally; CI changes reviewed for least privilege.
- Suggested commit: `ci: harden validation workflow and add example checks`

### H15 — React coverage and new references

**Goal:** Close remaining React gaps beyond the Phase 0 blockers.
**Report references:** React F11–F15, F17–F19, F21–F25; missing topics 2–11.
**Files:** new `skills/react/references/security-and-csp.md`; new `async-hooks.md` (or expand `custom-hooks.md` with split); split `view-transitions-and-fragment-refs.md` (if budget requires); optional `resource-cleanup.md`; `compiler-and-lint.md`, `testing.md`, `forms-and-actions.md`, `error-handling.md`, `rendering-and-transitions.md`, `hooks-and-effects.md`, `components-and-state.md`, `custom-hooks.md`, `memory-safety.md`, `SKILL.md`; `docs/research/react.md`.

**Work items**

- Add `security-and-csp.md` (XSS/sanitizer, Trusted Types, CSP nonces for hoisted scripts/styles/preloads, SSR escaping, secrets/RSC props, `server-only`, taint, error/owner-stack redaction) + route row/keywords.
- Expand `compiler-and-lint.md` (installation/plugin order, Vite/Next integration, `gating`/`dynamicGating`/`logger` shapes, TS 7 lint workaround, remove wrong preset rule).
- Expand `custom-hooks.md` with async hook (discriminated state, AbortController, stale guard, typed return, cleanup) and `useSyncExternalStore` subscription hook; add rendered tests.
- Expand `testing.md` (actions/optimistic, error boundary with root callbacks, hydration `onRecoverableError`, StrictMode consistency).
- Expand `forms-and-actions.md` (fixed reset pattern, optimistic error recovery, payload `useActionState`, `useFormStatus`, FormData `unknown` narrowing), `error-handling.md` (reset keys, production redaction, standalone `startTransition` errors), `hooks-and-effects.md` (`useImperativeHandle` deps, ref-callback cleanup), `components-and-state.md` (`useId` fix, Context Server Component 19.3 wording), `memory-safety.md` (move RTK/Next specifics out; add resource examples or split), `rendering-and-transitions.md` (`use()` call-site caveats, ViewTransition/Activity/FragmentInstance).
- Update `SKILL.md` description keywords/routes (security, hydration disambiguation, compiler install, 19.2 vs 19.3 feature mini-table) and README count.

**Acceptance / validation**

- All snippets compile/run under pinned React 19.3.1; budgets pass; new refs routed; `npx tsx scripts/validate-skills.ts skills/react`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `feat(react): expand security, hooks, compiler, and testing guidance`

### H16 — Next.js coverage and new references

**Goal:** Close remaining Next.js medium/low gaps and add focused references.
**Report references:** Next.js F18–F26; missing topics 3–10.
**Files:** `cache-storage-and-handlers.md` (add constraints/serialization/nesting/short-lived cacheLife/GET export restriction), `route-handlers-and-proxy.md` (webhooks HMAC/raw body/timing-safe/idempotency), new `streaming-and-suspense-patterns.md`, `testing-and-tooling.md`, `metadata-and-seo.md`, `production-and-deployment.md`, `server-actions-and-forms.md`, `security-hardening.md`, `authentication-and-sessions.md`, `navigation-and-prefetching.md` (Link-to-handler/onNavigate/form caveats), `styling.md` (Card location), `error-handling.md` (`WidgetBoundary` path), `SKILL.md`; `docs/research/nextjs.md`.

**Work items**

- Add `use cache` constraints: serializable args/returns, thrown error serialization, remote/private nesting, short-lived cacheLife thresholds, cache key composition, `io()` import.
- Add cache-handler contract: five methods, single-use stream, never retain, new stream per `get()`, eviction/TTL, `cacheMaxMemorySize`, `refreshTags` caller; expand `after()`/instrumentation edge cases, `--keepAliveTimeout`/Server Action ID rotation UX, `instrumentation-client.ts`.
- Add webhook verification snippet + `Cache-Control: no-store`/`X-Accel-Buffering: no`; add navigation traps and `next/form` caveats.
- Expand `testing-and-tooling.md` (Server Action/RSC tests, `next typegen`, typed routes, `next analyze export --snapshot`, `useReportWebVitals` typed callback, sendBeacon fallback, `next-env.d.ts` note).
- Expand `metadata-and-seo.md` (manifest, `generateImageMetadata`, `metadataBase`, metadata caching, OG/Twitter precedence, JSON-LD typing), `production-and-deployment.md`, `server-actions-and-forms.md` (schema validation, `useOptimistic`, `requestFormReset`, allowedOrigins, rate-limit/idempotency); add path labels everywhere (F25) and fallback floor concretes (F21).
- Fix `styling.md` Card path, `error-handling.md` `WidgetBoundary` path, `useReportWebVitals` typing; correct ViewTransition stability wording; update description/routes/README count.

**Acceptance / validation**

- Next fixture build + strict TS; validation suite; budgets pass; new refs routed.
- Suggested commit: `feat(nextjs): expand cache, security, webhook, and testing guidance`

### H17 — Web performance coverage and expansions

**Goal:** Complete remaining performance coverage and polish.
**Report references:** WP-16, WP-17, WP-20, WP-22 (Medium/Low); missing topics 5–10.
**Files:** `loading-and-lcp.md`, `runtime-resources-and-third-parties.md`, `interactivity-and-inp.md`, `visual-stability-and-cls.md`, `measurement-and-budgets.md`, `SKILL.md`, `docs/research/web-performance.md`.

**Work items**

- Add iframe INP/CrUX caveats, Navigation/Resource Timing observers with disconnect cleanup, bfcache eligibility/`pageshow` persisted handling/restore dedupe, third-party consent/CMP/facade/LoAF attribution, `stale-while-revalidate`/`Vary`.
- Add Lighthouse CI budget/assert example with throttle assumptions, RUM sampling/alerting, A/B/statistics pitfalls; dedupe resource-hint prose; fix source hygiene in H22.
- Add description keywords (CrUX, PSI, Lighthouse, web-vitals, TTFB, FCP, bfcache, preload) and router rows for new refs.

**Acceptance / validation**

- Strict TS examples; budgets pass; `npx tsx scripts/validate-skills.ts skills/web-performance`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `feat(web-performance): expand diagnostics, bfcache, and budget guidance`

### H18 — Redux Toolkit coverage and new references

**Goal:** Add migration, persistence, middleware/DevTools, and large-store guidance.
**Report references:** Redux F-08, F-10, F-12–F-16, F-20; missing topics 1–8.
**Files:** new `skills/redux-toolkit/references/migration.md`, `persistence-and-state-versioning.md`, `middleware-and-devtools.md`, `large-store-architecture.md`; expand `async-and-side-effects.md`, `selectors-and-entities.md`, `testing.md`, `ssr-and-nextjs.md`, `store-and-slices.md`; `SKILL.md`.

**Work items**

- Add `migration.md` (RTK 2.x/React Redux 9/Redux 5/Immer 11/Reselect 5 upgrade path, codemods, TS 5.4 floor, 2.14–2.17 feature gates) + route row.
- Add `persistence-and-state-versioning.md` (rehydration validation, version/`migrate`, storage errors/quota/security, secrets/PII exclusion, debounced writes cleanup; fixes F-14).
- Add `middleware-and-devtools.md` (middleware order/Tuple/prepend/concat, extraArgument, listener onError/unsubscribe, DevTools/sanitizers, tuned checks) and `large-store-architecture.md` (feature folders, slice boundaries, lazy injection, normalization, undo/redo).
- Expand `async-and-side-effects.md` (`condition`/`dispatchConditionRejection`, abort-aware reducers, fork/take/error handling, decision table), `selectors-and-entities.md` (Reselect 5 semantics/memoize options/`withTypes`, entity edge notes), `testing.md` (listener/abort/entity tests, `afterEach`), `ssr-and-nextjs.md` (provider `useState`, key resets, validation), `store-and-slices.md` (combineSlices lazy augmentation/inject, partial-state clarity).
- Fix source labels and README route counts.

**Acceptance / validation**

- Strict TS + Vitest temp workspace; budgets pass; new refs routed; `npx tsx scripts/validate-skills.ts skills/redux-toolkit`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `feat(redux-toolkit): add migration, persistence, middleware, and architecture guidance`

### H19 — RTK Query coverage and new references

**Goal:** Cover 2.14–2.17 APIs, infinite queries, custom base queries/retry refinements, and code splitting.
**Report references:** RTK Query F8–F11, F17–F19; missing topics 1–7.
**Files:** new `skills/rtk-query/references/infinite-queries-and-pagination.md`, `custom-base-queries-and-retry.md`, `code-splitting-and-multi-api.md`; expand `cache-and-request-lifecycle.md`, `endpoints-and-base-queries.md`, `testing.md`, `framework-integration.md`, `mutations-and-optimistic-updates.md`; `SKILL.md`.

**Work items**

- Add infinite queries (builder.infiniteQuery, `infiniteQueryOptions`, hooks fields/methods, initiate direction/param, sequential refetch/eviction, index pagination `PARTIAL-LIST`), custom base queries/retry (retry enhancer already H10; add queryFn bypass, auth mutex detail, tests), code splitting/multi-API (`injectEndpoints`, `overrideExisting`, `enhanceEndpoints`, distinct reducerPath, multi-middleware, ApiProvider scope).
- Add 2.14–2.16 APIs (`selectEntriesForEndpoint`, `selectAllQueryEntries`, `retainFor`, function polling, `skipPollingIfUnfocused`, `getRunningQuery`, `getMiddlewareState`, `isSubscribed`, `invalidationBehavior`, `startReason`), Standard Schema validation (`responseSchema`/`argSchema`/failure handlers), hooks (`usePrefetch`, `useLazyQuery`, `skipToken`, `useQueryState`/`useQuerySubscription`), testing (MSW, invalidation/rollback/streaming/abort/error examples, fake timers/userEvent, `renderWithProviders`), SSR/ownership refinements, Server Action coordination.
- Add route rows/description keywords; update README ref count; add sources (`infinite-queries`, `createApiActionSanitizer`, `customizing-queries`, `code-splitting`, created-api hooks/api-slice-utils, Next `updateTag`/`revalidateTag`).

**Acceptance / validation**

- Strict TS + Vitest examples pass; budgets pass; new refs routed; `npx tsx scripts/validate-skills.ts skills/rtk-query`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `feat(rtk-query): add infinite query, retry, and code-splitting guidance`

### H20 — Tailwind CSS coverage and new references

**Goal:** Complete v4.3 coverage and split overloaded variant reference.
**Report references:** Tailwind F5–F7, F12–F18, F21–F24; missing topics 2–7.
**Files:** new `cascade-and-layers.md`, `forms-and-controls.md`; split `responsive-and-variants.md` → `responsive-and-containers.md` + `variants-and-states.md`; expand `theme-and-tokens.md`, `composition-and-maintainability.md`, `accessible-styling.md`, `build-and-output.md`, `SKILL.md`; optional `plugin-and-directive-reference.md`.

**Work items**

- Expand theme namespaces (`--text-*`, tracking/leading, shadows/blur/ease/animate/keyframes, `--default-*`, spacing function/`--alpha()`, `--*: initial`, `@theme static`), add `@keyframes` in `@theme`, runtime theming/dark mode/`color-scheme`/`@custom-variant` route row/description.
- Add full variant catalog (`not-*`, `in-*`, `starting`, `details-content`, `inert`, `forced-colors`, `print`, pointer, RTL, `nth-*`, `*`/`**`, named group/peer, `group-has-*`) and breakpoint/container ranges/arbitrary/named containers; split responsive/variants into two references.
- Add `cascade-and-layers.md` (layer order, preflight/subpath imports, `@layer base`, specificity/`!`, `@apply`/CSS Modules), `forms-and-controls.md` (validation/autofill/file/accent/caret/field-sizing/color-scheme), tailwind-merge/CVA examples, `@utility` static/negative/modifier examples, `@plugin`.
- Fix examples (container-size block size, checkbox peer, `@variant` semantics, anti-pattern fence label, component paths/ReactNode, accessible-styling scope wording).
- Add route rows/description keywords; update README ref count; fix sources in H22.

**Acceptance / validation**

- Tailwind 4.3.5 compile fixture + strict TS pass; budgets pass; new/split refs routed; `npx tsx scripts/validate-skills.ts skills/tailwind-css`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `feat(tailwind-css): complete v4.3 theme, variant, cascade, and forms guidance`

### H21 — Debugging coverage and new references

**Goal:** Close remaining debugging coverage gaps and polish scope.
**Report references:** DBG-04, DBG-15–DBG-17, DBG-19, DBG-23–DBG-24; missing topics 1–7.
**Files:** `skills/debugging/references/investigation-workflow.md`, `browser-and-network.md`, `production-debugging.md`, `memory-and-leaks.md`, `nextjs-debugging.md`, `react-debugging.md`, `skills/debugging/SKILL.md`; optional `test-flakiness.md`, `cleanup-testing.md`.

**Work items**

- Add `git bisect`/`bisect run`, feature flags/kill switches, experiment log, incident timeline, flake triage; add fail-before/pass-after Vitest + Testing Library and Playwright/`instant()` regression-test examples.
- Add CPU profiling (Performance Main flame chart/Call tree/Bottom-up/Event log, `console.profile()`/`profileEnd()`) and event-handler breakpoints (Sources/XHR/fetch/DOM), WebSocket/EventStream panes, throttling presets, mobile/Safari/remote inspection; symptom→tool decision table.
- Add memory polish (Detached elements, `getEventListeners()`/`queryObjects()`, cleanup test example), production hardening (source maps/redaction tests/supply-chain caution/real-device capture), trim duplicated React implementation guidance and name owning skills, fix dangling reference/source links, add description keywords (hydration, Strict Mode, error boundaries, source maps, heap snapshot, CPU profile, flaky tests, git bisect).

**Acceptance / validation**

- Strict TS examples; budgets pass; new refs routed; `npx tsx scripts/validate-skills.ts skills/debugging`; `npm run verify:examples`; `npm run validate:all`.
- Suggested commit: `feat(debugging): add profiling, bisect, flake, and memory workflows`

### H22 — Sources, research, docs, README, and PR reconciliation

**Goal:** Bring evidence and repository metadata in line with the hardening changes.
**Report references:** §2.5–2.8; all per-skill Source audits; PR/README/research drift.
**Files:** all `docs/research/*.md` needing corrections; `skills/*/references/*.md` Sources sections (fixes); `README.md`; `docs/skill-architecture.md`; `docs/authoring.md`; `docs/research/index.md`; `.plan/PLAN.md` (coverage map/status only, as appropriate); PR body (via `gh pr edit` only if requested/pushed).

**Work items**

- Apply all source-audit fixes: canonical URLs/anchors, broken Tailwind anchor/v3 redirect, Firefox URL/allowlist or `source.firefox.dev` addition, `useEffect` anchor, MDN canonical redirects, duplicate sources, mislabeled Redux/RTK Query sources, missing React/Next/RTK/web-vitals/CrUX/APG/Understanding/WAI sources, research-only 404 removal/correction, source date updates.
- Update `docs/research/` contradictions (CLS definition, sanitizer semantics, React compiler/captureOwnerStack facts, Redux SSR URL, RTK Query capabilities, debugging labels) and `docs/research/index.md` stale status/open items.
- Update `docs/authoring.md` (path labels/snippet markers, 8,800 working target, https/GitHub allowlist, source canonical/access rules, cleanup enforcement, upgrade-path requirement, YAML schema, DOM-lib cast exception note).
- Align `docs/skill-architecture.md` accessibility companion row with `skills/accessibility/SKILL.md`; clarify ownership boundaries (React memory-safety vs RTK/Next; RTK Query SSR vs Redux Toolkit; debugging vs React; Tailwind vs accessibility).
- Update `README.md` reference counts/catalog/use cases for any new/split references; update `.plan/PLAN.md` coverage map/task status as required.
- Refresh PR #1 body stats/narrative (68 skill files/+9,945; non-lock 90 files/+12,503) after fixes if changes are pushed/updated; do not push unless asked.

**Acceptance / validation**

- `npm run validate:docs`, `npx tsx scripts/validate-skills.ts --require-all --isolation`, `npm run lint:md`, `npm run format:check`, `npm test`, `npm run verify:examples`.
- Suggested commit(s): one per concern, e.g. `docs(research): reconcile hardening corrections`, `docs(authoring): codify hardening contract updates`, `docs(readme): update skill catalog counts`.

## 6. Phase 2 — Final verification (H23)

### H23 — Final verification and release gate

**Goal:** Prove the hardening is complete and consistent before handing back to PR review.
**Report references:** all findings; §1.2 scorecard; §2.1–2.8 acceptance criteria.

**Work items**

- Confirm every Critical/High finding has a commit/change reference and a verification note; produce a short closure matrix (finding ID → status → validation evidence).
- Confirm H01 baseline is empty and removed; verify `npm run verify:examples` covers all runnable fences and passes.
- Run full suite: `npm test`, `npm run typecheck`, `npx tsx scripts/validate-skills.ts --require-all`, `npx tsx scripts/validate-skills.ts --require-all --isolation`, `npm run validate:docs`, `npm run lint:md`, `npm run format:check`, `npm run verify:examples`.
- Re-run representative temp-workspace checks for React (tsc/Vitest/ESLint), Next.js (build), Redux/RTK Query (tsc/Vitest/SSR smoke), Tailwind (compile), and axe tag assertion.
- Verify repository hygiene: `.agents/skills/`, `.claude/skills`, `skills-lock.json` untouched; no secrets; only declared files changed; `git status` clean after commit; conventional commit messages; no push unless asked.
- Update this plan's status table to Complete with commit references; prepare PR #1/hardening PR summary and reviewer guide (if the user asks to push/update PR).

**Acceptance / validation**

- All commands exit 0; closure matrix shows zero open Critical/High; Medium/Low remaining are explicitly listed with rationale.
- Suggested commit: `docs(plan): mark skills hardening complete with verification evidence`

## 7. Traceability matrix (report findings → tasks)

| Skill | Critical / High findings | Tasks | Medium / Low coverage tasks |
| --- | --- | --- | --- |
| React | F1 → H03; F2–F9 → H03 | H03, H05 (F20) | F10–F19, F21–F25 → H03/H15; sources/README → H22 |
| Next.js | F1–F4 → H04; F5–F7 → H04; F8–F11, F16–F17 → H05 | H04, H05 | F12–F15 → H04; F18–F26 → H16; sources → H22 |
| Accessibility | A11Y-01–03 → H07; A11Y-04–08 → H06 | H06, H07 | A11Y-09–18, 20–22 → H06; A11Y-19, 23 → H07; sources → H22 |
| Web Performance | WP-01 → H08; WP-02–08 → H08 | H08 | WP-09–15, 18–19 → H08; WP-16–17, 20, 22 → H17; WP-21 → H22 |
| Redux Toolkit | F-01–F-04 → H09 | H09 | F-05–F-07, F-09, F11 → H09; F-08, F-10, F-12–F-16, F-20 → H18; sources → H22 |
| RTK Query | F1 → H02; F2–F7 → H10 | H02, H10 | F12–F16 → H10; F8–F11, F17–F19 → H19; sources → H22 |
| Tailwind CSS | F1–F4 → H11 | H11 | F8–F11 → H11; F5–F7, F12–F18, F21–F24 → H20; F19–F20 sources → H22 |
| Debugging | DBG-01 → H02; DBG-02 → H05; DBG-03 → H12 | H02, H05, H12 | DBG-05–11, 13–14, 18, 20–22 → H12; DBG-04, 15–17, 19, 23–24 → H21; sources → H22 |
| Cross-cutting | §2.1–2.4 → H01, H13, H14; §2.5–2.8 → H22 (+H03/H04/H05 splits) | H01, H13, H14, H22 | — |

## 8. Validation playbook

Run after every task (minimum) and at H23 (full):

```bash
npx tsx scripts/validate-skills.ts skills/<name>     # targeted contract check
npm test                                             # validator + harness unit tests
npm run typecheck                                    # strict tsc over scripts/tests
npm run validate:all                                 # typecheck, docs, strict skills, isolation, markdownlint, prettier
npm run verify:examples                              # added by H01/H13
npm run lint:md && npm run format:check              # included in validate:all
```

Task-specific verification (record versions/commands/outcomes in commit body):

- **React/Redux/RTK Query/Debugging TS snippets:** temp workspace with pinned React 19.3.1, RTK 2.17.0, React Redux 9.3.3, TypeScript 7.1.2, Vitest 5.1.2, Testing Library 16.3.3; `tsc --noEmit`, relevant Vitest tests, ESLint where applicable; delete temp workspace.
- **Next.js examples:** temp scaffold with Next 16.5.3, React 19.3.1, TypeScript 7.1.2; `next build` / `next typegen` where route props are used; delete temp workspace.
- **Tailwind examples:** compile with `tailwindcss` 4.3.5 + `@tailwindcss/postcss` 4.3.5 (or Turbopack fixture); assert emitted classes; delete temp workspace.
- **Accessibility:** verify against W3C/APG/axe-core 4.14.1; assert axe tag set includes `wcag21a`/`wcag21aa`; keep cleanup in examples.
- **Sources:** fetch/verify canonical URLs and anchors; record access dates; update matching research files in the same commit.

## 9. Risks and rollback

- **Risk:** splitting references breaks routing/counts. **Mitigation:** update `SKILL.md` route table, README count, and run validator/isolation in the same commit.
- **Risk:** adding validator rules blocks unrelated work. **Mitigation:** H01 baseline ratchet; each task removes its own entries; H23 requires empty baseline.
- **Risk:** source web changes/redirects make link checks flaky. **Mitigation:** canonical URL checks in scheduled/optional mode; no PR failure on transient network errors; record dates.
- **Risk:** scope creep into skill redesign. **Mitigation:** tasks map to report IDs; new topics only as listed in the report’s missing-topics inventory; no unrelated refactors.
- **Rollback:** documentation/tooling only; each task is one independently revertable commit; no production runtime code or dependencies added. Revert in reverse task order if needed; never amend/rebase/force-push.

## 10. Open decisions / assumptions

1. Adopt the report’s recommended **8,800-character working target** (hard cap remains 9,500). Confirm if a different target is preferred.
2. Use the report’s proposed reference names as starting points; adjust names only if routing clarity improves (document in the task commit).
3. Whether hardening lands as additional commits on `feat/frontend-skills-hardening` (stacked on PR #1 branch) or as a separate PR will be decided after implementation; this plan assumes a stacked branch and no push without explicit request.
4. H01 adds `npm run verify:examples`; if the team prefers a different script name, keep the behavior and update CI/plan references.
5. New references/reference counts require README updates in the same task or H22; the plan lists both to avoid drift.
