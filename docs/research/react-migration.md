---
title: "React Migration Research: 18.3 → 19.0, 19.0 → 19.1, 19.1 → 19.2, and 19.2 → 19.3"
description: Research evidence and required checks for stepwise React and React DOM upgrades from 18.3.x through 19.3.x. The react-migration skill owns the operational procedure.
status: research
verified: '2026-12-31'
updatedAt: '2027-01-01'
tags:
  - research
  - react
  - migration
owner_of: "Stepwise React and React DOM upgrades for web applications: 18.3.x → 19.0.x, 19.0.x → 19.1.x, 19.1.x → 19.2.x, and 19.2.x → 19.3.x."
related:
  - docs/research/react.md
  - docs/research/version-matrix.md
  - docs/research/index.md
  - docs/design/react-migration-skill-design.md
---

# React Migration Research: 18.3 → 19.0, 19.0 → 19.1, 19.1 → 19.2, and 19.2 → 19.3

## Scope and verified windows

| Step | Minimum starting patch | Verified target patch | Reviewed official patches | Verification date | Maintenance trigger |
| --- | --- | --- | --- | --- | --- |
| 18.3.x → 19.0.x | 18.3.1 (2024-04-26) | 19.0.9 (2026-10-14) | 18.3.1; 19.0.0–19.0.9 | 2026-12-31 | A new 18.3.x or 19.0.x patch invalidates the verified-through claim until its official notes are reviewed and the inventory and probes are updated, or the target is pinned. |
| 19.0.x → 19.1.x | 19.0.7 (2026-06-01) | 19.1.10 (2026-10-14) | 19.0.7, 19.0.8, 19.0.9; 19.1.0–19.1.10 | 2026-12-31 | A new 19.0.x or 19.1.x patch invalidates the verified-through claim until its official notes are reviewed and the inventory and probes are updated, or the target is pinned. |
| 19.1.x → 19.2.x | 19.1.8 (2026-06-01) | 19.2.9 (2026-10-14) | 19.1.8, 19.1.9, 19.1.10; 19.2.0–19.2.9 | 2026-12-31 | A new 19.1.x or 19.2.x patch invalidates the verified-through claim until its official notes are reviewed and the inventory and probes are updated, or the target is pinned. |
| 19.2.x → 19.3.x | 19.2.7 (2026-06-01) | 19.3.1 (2026-10-14) | 19.2.7, 19.2.8, 19.2.9; 19.3.0, 19.3.1 | 2026-12-31 | A new 19.2.x or 19.3.x patch invalidates the verified-through claim until its official notes are reviewed and the inventory and probes are updated, or the target is pinned. |

Current npm line heads observed on 2026-12-31: `react`/`react-dom` 18.3.1, 19.0.9, 19.1.10, 19.2.9, and 19.3.1; `@types/react` 19.3.4 and `@types/react-dom` 19.3.0. React 18.3.1 exports `act` from `react`; 19.0.8/19.0.9, 19.1.9/19.1.10, and 19.2.8/19.2.9 mirror RSC patch fixes; their release tags are cited below.

### Type package lines

Type packages use the matching React minor line, not runtime patch numbers: `@types/react` 19.0.14/19.1.17/19.2.18/19.3.4 and `@types/react-dom` 19.0.6/19.1.11/19.2.7/19.3.0. They declare minimum TypeScript 5.1/5.2/5.6/5.6 respectively; verify `@types/react-dom` peer requirements and upgrade TypeScript as a prerequisite when needed. Verified with `npm view @types/react@19.0 version`, `npm view @types/react-dom@19.0 version` (and the 19.1–19.3 lines) plus each package's `typeScriptVersion` and peer metadata.

### RSC security advisories

CVE-2025-55182 is an unauthenticated RCE (CVSS 10.0) in `react-server-dom-webpack`, `react-server-dom-parcel`, and `react-server-dom-turbopack`; it is fixed in 19.0.1/19.1.2/19.2.1. CVE-2025-55183 (source exposure), CVE-2025-55184 and CVE-2025-67779 (DoS), and CVE-2026-23864 (DoS) affect earlier patches; fixed versions are 19.0.4, 19.1.5, and 19.2.4, and the earlier 19.0.1/19.1.2/19.2.1 fixes were incomplete. Patch vulnerable RSC packages immediately, even within the same minor, before treating the change as a normal migration step. Framework users must also apply the framework's advisory version. Serverless apps without React Server Components are not affected by these RSC advisories.

## Change inventory

### 18.3.x → 19.0.x

