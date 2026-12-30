---
name: react
description:
  Use when building, reviewing, or debugging React 19 applications — component architecture and file layout, one
  component per file, custom hooks and Effects, memory and cleanup safety, components and state, Actions and forms,
  transitions and Suspense, React Compiler and Rules-of-React linting, error boundaries, RSC and Server Function
  semantics, React DOM SSR and hydration, or React testing.
---

# React 19 Engineering

**Version:** React 19.3.1, React DOM 19.3.1, React Compiler 1.0.0, TypeScript 7.1.2 (strict).

Apply current React 19 patterns: pure components, Effects only to synchronize with external systems, Actions for forms,
transitions for non-urgent work, and the compiler for memoization instead of blanket manual memo hooks. React owns React
API semantics; a framework such as Next.js owns routing, caching, Server Action transport, and deployment.

## Project check

Inspect the project before applying guidance:

- **Versions:** check `react` and `react-dom` in `package.json`; require 19.3+. Treat 19.0–19.2 projects as below the
  gate: route them to the React upgrade guide and do not use 19.2/19.3-only APIs (`Activity`, `useEffectEvent`,
  `<ViewTransition>`, `addTransitionType`, fragment refs, `browser()`). Require `@types/react` 19.x and
  `@types/react-dom` 19.x.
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
| Full hook set, Rules of Hooks, Effects and cleanup, `useEffectEvent`, external stores                                   | [hooks-and-effects.md](references/hooks-and-effects.md)                                   |
| Custom hook extraction, design, return types, placement, cleanup, testing                                               | [custom-hooks.md](references/custom-hooks.md)                                             |
| Memory safety, cleanup by resource type, cancellation, stale responses, bounded caches, SSR/module state                | [memory-safety.md](references/memory-safety.md)                                           |
| Forms and Actions, `useActionState`, `useFormStatus`, `useOptimistic`, `requestFormReset`, validation boundaries        | [forms-and-actions.md](references/forms-and-actions.md)                                   |
| Rendering purity, lists, `lazy`, Suspense, `use`, transitions, `useDeferredValue`, `Activity`, `Profiler`, `StrictMode` | [rendering-and-transitions.md](references/rendering-and-transitions.md)                   |
| View transitions, `addTransitionType`, transition types, fragment refs, `FragmentInstance`                              | [view-transitions-and-fragment-refs.md](references/view-transitions-and-fragment-refs.md) |
| React Compiler 1.0 adoption and configuration, manual memo policy, `eslint-plugin-react-hooks` Rules of React           | [compiler-and-lint.md](references/compiler-and-lint.md)                                   |
| Error boundaries, root error callbacks, hydration recovery, `captureOwnerStack`, event and async errors                 | [error-handling.md](references/error-handling.md)                                         |
| Server Components and Server Functions, directives, serialization, Context, `cache`/`cacheSignal`, taint caveats        | [server-components-and-functions.md](references/server-components-and-functions.md)       |
| React DOM client roots, portals, `flushSync`, metadata hoisting, preload APIs, CSP and Trusted Types                    | [dom-client-and-resources.md](references/dom-client-and-resources.md)                     |
| Standalone SSR/hydration, server/static rendering, Node/Web Streams, `bootstrapScripts`, `browser()`                    | [ssr-and-hydration.md](references/ssr-and-hydration.md)                                   |
| Testing Library, `user-event`, async `act`, Strict Mode, Suspense/actions/errors/hydration, compiler-enabled tests      | [testing.md](references/testing.md)                                                       |

Route one or two references per task. Do not load every reference "just in case".

## Scope and fallback

**Owns:** React component and hook semantics, component architecture and file organization, custom-hook design, runtime
memory safety and cleanup patterns, client rendering, Actions/forms API contract, transitions, Suspense, Activity,
ViewTransition, React Compiler, error boundaries, RSC and Server Function API semantics, React DOM
client/server/resource APIs, standalone SSR/hydration, React TypeScript patterns, and React testing.

**Excludes:** Next.js App Router routing, caching, Cache Components, Server Action framework security; Redux Toolkit
store design; RTK Query cache; Tailwind syntax; WCAG criteria; Core Web Vitals budgets; general debugging workflow.

**Optional companions (named, not required):** `nextjs` for framework routing/caching/Server Action rules;
`redux-toolkit` for client state architecture; `rtk-query` for server-state cache; `accessibility` for WCAG and
keyboard/focus requirements; `web-performance` for measurement and budgets; `debugging` for evidence-first
investigation. When a companion is unavailable, apply this skill's local floor: use React DOM SSR guidance here for SSR,
native semantics and labels for accessibility, measure before optimizing, and reproduce before changing one variable
when debugging.

## Validation

- Typecheck examples with strict TypeScript (`npx tsc --noEmit`) using `@types/react` 19.x; keep examples free of `any`
  and type-suppression comments.
- Run the project's lint with `eslint-plugin-react-hooks` enabled; fix Rules-of-React reports instead of suppressing
  them.
- Run component and interaction tests with Testing Library and `user-event`; exercise the feature under `StrictMode` and
  assert cleanup behavior for Effects, listeners, and requests.
- Confirm component files export one component, page entries stay thin, and custom hooks expose typed contracts with
  explicit cleanup; test unmount, cancellation, stale-response, object-URL, worker, and bounded-cache behavior where
  those resources are used.
- Verify behavior against official React documentation for the installed version. Re-check version-sensitive APIs before
  changing guidance; record the verified date in sources.
- When changing a component's render or Effects, verify the production build as well as development — Strict Mode
  double-invocation is expected during development, not production.
