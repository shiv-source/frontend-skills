---
name: react
description:
  Use when building, reviewing, or debugging React applications — component architecture and file layout, one component
  per file, custom/async/external-store hooks and Effects, memory and cleanup safety, components and state, Actions and
  forms with useActionState/useOptimistic, transitions and Suspense, Activity/ViewTransition, React Compiler and
  Rules-of-React linting, error boundaries, RSC and Server Function semantics, DOM/SSR hydration, security and CSP,
  TypeScript patterns, or React testing.
---

# React 19 Engineering

**Version:** React 19.3.1, React DOM 19.3.1, React Compiler 1.0.0, TypeScript 7.1.2 (strict).

Apply current React 19 patterns: pure components, Effects for external systems, Actions for forms, transitions for
non-urgent work, and compiler memoization instead of blanket manual memo hooks. React owns API semantics; Next.js owns
routing, caching, Server Action transport, and deployment.

## Project check

Inspect before applying guidance:

- **Versions:** check `react` and `react-dom` in `package.json`; require 19.3+. Treat projects below 19.3 as below the
  gate: use only available APIs. For 18.3–19.2, optional `react-migration` sequences upgrades; otherwise use the upgrade
  guide. Require `@types/react` 19.x and `@types/react-dom` 19.x.

  | Version | APIs/features                                                                                                                                                  |
  | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | 19.2    | `Activity`, `useEffectEvent`, `cacheSignal`, Performance Tracks                                                                                                |
  | 19.3    | `<ViewTransition>`, `addTransitionType`, fragment refs/`FragmentInstance`, `browser()`, direct client Context in Server Components, Trusted Types pass-through |

- **Compiler and lint:** check for React Compiler configuration (`babel-plugin-react-compiler`, framework compiler
  flags) and `eslint-plugin-react-hooks` flat config. Do not assume compilation is on.
- **Rendering target:** determine whether the app is a client-only SPA, standalone SSR using React DOM, or
  framework-rendered. For Next.js App Router work, use the `nextjs` skill for framework behavior.
- **Tests:** identify the test runner, Testing Library version, and whether tests run under `StrictMode`.
- **Structure:** inspect existing component/file naming, folder layout, and import conventions; follow the project's
  established structure before applying the defaults here.

## Route the task

| Task                                                                                                                    | Reference                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Component decomposition, one component per file, folder/file layout, pages, features, hooks placement, naming           | [component-architecture.md](references/component-architecture.md)                         |
| Component design, props/children, state composition, Context, refs, keys, TypeScript props                              | [components-and-state.md](references/components-and-state.md)                             |
| Full hook set, Rules of Hooks, Effects and cleanup, `useEffectEvent`                                                    | [hooks-and-effects.md](references/hooks-and-effects.md)                                   |
| Custom hook extraction, design, return types, placement, cleanup, testing                                               | [custom-hooks.md](references/custom-hooks.md)                                             |
| Async custom hooks: discriminated state, AbortController, stale guards, rendered tests                                  | [async-hooks.md](references/async-hooks.md)                                               |
| External-store subscription hooks with `useSyncExternalStore`, server snapshots, listener cleanup                       | [external-store-hooks.md](references/external-store-hooks.md)                             |
| Memory safety, cleanup by resource type, cancellation, stale responses, bounded caches, SSR/module state                | [memory-safety.md](references/memory-safety.md)                                           |
| Forms and Actions, `useActionState`, `useFormStatus`, `requestFormReset`, progressive enhancement/reset                 | [forms-and-actions.md](references/forms-and-actions.md)                                   |
| FormData narrowing, payload actions, `useOptimistic` error recovery, validation boundaries                              | [forms-validation-and-optimistic.md](references/forms-validation-and-optimistic.md)       |
| Rendering purity, lists, `lazy`, Suspense, `use`, transitions, `useDeferredValue`, `Activity`, `Profiler`, `StrictMode` | [rendering-and-transitions.md](references/rendering-and-transitions.md)                   |
| View transitions, `addTransitionType`, transition types, fragment refs, `FragmentInstance`                              | [view-transitions-and-fragment-refs.md](references/view-transitions-and-fragment-refs.md) |
| React Compiler 1.0 installation/adoption/configuration, manual memo policy, `eslint-plugin-react-hooks` Rules of React  | [compiler-and-lint.md](references/compiler-and-lint.md)                                   |
| Error boundaries, root callbacks, hydration error recovery, `captureOwnerStack`, event/async errors                     | [error-handling.md](references/error-handling.md)                                         |
| Server Components and Server Functions, directives, serialization, Context, `cache`/`cacheSignal`, taint caveats        | [server-components-and-functions.md](references/server-components-and-functions.md)       |
| React DOM client roots, portals, `flushSync`, metadata hoisting, preload APIs                                           | [dom-client-and-resources.md](references/dom-client-and-resources.md)                     |
| Standalone SSR/hydration, server/static rendering, Node/Web Streams, `bootstrapScripts`, `browser()`                    | [ssr-and-hydration.md](references/ssr-and-hydration.md)                                   |
| XSS/sanitization, Trusted Types, CSP nonces, SSR state escaping, secrets/RSC boundaries, taint, error redaction         | [security-and-csp.md](references/security-and-csp.md)                                     |
| Testing Library, `user-event`, async `act`, Strict Mode, Suspense/actions/errors/hydration, compiler-enabled tests      | [testing.md](references/testing.md)                                                       |

Route one or two references per task; do not load every reference "just in case".

## Scope and fallback

**Owns:** React component/hook semantics, architecture, custom/async/external-store hooks, cleanup patterns,
Actions/forms, transitions/Suspense/Activity/ViewTransition, React Compiler, error boundaries, RSC/Server Functions,
React DOM client/server/resource APIs, standalone SSR/hydration, CSP/security boundaries, TypeScript patterns, and
testing.

**Excludes:** Next.js routing/caching/Cache Components/Server Action security; Redux/RTK Query state/cache; Tailwind
syntax; WCAG criteria; Core Web Vitals budgets; general debugging workflow.

**Optional companions:** `react-migration` for upgrade sequencing; `nextjs` for framework routing/caching/Server
Actions; `redux-toolkit` for client state; `rtk-query` for server-state cache; `accessibility` for WCAG/focus;
`web-performance` for budgets; `debugging` for evidence-first debugging. Fallback: use React DOM SSR guidance, native
semantics/labels, measure before optimizing, reproduce before changing a variable.

## Validation

- Typecheck examples with strict TypeScript (`npx tsc --noEmit`) and `@types/react` 19.x; no `any` or suppressions.
- Run lint with `eslint-plugin-react-hooks`; fix Rules-of-React reports instead of suppressing them.
- Run Testing Library/`user-event` tests under `StrictMode`; assert cleanup for Effects, listeners, and requests.
- Confirm one component per file, typed hooks, and cleanup tests for async/object-URL/worker/cache resources.
- Verify version-sensitive claims against official React docs for the installed version; record access dates in sources.
- For render/Effect changes, verify the production build too — Strict Mode double-invocation is dev-only.