| ID | Official change | Category | Instruction owner | Trigger / warning text / API / surface | Required action or check | Verified patches | Source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R19.0-01 | Removed legacy React APIs: propTypes and function defaultProps ignored, legacy Context (`contextTypes`/`getChildContext`), string refs, module pattern factories, `React.createFactory`, `React.unstable_act`, `react-test-renderer/shallow`, `react-is` `isConcurrentMode`/`isAsyncMode`, UMD builds, the element symbol rename `react.element` → `react.transitional.element`, and renamed `SECRET_INTERNALS` suffix for libraries importing internals. | deprecation | deprecations-and-removals | Legacy API usage; 18.3 deprecation warnings; build/test errors; script-tag UMD loading; libraries importing React internals. | Remove or migrate blocking uses to TypeScript/default parameters/contextType/ref callbacks/JSX/`act` from `react`/shallow package/ESM CDN; update libraries that import internals; no broad rewrite. | 18.3.1, 19.0.0–19.0.9 | [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.0-02 | Removed legacy React DOM APIs: `react-dom/test-utils` utilities (deprecated `act` re-export until removed), `ReactDOM.render`, `ReactDOM.hydrate`, `unmountComponentAtNode`, `findDOMNode`, `renderToNodeStream`, `renderToStaticNodeStream`, and removed unstable DOM APIs. | deprecation | deprecations-and-removals | Imports/calls to removed DOM client/server APIs or test-utils; 18.3 warnings. | Migrate to `createRoot`, `hydrateRoot`, `root.unmount`, DOM refs, `React.act`, and `renderToPipeableStream`/`renderToReadableStream` or static prerender APIs; update imports; remove unstable calls. | 18.3.1, 19.0.0–19.0.9 | [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide), [18 `renderToNodeStream` reference](https://react.dev/reference/react-dom/server/renderToNodeStream), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.0-03 | New deprecations: `element.ref` access warns; `react-test-renderer` logs a deprecation warning and uses concurrent rendering. | deprecation | deprecations-and-removals | `element.ref` access; `react-test-renderer` usage/tests. | Read `element.props.ref`; migrate only required tests to Testing Library/modern renderer; hand off broad test rewrites. | 19.0.0–19.0.9 | [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.0-04 | Render errors are no longer re-thrown; uncaught errors report to `window.reportError`, caught errors to `console.error`; root options `onUncaughtError`/`onCaughtError`/`onRecoverableError`; SSR layout-effect warning removed. | behavior | runtime-compatibility | Error reporting, global handlers, error-boundary tests, duplicate-error assumptions, SSR recovery/layout-effect warnings. | Verify custom reporting and tests use the new paths/callbacks; remove layout-effect-warning assumptions; do not expect old re-throw behavior. | 19.0.0–19.0.9 | [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide), [React v19 release post](https://react.dev/blog/2024/12/05/react-19) |
| R19.0-05 | Ref callbacks may return cleanup functions and React skips calling refs with `null` when cleanup is returned; TS rejects other return values. | behavior | runtime-compatibility | Ref callbacks/cleanup, `useImperativeHandle`, implicit arrow returns. | Make cleanup idempotent; remove implicit non-cleanup returns; do not convert working `forwardRef` components during the step. | 19.0.0–19.0.9 | [React v19 release post](https://react.dev/blog/2024/12/05/react-19), [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) |
| R19.0-06 | StrictMode changes: double-render reuses `useMemo`/`useCallback` results and development double-invokes ref callbacks on initial mount. | behavior | runtime-compatibility | Development StrictMode renders, memoized values, ref callbacks. | Ensure ref callbacks/cleanup are idempotent and verify no new warnings; do not suppress StrictMode. | 19.0.0–19.0.9 | [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.0-07 | Suspense commits fallback first then pre-warms siblings; throttling drops 500 ms → 300 ms; updates schedule on a microtask; hydration logs one diff message; unexpected third-party/extension tags are skipped and extension styles remain on rerender; popstate transitions are synchronous; `toggle`/`beforetoggle` are discrete; `React.Children` suspends thenables/lazy; `flushSync` drains queued updates on throw; sync/default/continuous lanes batch and infinite render-phase update loops are detected. | behavior | runtime-compatibility | Suspense fallback/reveal timing, hydration error tests, third-party scripts/browser extensions, popstate transitions, toggle batching, `flushSync`, update-loop warnings. | Exercise affected routes, review hydration/snapshot diffs, test popstate/toggle/flushSync timing; fix real mismatches and loop warnings; do not hide warnings. | 19.0.0–19.0.9 | [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide), [React v19 release post](https://react.dev/blog/2024/12/05/react-19) |
| R19.0-08 | Modern JSX transform is required; outdated transform warning directs apps to update. | required | tooling-and-types | Build/compiler configuration; outdated JSX transform warning. | Enable automatic JSX runtime, clear warning, verify build/typecheck. | 19.0.0–19.0.9 | [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) |
| R19.0-09 | TypeScript breaking changes: removed deprecated type aliases (`ReactChild`, `ReactFragment`, `ReactNodeArray`, `ReactText`, `VFC`, `VoidFunctionComponent`) and moved types, ref cleanup return rule, `useRef` requires argument, `MutableRefObject` deprecated for `RefObject`, `ReactElement` props default unknown, scoped `React.JSX`, `useReducer` typings. | required | tooling-and-types | Typecheck errors in refs, `useRef`, `ReactElement`, JSX augmentation, or `useReducer`. | Apply required typing/codemod fixes; strict typecheck passes without any/suppressions. | 19.0.0–19.0.9 | [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) |
| R19.0-10 | `javascript:` URLs in `src`/`href` now error; empty `src`/`href` values are dropped except `<a href="">`; `errorInfo.digest` removed from `onRecoverableError`. | security | security | URL props (`javascript:`, empty placeholders), error recovery callbacks, SSR state and data boundaries. | Remove/sanitize unsafe URLs; verify empty URL handling; stop relying on digest; verify SSR escaping/secrets/data boundaries and security triage. | 19.0.0–19.0.9 | [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.0-11 | React 18.3.0 adds React 19 deprecation warnings; 18.3.1 exports `act` from `react`. | required | checklist | Starting floor 18.3.1; development warnings for legacy APIs/DOM, defaultProps, key spread, act, stream render. | Start from 18.3.1 and inventory warnings; resolve or record each; confirm `React.act` before changing to 19.0.9. | 18.3.1 | [18.3.0 release](https://github.com/react/react/releases/tag/v18.3.0), [18.3.1 release](https://github.com/react/react/releases/tag/v18.3.1), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.0-12 | New React/RSC features: Actions/async transitions, form `action`/`formAction` and `requestFormReset`, `useActionState`, `useOptimistic`, `useFormStatus`, `use`, `useDeferredValue` initialValue, Context provider shorthand, ref-as-prop adoption, Server Components/Server Functions, BigInt rendering. | deferred | new-features | Named APIs/hooks/directives and feature surfaces. | Recognize and defer; do not adopt during the step; record disposition. | 19.0.0–19.0.9 | [React v19 release post](https://react.dev/blog/2024/12/05/react-19), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.0-13 | New React DOM features: document metadata tags, stylesheet precedence, async scripts, resource preloading APIs, custom elements, static `prerender`/`prerenderToNodeStream`, `inert`, Popover API, `onScrollEnd`, `imageSizes`/`imageSrcSet`, SVG `transformOrigin`, `fetchPriority` on `img`/`link`, `<hr>` in `<select>`. | deferred | new-features | Named DOM APIs/elements and static render APIs. | Recognize and defer; do not adopt during the step; record disposition. | 19.0.0–19.0.9 | [React v19 release post](https://react.dev/blog/2024/12/05/react-19), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.0-14 | RSC/Server Functions security fixes: CVE-2025-55182 RCE and follow-up source-exposure/DoS advisories, plus loop/cycle protections, DoS mitigations, and type hardening across 19.0.1–19.0.6. | security | security | Server Components/Server Functions; vulnerable `react-server-dom-*` packages or framework/server runtime pinned below target. | Patch vulnerable RSC packages immediately per advisory preflight; confirm framework support for exact target and matching server/client runtimes; test payload/error paths; no mixed patches. | 19.0.1–19.0.6 | [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md), [19.0.1 release](https://github.com/react/react/releases/tag/v19.0.1), [critical advisory](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components) |
| R19.0-15 | Server Functions `FormData` fix in 19.0.7; RSC decoding performance and transport protocol improvements in 19.0.8/19.0.9. | security | security | Server Functions using `FormData`; RSC transport with mixed patches. | Confirm target 19.0.7+ (FormData) / 19.0.9 (transport) and matching server/client runtimes; test payloads/errors. | 19.0.7–19.0.9 | [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md), [19.0.9 release](https://github.com/react/react/releases/tag/v19.0.9) |

React 19 codemods from the upgrade guide: `npx codemod@latest react/19/migration-recipe` (automatic replacements; excludes TypeScript changes and includes `useFormState` → `useActionState`) and `npx types-react-codemod@latest preset-19 ./path-to-app`; run from a clean tree and review every diff.

### 19.0.x → 19.1.x

| ID | Official change | Category | Instruction owner | Trigger / warning text / API / surface | Required action or check | Verified patches | Source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R19.1-01 | React 19.1 adds development-only Owner Stacks and `captureOwnerStack`; 19.1.1 fixes Owner Stacks for ES2015 `function.name` semantics. | behavior | runtime-compatibility | Development error overlays/Owner Stack snapshots; `captureOwnerStack` API. | Verify dev error overlays and stack snapshots; production component stacks stay unchanged; defer `captureOwnerStack` adoption. | 19.1.0–19.1.10 | [19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0), [19.1.1 release](https://github.com/react/react/releases/tag/v19.1.1), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.1-02 | Suspense boundaries gain broadened client/server/hydration support, improved hydration scheduling, higher client-boundary priority, fixed frozen fallbacks, retry GC improvements, and removal of the spurious “Waiting for Paint” log. | behavior | runtime-compatibility | Client, server, and hydration Suspense routes; fallback/reveal timing; hydration scheduling; dev logs. | Exercise Suspense in applicable rendering modes and review fallback/reveal/snapshot changes; edit only real regressions. | 19.1.0–19.1.10 | [19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.1-03 | `useId` output changed from `:r123:` to the CSS-valid `«r123»` format (server-rendered probes returned `«R0»`). | behavior | runtime-compatibility | Generated IDs; server `«R»` vs client `«r»` casing; snapshots, selectors, hydration mismatches. | Confirm server/client tree and `identifierPrefix`; review snapshots/selectors; update old `:r:`/`:R:` assumptions only. | 19.1.0–19.1.10 | [19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.1-04 | Development-only warning added for `null`/`undefined` created in `useEffect`, `useInsertionEffect`, and `useLayoutEffect`. | behavior | runtime-compatibility | Development effect warnings for null/undefined values. | Capture warnings, inspect effect setup/cleanup/returns, fix the owning effect; no suppression. | 19.1.0–19.1.10 | [19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.1-05 | Dev-only methods no longer exported in production builds; `React.act` is unavailable in production. | behavior | runtime-compatibility | Production builds/code importing or calling `React.act` or other dev-only exports. | Keep `act` in test/dev code; verify production build and runtime do not rely on dev-only exports. | 19.1.0–19.1.10 | [19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.1-06 | Support for using HTML comments as DOM containers was removed. | required | runtime-compatibility | `createRoot`/`hydrateRoot` container is an HTML comment node. | Inspect root targets; replace comment containers with element containers; verify mount/hydration. | 19.1.0–19.1.10 | [19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.1-07 | DOM additions: `<script>`/`<template>` allowed inside `<select>`; `beforetoggle`/`toggle` events on `<dialog>`. | deferred | new-features | Named elements and events. | Recognize and do not adopt during the step; record deferred disposition. | 19.1.0–19.1.10 | [19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.1-08 | `use-sync-external-store` adds an `exports` field for entrypoints. | behavior | tooling-and-types | Package install, deep entrypoint resolution, typecheck/build. | Verify entrypoint resolution and build; adjust only required imports/resolution. | 19.1.0–19.1.10 | [19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.1-09 | New RSC capabilities: `unstable_prerender`, edge streaming, `registerServerReference` in client builds, `react-server-dom-parcel`, and wire-format hint/console.log changes. | deferred | new-features | Named APIs, package, and streaming/transport surface. | Recognize and do not adopt during the step; record deferred disposition. | 19.1.0–19.1.10 | [19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.1-10 | Notable fixes: empty `href` double warning, hoistable-root Document containers, responsive image HTML preloads, flattened key warnings, Portal component names, passive effect scheduling, dev/prod consistency, React Native Offscreen asserts, and RSC stream hangs, double-counted chunks, and custom error-name replay. | behavior | runtime-compatibility | Matching warnings, DOM/SSR, scheduling, native, or RSC symptoms. | Re-run targeted surfaces; fix only failures explained by documented fixes; review snapshots/warnings. | 19.1.0–19.1.10 | [19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.1-11 | RSC/Server Functions security fixes: CVE-2025-55182 RCE and follow-up source-exposure/DoS advisories, loop/cycle protections, DoS mitigations, type hardening, and webpack unbundled-path move in 19.1.3, across 19.0.1–19.0.6 and 19.1.2–19.1.7. | security | security | Server Components/Server Functions; vulnerable `react-server-dom-*` packages; private unbundled imports. | Patch vulnerable RSC packages immediately per advisory preflight; confirm framework support for exact target and matching server/client runtimes; test payload/error paths; no mixed patches or private unbundled imports. | 19.0.1–19.0.6, 19.1.2–19.1.7 | [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md), [19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0), [critical advisory](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components) |
| R19.1-12 | Missing `FormData` entries in Server Functions fixed in 19.0.7 and 19.1.8. | security | security | Server Functions receiving `FormData`, especially on regressed patch histories. | Confirm target 19.1.8+ and matching server/client runtime; exercise form-data payloads. | 19.0.7–19.0.9, 19.1.8–19.1.10 | [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md), [19.1.8 release](https://github.com/react/react/releases/tag/v19.1.8) |
| R19.1-13 | RSC decoding performance and transport protocol improved in 19.0.8/19.0.9 and 19.1.9/19.1.10. | security | security | RSC transport; server and client on different patch levels. | Keep RSC/server packages and rendered HTML/assets on the same verified target; confirm framework support; test transport/error paths. | 19.0.8–19.0.9, 19.1.9–19.1.10 | [19.0.9 release](https://github.com/react/react/releases/tag/v19.0.9), [19.1.10 release](https://github.com/react/react/releases/tag/v19.1.10) |

### 19.1.x → 19.2.x

| ID | Official change | Category | Instruction owner | Trigger / warning text / API / surface | Required action or check | Verified patches | Source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R19.2-01 | React DOM batches Suspense boundary reveals during streaming SSR to align with client behavior and blocks on Suspensey Fonts during reveal of server-rendered content. | behavior | runtime-compatibility | Streaming SSR routes with multiple Suspense boundaries and fonts; fallback replacement timing or reveal animations. | Run streaming SSR routes and review Suspense/font reveal differences; accept batching behavior and fix only app regressions. | 19.2.0–19.2.9 | [19.2 release post](https://react.dev/blog/2025/10/01/react-19-2), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.2-02 | React DOM allows `nonce` on hoistable styles and warns when a `precedence` style has a `nonce` prop without the matching render option. | security | security | CSP nonces and hoistable styles; warning begins “React encountered a style tag with `precedence`” and says to provide the same style nonce value as a render option. | Inventory CSP/style-hoisting configuration; verify the renderer `nonce` option includes the style nonce and emitted style tags include it; do not suppress the warning. | 19.2.0–19.2.9 | [19.2 release post](https://react.dev/blog/2025/10/01/react-19-2), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.2-03 | `useId` default prefix changed from `:r:`/`«r»` to `_r_`; server-rendered probes returned uppercase `_R_0_` while release notes name the client prefix `_r_`. | behavior | runtime-compatibility | `useId` generated IDs; ID casing; snapshots, CSS/JS selectors, and hydration ID mismatches. | Review snapshots and selectors; ensure server/client use identical `identifierPrefix` and the same tree; compare actual server/client casing; accept the new ID shape where no consumer depends on the old syntax. | 19.2.0–19.2.9 | [19.2 release post](https://react.dev/blog/2025/10/01/react-19-2), [`useId`](https://react.dev/reference/react/useId) |
| R19.2-04 | React DOM warns when a React-owned container node also has text content. | behavior | runtime-compatibility | `createRoot`/`hydrateRoot` container warning for a React-owned node with text content. | Inspect root containers; use an empty dedicated root and move existing text into the app; do not suppress the warning. | 19.2.0–19.2.9 | [19.2 release post](https://react.dev/blog/2025/10/01/react-19-2), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.2-05 | `eslint-plugin-react-hooks` v6 makes flat config the `recommended` default and adds opt-in compiler rules; `recommended-legacy` remains for legacy config. 19.2.2 moves `react-server-dom-webpack/*.unbundled` to private `react-server-dom-unbundled`. | behavior | tooling-and-types | ESLint config using `plugin:react-hooks/recommended`; peer/plugin install or parse failure with target React; private unbundled imports in RSC apps. | Keep optional lint-rule/compiler adoption separate; adjust only if the existing tool cannot install, parse, or build against target, or if a dependency relies on the removed private path; document any required prerequisite. | 19.2.0–19.2.9 | [19.2 release post](https://react.dev/blog/2025/10/01/react-19-2), [v19.2.2](https://github.com/react/react/releases/tag/v19.2.2) |
| R19.2-06 | `prerender`/`prerenderToNodeStream` APIs return a `postponed` state alongside the prelude. | required | runtime-compatibility | `react-dom/static` `prerender`/`prerenderToNodeStream` callers and `postponed` return handling. | Inspect existing prerender callers for return-shape changes and adapt them. | 19.2.0–19.2.9 | [19.2 release post](https://react.dev/blog/2025/10/01/react-19-2), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.2-07 | Node.js gains Web Streams SSR support and `renderToReadableStream`/`prerender`, plus resume/partial pre-rendering APIs (`resume`, `resumeToPipeableStream`, `resumeAndPrerender`, `resumeAndPrerenderToNodeStream`). | deferred | new-features | Node SSR using Web Streams APIs or resume/partial pre-rendering APIs. | Recognize as new capabilities; do not adopt during the step. Keep existing Node Stream APIs and retain Node Streams as the documented Node recommendation. | 19.2.0–19.2.9 | [19.2 release post](https://react.dev/blog/2025/10/01/react-19-2), [`renderToReadableStream`](https://react.dev/reference/react-dom/server/renderToReadableStream) |
| R19.2-08 | New React features: `<Activity>`, `useEffectEvent`, `cacheSignal`, and Performance Tracks. | deferred | new-features | Named APIs and DevTools feature. | Recognize and do not adopt during the compatibility step; record deferred disposition and leave adoption guidance to `react` after the step. | 19.2.0–19.2.9 | [19.2 release post](https://react.dev/blog/2025/10/01/react-19-2), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.2-09 | Notable React/React DOM/RSC fixes and diagnostics include Client Actions form submit crash, `useDeferredValue` popstate/initial-value bugs, dehydrated Suspense resuspend, `React.use` in `React.lazy`, `progressiveChunkSize` SSR option, nested Suspense SSR, abort-hang handling, RSC preload hints for `<img>`/`<link>`, predictable console-log ordering, ARIA 1.3 attribute warning removal, context/component-stack stringification, text-hydration wording, RSC production-element error logging, Temporary reference returns from Server Functions, and a wrong missing-key warning. | behavior | runtime-compatibility | Matching failures or changed warning/stack text in forms, deferred values, SSR Suspense, lazy `use`, abort paths, ARIA props, hydration diagnostics, or RSC warnings. | Re-run existing tests and targeted surfaces; update snapshots only for explained documented changes; fix only explained failures; do not modify passing code. | 19.2.0–19.2.9 | [19.2 release post](https://react.dev/blog/2025/10/01/react-19-2), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.2-10 | RSC/Server Functions security fixes: CVE-2025-55182 RCE and follow-up source-exposure/DoS advisories, plus loop/cycle protections, DoS mitigations, and type hardening (19.2.1–19.2.6; corresponding fixes also appear on the 19.1 line; private unbundled-path move is owned by R19.2-05). | security | security | Server Components or Server Functions in use; vulnerable `react-server-dom-*` packages; framework/server runtime pinned below target patch. | Patch vulnerable RSC packages immediately per advisory preflight; verify framework and both server/client runtimes support the exact verified target patch; verify RSC/server-function payloads and error paths; do not expose mixed patch levels. | 19.2.1–19.2.9 | [critical advisory](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components), [v19.2.1](https://github.com/react/react/releases/tag/v19.2.1), [v19.2.4](https://github.com/react/react/releases/tag/v19.2.4), [v19.2.6](https://github.com/react/react/releases/tag/v19.2.6) |
| R19.2-11 | Missing `FormData` entries in Server Functions were fixed in 19.2.7 after a regression in 19.2.6 (mirrored by 19.1.8). | security | security | Server Functions receiving `FormData`, especially on patched 19.2.6/19.1.7 histories. | Confirm exact server/client patch is 19.2.7+ and test form-data payloads; do not claim compatibility from a range alone. | 19.2.7–19.2.9 | [v19.2.7](https://github.com/react/react/releases/tag/v19.2.7), [v19.1.8](https://github.com/react/react/releases/tag/v19.1.8) |
| R19.2-12 | RSC decoding performance and transport protocol improved in 19.2.8/19.2.9 (mirrored by 19.1.9/19.1.10). | security | security | Server Components/Server Functions transport; server and client on different patch levels. | Keep server and client RSC packages and rendered HTML/assets on the same verified target; verify framework support before upgrading. | 19.2.8–19.2.9 | [v19.2.8](https://github.com/react/react/releases/tag/v19.2.8), [v19.2.9](https://github.com/react/react/releases/tag/v19.2.9), [v19.1.9](https://github.com/react/react/releases/tag/v19.1.9), [v19.1.10](https://github.com/react/react/releases/tag/v19.1.10) |

### 19.2.x → 19.3.x

| ID | Official change | Category | Instruction owner | Trigger / warning text / API / surface | Required action or check | Verified patches | Source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R19.3-01 | Strict Mode double-invokes Effects during hydration, matching client-rendered roots. | behavior | runtime-compatibility | Development Strict Mode hydration; effects/mount cleanup running twice. | Run development Strict Mode hydration routes with console capture; make effect setup/cleanup idempotent; do not suppress the behavior. | 19.3.0–19.3.1 | [19.3 release post](https://react.dev/blog/2026/09/09/react-19-3), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.3-02 | Development warning when a component suspended via `use()` in a previous render but did not call `use()` when it finished (often code bypassing `use()` by reading `promise.status`/`promise.value`). Conditional `use()` itself remains valid. | behavior | runtime-compatibility | DEV warning for bypassing `use()` after suspension; promise-status shortcuts. | Always call `use()` for the same promise on every render; do not bypass based on promise state; fix or upgrade the owning library; do not suppress. | 19.3.0–19.3.1 | [`use` reference](https://react.dev/reference/react/use), [19.3 release post](https://react.dev/blog/2026/09/09/react-19-3), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.3-03 | Form behavior changes: `onReset` fires when React automatically resets a form after a Server Function; `submit` events include `submitter`; FormData uses the submitter parameter. | behavior | runtime-compatibility | Forms with Server Functions/actions, custom reset handlers, `onSubmit` handlers reading `nativeEvent.submitter` or `FormData`, submitter-dependent behavior. | Exercise form submit/reset flows; update handlers or tests only where they depend on the old behavior; preserve the selected submitter through form data. | 19.3.0–19.3.1 | [19.3 release post](https://react.dev/blog/2026/09/09/react-19-3), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.3-04 | Resize event updates are batched until the next frame. | behavior | runtime-compatibility | `resize` event handlers, synchronous state reads, or tests asserting one update per event. | Exercise resize interactions and frame-sensitive tests; adjust app code/tests only for the documented batching behavior. | 19.3.0–19.3.1 | [19.3 release post](https://react.dev/blog/2026/09/09/react-19-3), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.3-05 | Trusted Types support: React passes `TrustedHTML`/`TrustedScript`/`TrustedScriptURL` values through without string coercion. | security | security | CSP `require-trusted-types-for 'script'`, Trusted Types policies, `dangerouslySetInnerHTML`, HTML injection sinks, SSR state/data boundaries. | Run mandatory security-surface triage; verify the policy creates trusted values and React receives/forwards them correctly; keep raw or untrusted HTML out of injection sinks; configuration outside application code counts. | 19.3.0–19.3.1 | [19.3 release post](https://react.dev/blog/2026/09/09/react-19-3), [`dangerouslySetInnerHTML`](https://react.dev/reference/react-dom/components/common) |
| R19.3-06 | CSP nonce fixes: false-positive hydration mismatch on `nonce` attributes is fixed, import-map scripts receive nonces, and `preloadModule` forwards nonces. | security | security | CSP nonce hydration warnings, import maps, server/client nonce mismatch. | Verify nonce-bearing scripts/styles and hydration routes; confirm nonce is passed consistently; do not suppress legitimate hydration warnings. | 19.3.0–19.3.1 | [19.3 release post](https://react.dev/blog/2026/09/09/react-19-3), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.3-07 | Stable new React/RSC features: `<ViewTransition>`, `addTransitionType`, Fragment Refs, `browser()` plus `onBrowserBailout`, direct `<Context>` rendering in Server Components, and `<Activity>` in Flight. | deferred | new-features | Named APIs, components, and server options. | Recognize and do not adopt during the compatibility step; record deferred disposition; adoption guidance belongs to `react`. | 19.3.0–19.3.1 | [19.3 release post](https://react.dev/blog/2026/09/09/react-19-3), [`browser`](https://react.dev/reference/react-dom/browser), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.3-08 | New DOM surface additions: `onFullscreenChange`/`onFullscreenError`, `maskType` SVG prop, module `fetchPriority`, and `credentialless` iframe boolean attribute. | deferred | new-features | Named event props and DOM attributes. | Recognize and do not adopt during the step; record deferred disposition. | 19.3.0–19.3.1 | [19.3 release post](https://react.dev/blog/2026/09/09/react-19-3), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.3-09 | Transitions render independently instead of being entangled in one render, so a slow transition no longer holds up unrelated transitions. | behavior | runtime-compatibility | Transition timing, loading states, tests asserting related transition render order. | Exercise transition interactions; adjust assertions only where they encoded entangled timing; do not rewrite passing transitions. | 19.3.0–19.3.1 | [19.3 release post](https://react.dev/blog/2026/09/09/react-19-3), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.3-10 | Notable fixes include Fast Refresh (`lazy`, `memo`, component kind), context propagation through Suspense, `useDeferredValue` recovery, `useSyncExternalStore` updates and error/portal/metadata behavior in hidden Activity trees, `useEffectEvent` latest values in `forwardRef`/`memo`, form status reset, `<title>` hoisting in Activity, focus restore, `FragmentInstance` listener leak, `<ViewTransition>` Mobile Safari/SuspenseList crashes, Strict Mode moved-children effects, `<select>` parser rules, synthetic `toggle` `source`, number input `defaultValue`, unchanged `innerHTML`, `React.lazy` `.default` canonical resolution, data-block script warning removal, stylesheet preload tracking, `useId` replay, owner-stack 10-frame limit, Deno server hang, and SSR/RSC fixes. | behavior | runtime-compatibility | Matching symptoms in Fast Refresh, Suspense context, deferred values, external stores, hidden Activity, effects/forms, focus, document metadata, inputs, Strict Mode moved children, `<select>`/toggle events, transitions, SSR, or RSC. | Re-run existing tests and targeted surfaces; fix only failures explained by these documented fixes; investigate new warnings before the gate. | 19.3.0–19.3.1 | [19.3 release post](https://react.dev/blog/2026/09/09/react-19-3), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.3-11 | `useActionState` error text changed from “form state” to “action state”. | behavior | runtime-compatibility | Error message/log snapshots asserting the old wording. | Review affected snapshots/log assertions and update only where they assert the old message; do not broaden error handling. | 19.3.0–19.3.1 | [19.3 release post](https://react.dev/blog/2026/09/09/react-19-3), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |
| R19.3-12 | Server Components/Server Functions hardening, Flight transport protocol improvements in 19.3.1, and transport of `Error.cause` and `AggregateError.errors`. | security | security | Server Components or Server Functions in use; framework/server runtime pinned below target; server/client patch mismatch; serialized server errors. | Verify framework support for exact target patch 19.3.1 and both server/client RSC runtimes; test Server Function payloads and error serialization/redaction; do not mix server/client patches. | 19.3.0–19.3.1 | [v19.3.1](https://github.com/react/react/releases/tag/v19.3.1), [19.3 release post](https://react.dev/blog/2026/09/09/react-19-3), [CHANGELOG](https://github.com/react/react/blob/main/CHANGELOG.md) |

## Effective runtime and framework support

- A declared dependency range is not proof of the runtime that executes. Each workspace, server renderer, client bundle, and server/client root can resolve a different `react`/`react-dom` copy through the package graph. Enumerate every resolved copy before accepting a step; stop on a second copy, a non-target copy, a workspace left on another minor, or a mixed server/client pairing.
- Do not use package-manager overrides, forced resolutions, or peer overrides to make a graph look correct. Scope the change to one workspace or to all workspaces that share the React copy.
- Framework-managed React requires published framework support for the exact target line and patch. A framework peer range can reject a step but cannot authorize one. Verify that both server and client rendering use the target runtime; stop if the framework pins, vendors, or patches a different runtime, or if the target requires a framework upgrade. A future `nextjs-migration` owns framework upgrades and prerequisites; this skill's fallback is published-support and effective-resolution verification.
- Companion tools (types, compiler, lint, test, build) follow the tooling boundary: change only when the existing tool cannot install, parse, or build against target and the change is required to pass; unrelated diagnostics are a separate prerequisite; optional compiler/lint adoption is never part of the runtime step.
- Verification covers each used rendering mode (CSR, sync SSR, streaming SSR, static prerender, RSC/Server Functions, edge); with RSC, execute one Server Function round-trip and error path. Server/client assets, pre-rendered HTML, CDN/edge, and service-worker caches cut over atomically.

## Historical verification

`npm view` on 2026-12-31 returned the line heads and patch lists in Scope and verified windows. Temporary workspaces outside the repository installed exact `react` and `react-dom` versions with the setup and probe commands below.

**Node probe setup:** in a temporary directory outside the repository, install each exact version pair and run the probe script(s). For example, for 19.2.9:

```bash
npm init -y >/dev/null
npm install --no-audit --no-fund --save-exact react@19.2.9 react-dom@19.2.9
node probe-api.mjs
node probe-style.mjs
node probe-stream.mjs
```

The same three scripts were rerun after replacing the exact `react`/`react-dom` pair with each version listed in the results below. The probe scripts were:

```js
// probe-api.mjs
import * as React from 'react'
import * as ReactDOM from 'react-dom'
import { renderToString } from 'react-dom/server'

function Probe() {
  return React.createElement('span', null, React.useId())
}

console.log('useId=' + renderToString(React.createElement(Probe)))
console.log({
  reactAct: typeof React.act,
  reactDomRender: typeof ReactDOM.render,
  reactDomFindDOMNode: typeof ReactDOM.findDOMNode,
  captureOwnerStack: typeof React.captureOwnerStack,
})
```

```js
// probe-style.mjs: hoistable style requires href and precedence for the 19.2 warning
import * as React from 'react'
import { renderToPipeableStream, renderToString } from 'react-dom/server'

function StyleProbe() {
  return React.createElement(
    'style',
    { href: 'probe.css', precedence: 'default', nonce: 'probe-nonce' },
    React.useId(),
  )
}

console.log(renderToString(React.createElement(StyleProbe)))

const { pipe } = renderToPipeableStream(React.createElement(StyleProbe), {
  nonce: { script: 'probe-nonce', style: 'probe-nonce' },
  onAllReady() {
    pipe(process.stdout)
  },
})
```

```js
// probe-stream.mjs: two sibling Suspense boundaries resolving at 10 ms and 25 ms
import * as React from 'react'
import { renderToPipeableStream } from 'react-dom/server'

const start = Date.now()
const Wait = ({ ms, children }) => {
  const promise = React.useMemo(() => new Promise((resolve) => setTimeout(resolve, ms)), [ms])
  React.use(promise)
  process.stderr.write(`${Date.now() - start}ms resolved ${ms}ms\n`)
  return children
}

function App() {
  return React.createElement(
    'div',
    null,
    React.createElement(
      React.Suspense,
      { fallback: React.createElement('p', null, 'loading') },
      React.createElement(Wait, { ms: 10 }, React.createElement('main', null, 'content-10')),
    ),
    React.createElement(
      React.Suspense,
      { fallback: React.createElement('p', null, 'loading') },
      React.createElement(Wait, { ms: 25 }, React.createElement('main', null, 'content-25')),
    ),
  )
}

const { pipe } = renderToPipeableStream(React.createElement(App), {
  onAllReady() {
    pipe(process.stdout)
  },
})
```

**18.3 → 19.0 API and `useId` probe** (`probe-api.mjs`; exact installs ran for `18.3.1`, `19.0.0`, and `19.0.9`): Results: `18.3.1` produced `useId=:R0:`, `reactAct=function`, `reactDomRender=function`, `reactDomFindDOMNode=function`; `19.0.0` and `19.0.9` produced `useId=:R0:`, `reactAct=function`, `reactDomRender=undefined`, `reactDomFindDOMNode=undefined`.

**19.0 → 19.1 `useId` and Owner Stack probe** (`probe-api.mjs`; exact installs ran for `19.0.7`, `19.0.9`, `19.1.0`, `19.1.1`, and `19.1.10`): Results: `19.0.7` and `19.0.9` produced `useId=:R0:` and `captureOwnerStack=undefined`; `19.1.0`, `19.1.1`, and `19.1.10` produced `useId=«R0»` and `captureOwnerStack=function`.

**SSR `useId` and style-nonce probe** (`probe-style.mjs`; the style tag must use `href="probe.css"` with `precedence="default"` for the warning to fire; an inline `<style precedence nonce>` child without `href` did not warn):

- `react@19.1.8`, `19.1.10`: `useId` observed as `«R0»`; no style-tag nonce; no style-nonce warning.
- `react@19.2.7`, `19.2.9`, `19.3.0`, `19.3.1`: `useId` observed as `_R_0_`; warning observed: `React encountered a style tag with \`precedence\` "default" and \`nonce\` "probe-nonce". When React manages style rules using \`precedence\` it will only include a nonce attributes if you also provide the same style nonce value as a render option.`
- With `renderToPipeableStream` and `nonce: { script: 'probe-nonce', style: 'probe-nonce' }`: `react@19.1.8` emitted no style nonce; `react@19.2.0` and `19.2.9` emitted `<style nonce="probe-nonce" ...>`. This confirms the security-relevant nonce behavior at exact boundaries.
- Server-rendered `useId` uses uppercase `R` (`«R0»` in 19.1 and `_R_0_` in 19.2+) while the release notes describe the client prefix as lowercase `r`; snapshot and selector checks must compare actual server/client output rather than assuming case.

**Streaming Suspense reveal timing probe** (`probe-stream.mjs`, two sibling Suspense boundaries resolving at 10 ms and 25 ms): `19.1.10`, `19.2.0`, and `19.2.9` each resolved content at approximately 13–14 ms and 28–29 ms in three runs. This simple Node stream did not expose the documented client/browser batching difference; `R19.2-01` remains source-verified for the browser reveal heuristic.

**Removed API probe** (2026-12-31): 18.3.1 exports `renderToNodeStream`, `renderToStaticNodeStream`, and `React.unstable_act`; 19.0.0–19.0.9 omit both stream exports and `unstable_act`. Probe commands: `node -e "console.log(typeof require('react-dom/server').renderToNodeStream, typeof require('react-dom/server').renderToStaticNodeStream)"` and `node -e "console.log(typeof require('react').unstable_act)"`.

**DOM/browser-only probes**: `node -e "if (typeof document === 'undefined') { console.error('ReferenceError: document is not defined'); process.exit(1) }"` and the equivalent `trustedTypes` check exited 1. Strict Mode hydration double-effects, conditional `use()` warning, form reset/submitter events, resize batching, container-text warning, and Trusted Types passthrough were therefore not runtime-observed in this workspace and remain source-verified for the checklist.

## Maintenance triggers

- Any newly published 18.3.x, 19.0.x, 19.1.x, 19.2.x, or 19.3.x patch requires reviewing its official release notes against the inventory above.
- Update `docs/research/react-migration.md`, the change inventory, all four step coverage files, and affected probes before extending a verified window; otherwise pin the verified target and stop at the boundary.
- Framework published-support changes, npm line-head changes, or a changed type-package compatibility statement also require re-verification before claiming the step window.
- Historical React versions stay out of `frontend-skills-lock.json`, the manifest schema, generated example dependencies, and release watch.

## Sources

- React 19 upgrade guide: https://react.dev/blog/2024/04/25/react-19-upgrade-guide (Accessed 2026-12-31).
- Critical RSC vulnerability: https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components (Accessed 2026-12-31).
- RSC DoS and source exposure: https://react.dev/blog/2025/12/11/denial-of-service-and-source-code-exposure-in-react-server-components (Accessed 2026-12-31).
- React v19 release post: https://react.dev/blog/2024/12/05/react-19 (Accessed 2026-12-31).
- React 19.2 release post: https://react.dev/blog/2025/10/01/react-19-2 (Accessed 2026-12-31).
- React 19.3 release post: https://react.dev/blog/2026/09/09/react-19-3 (Accessed 2026-12-31).
- React versions and release index: https://react.dev/versions (Accessed 2026-12-31).
- React changelog and release tags: https://github.com/react/react/blob/main/CHANGELOG.md, https://github.com/react/react/releases (Accessed 2026-12-31).
- React 18.3 release tags: https://github.com/react/react/releases/tag/v18.3.0, /v18.3.1 (Accessed 2026-12-31).
- React 19.1 release tags: https://github.com/react/react/releases/tag/v19.1.0, /v19.1.1 (Accessed 2026-12-31).
- Patch release notes: https://github.com/react/react/releases/tag/v19.0.1 through /v19.0.9, /v19.1.8, /v19.1.9, /v19.1.10, /v19.2.1 through /v19.2.9, /v19.3.0, /v19.3.1 (Accessed 2026-12-31).
- React reference pages: https://react.dev/reference/react/useId, https://react.dev/reference/react-dom/components/common, https://react.dev/reference/react-dom/server/renderToNodeStream, https://react.dev/reference/react-dom/server/renderToPipeableStream, https://react.dev/reference/react-dom/server/renderToReadableStream, https://react.dev/reference/react-dom/browser (Accessed 2026-12-31).
- npm package metadata: https://www.npmjs.com/package/react, https://www.npmjs.com/package/react-dom, https://www.npmjs.com/package/@types/react, https://www.npmjs.com/package/@types/react-dom, https://www.npmjs.com/package/eslint-plugin-react-hooks (Accessed 2026-12-31).
