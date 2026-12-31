---
title: React 19.3 Research
description: Research evidence for React 19.3 APIs, React Compiler, rendering, forms, SSR, and testing considerations.
status: research
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - research
  - react
  - typescript
target: React and React DOM 19.3.x in strict TypeScript.
owner_of: React component and hook semantics, client rendering, React DOM, Actions, transitions, Suspense, the React Compiler workflow, and standalone React SSR primitives.
related:
  - docs/research/index.md
  - docs/research/react-migration.md
  - docs/research/version-matrix.md
---

# React 19.3 Research

## Version timeline

| Release | Date | What matters for the skill |
| --- | --- | --- |
| React 19.0 | 2024-12-05 | Actions and form hooks, `use()`, `ref` as a prop, Context as provider, document metadata, resource preloading APIs, root error callbacks. |
| React 19.2 | 2025-10-01 | `<Activity>`, `useEffectEvent`, `cacheSignal`, Performance Tracks, SSR improvements, `eslint-plugin-react-hooks` v6 rules. |
| React 19.3 | 2026-09-09 | Stable `<ViewTransition>`, `addTransitionType`, Fragment refs, `browser()`, Trusted Types interop, direct `<Context>` in Server Components, stricter Strict Mode hydration effects. |
| React Compiler 1.0 | 2025-10-07 | Stable build-time automatic memoization; a separate package, not part of the React runtime. |

The current patch is 19.3.1 (2026-10-14).

## APIs and rules the skill must cover

### Components, state, and composition

- `ref` is a normal prop in React 19; `forwardRef` is no longer required.
  `ComponentProps<'input'>` already includes `ref`.
- Ref callbacks may return a cleanup function for teardown.
- `useRef` now requires an initial value; use `useRef<T | null>(null)` when the
  value starts empty.
- Prefer composing components and passing data through props or `children`.
  Use Context for data needed by a wide subtree, not as a default replacement
  for explicit props.
- Keep rendering pure. Do not perform side effects, DOM reads for layout, or
  external mutation during render.
- Use stable, domain-based keys for lists; array indexes are unsafe for
  reorderable, removable, or stateful rows.

### Hooks and Effects

- Effects are for synchronizing with external systems, not for deriving state
  or responding to every render. Derive values during render or handle events
  in event handlers when possible.
- Every subscription, timer, listener, observer, or connection created in an
  Effect needs cleanup. `AbortController` is the default cancellation tool for
  fetches started from client code.
- Strict Mode double-invokes Effects in development, including during hydration
  in React 19.3. Cleanup must be idempotent and complete.
- `useEffectEvent` extracts non-reactive "event" logic from an Effect. It always
  reads the latest props and state, must be declared beside its Effect, and
  must not be added to the dependency array. It is not a way to silence lint
  warnings.
- Keep custom hooks focused on reusable behavior, not as a wrapper around a
  single hook. Hooks follow the Rules of Hooks and must be called at the top
  level.
- Cover the remaining current hooks where production apps need them:
  - `useSyncExternalStore` for external stores and browser APIs. `getSnapshot`
    must return a stable value, `subscribe` should be stable, and
    `getServerSnapshot` must match server HTML and initial hydration.
  - `useId` for SSR-safe, collision-free IDs used by labels, ARIA relationships,
    and generated DOM IDs.
  - `useLayoutEffect` for synchronous pre-paint DOM measurement and
    `useInsertionEffect` for CSS-in-JS insertion; both have SSR constraints.
  - `useImperativeHandle` for deliberate imperative ref APIs, `useDebugValue`
    for custom-hook DevTools labels, and `useReducer` for complex state
    transitions.
- Testing helpers and escape hatches belong beside the APIs they exercise:
  `act` in tests, `createPortal` and `flushSync` in the React DOM reference.

### Actions and forms

- `useActionState` manages action state and pending state for form actions.
- `useFormStatus` reads the parent form's submission state from a child.
- `useOptimistic` renders an optimistic UI while an action is pending.
- `<form action={...}>` accepts server or client action functions. Server
  Function execution is framework-owned; React owns the action/form contract.
- Validate and authorize on the server regardless of client-side validation.

### Concurrent rendering, Suspense, and transitions

- Use `use()` for promise or Context reads where it genuinely simplifies
  rendering; handle Suspense boundaries and errors deliberately. React 19.3
  warns when `use` is used incorrectly in a conditional.
- Use `startTransition` for non-urgent state updates, `useDeferredValue` for
  deferring an expensive subtree, and `<Suspense>` for fallbacks around async
  work. State updates after an `await` inside a transition are not Transition
  updates automatically; wrap each post-await update in another
  `startTransition` (documented React limitation). The standalone
  `startTransition` is not tied to a component, so errors go to `reportError`
  instead of an error boundary; `useTransition`'s version can reach an
  enclosing boundary.
- `<Activity mode="hidden">` hides children, unmounts Effects, and defers
  updates while preserving component state. It is useful for background
  pre-rendering and preserving UI state. It is not a general CSS hide/show
  replacement.
- `<ViewTransition>` is stable in 19.3 and animates updates marked as
  Transitions, Suspense reveals, or deferred updates. `addTransitionType` marks
  the cause of a transition so enter/exit animations can differ. It is DOM-only.
- Fragment refs are stable in 19.3. They expose a `FragmentInstance` for
  focusing, observing, and listening across a group of children without adding
  a wrapper element.
- `browser()` from `react-dom` opts a component out of server rendering: it
  suspends on the server and proceeds on the client. Use it for browser-only
  render paths instead of `typeof window` branching that breaks hydration. It
  must be called with `use()` from a Client Component inside a `<Suspense>`
  boundary during SSR; `reason` and `onBrowserBailout` report bailouts.

### React Compiler and Rules-of-React linting

- The compiler handles memoization automatically and reduces the need for
  manual `useMemo`, `useCallback`, and `React.memo`.
- Do not assume the compiler is enabled. Detect the project configuration.
- Manual memoization is justified only for a measured problem, for referential
  stability required by a non-React consumer, or when the compiler is known to
  skip a component.
- Compiler correctness depends on pure components and Rules of React. Fix rule
  violations instead of disabling diagnostics.
- Cover compiler adoption: installation, `target` compatibility, compilation
  modes such as `annotation`/`'use memo'`, runtime `gating`, `panicThreshold`
  (`'none'` in production; stricter values are temporary development debugging),
  `logger`, and debugging skipped or failed compilations. Use the current
  compiler configuration reference for exact option values.
- Cover `eslint-plugin-react-hooks` current flat-config setup and
  compiler-powered rules (purity, immutability, refs, set-state-in-effect,
  manual memoization preservation, and related Rules-of-React checks). Test and
  type-check configuration should not disable these diagnostics to make examples
  pass. Verify rule availability against the stable `eslint-plugin-react-hooks`
  7.1.1 package/changelog; the React docs reference may track a release
  candidate.
- Next.js enables compiler support through `reactCompiler`; it remains an
  explicit opt-in and increases compile time.

## React DOM, resources, SSR, and hydration

- React DOM client APIs include `createRoot` and `hydrateRoot`; `hydrateRoot`
  must receive matching server HTML and initial client state. Root error
  callbacks cover uncaught, caught, and recoverable hydration errors.
- React DOM server APIs include streaming and static rendering. Use
  `renderToPipeableStream` in Node.js and prefer Node Streams over Web Streams
  where possible; cover the static `prerender`/`resume` and Web Streams variants
  with their runtime caveats. `renderToReadableStream` predates React 19.2;
  `prerender`/`prerenderToNodeStream` shipped in React 19.0; `resume` and
  `resumeAndPrerender` arrived in React 19.2. `renderToPipeableStream` has no
  `signal` option (use returned `abort`); `signal` is supported on
  `renderToReadableStream`, `resume`, and `prerender*`. Pass
  `bootstrapScripts`/`bootstrapModules` and match `identifierPrefix` with
  `hydrateRoot` so server HTML hydrates. Legacy string rendering
  (`renderToString` and `renderToStaticMarkup`) is limited and should not be the
  default for apps.
- React 19.2 batches streamed Suspense reveals for a short period to protect
  LCP and align with client rendering; React 19.3 fixes multiple hydration and
  dehydrated Suspense issues.
- React 19 hoists document metadata and resource elements (`<title>`, `<meta>`,
  `<link>`, `<script>`, and `<style>` where supported) and exposes resource
  preloading/preinit APIs: `preconnect`, `prefetchDNS`, `preload`, `preinit`,
  `preloadModule`, and `preinitModule`. Cover their placement, deduplication,
  and SSR behavior; do not duplicate framework-specific asset pipelines.
- `createPortal` renders outside the parent DOM hierarchy while preserving
  React event bubbling and context ownership. `flushSync` forces synchronous
  DOM updates and is an escape hatch; it is forbidden (warns and no-ops) during
  render, in class lifecycles, and in `useEffect`/`useLayoutEffect`, but safe in
  event handlers and browser callbacks. `requestFormReset` belongs with the
  form/action API and is called inside an Action/Transition before awaiting;
  `<form action>` resets uncontrolled fields automatically.
- `browser()` from `react-dom` opts a component out of server rendering: it
  suspends on the server and proceeds on the client. Use it instead of
  `typeof window` branching that breaks hydration.
- Do not read browser globals during render. Read them in Effects, event
  handlers, or explicit client-only components.
- The initial client state must match the server output. Framework-specific
  serialization and request boundaries belong to the framework skill.
- In standalone SSR, per-request state must never live in module scope. This is
  especially important for Redux stores; see
  [redux-toolkit.md](redux-toolkit.md).

## Error handling and recovery

- Error boundaries catch render, lifecycle, and constructor errors in their
  subtree and render fallback UI. They do not catch event-handler errors,
  asynchronous callback errors, or errors thrown after render; those need
  explicit handling or a root error callback.
- Cover class/error-boundary APIs or established libraries, resetting a boundary
  with a key or explicit retry, and keeping fallback UI useful and accessible.
- `createRoot`/`hydrateRoot` accept `onUncaughtError`, `onCaughtError`, and
  `onRecoverableError`; use them to report errors without swallowing the
  recovery path. Hydration recoverable errors include server/client mismatch.
- `captureOwnerStack` is development-only: it is exported only in development
  builds (`undefined` in production) and returns `null` outside render, Effects,
  React event handlers, and root error callbacks. Use a namespace import guarded
  by `process.env.NODE_ENV !== 'production'`; prefer root error callbacks over
  `componentDidCatch` (not a documented call site). Strip component stacks in
  production when they expose implementation details or sensitive data.
- Do not use `suppressHydrationWarning` to hide real mismatches. It is a
  one-level escape hatch for known, intentional differences.
- Suspense and error boundaries should be composed deliberately; an uncaught
  promise rejection or a failed action needs a defined fallback/recovery path.

## Server Components and Server Functions

- React Server Components run ahead of bundling in a separate environment,
  can be `async`, and are not included in the client bundle. There is no
  directive for a Server Component; `'use client'` marks a client module
  boundary, and `'use server'` marks a Server Function.
- Props crossing the server-to-client boundary must be serializable. Context
  providers are created in Client Components and can be rendered by a Server
  Component; Server Components cannot use client-only hooks or browser APIs.
- Server Functions are async functions callable from Client Components, either
  defined inline in a Server Component or exported from a module with a
  top-level `'use server'` directive. They accept serializable arguments and
  return serializable values; forms pass `FormData`.
- The framework or bundler implements the server-reference transport. React
  warns that the underlying RSC bundler/framework APIs are not semver-stable
  across React 19.x minors; do not build a custom RSC framework from these
  internals without pinning versions.
- React's `cache` deduplicates work for a render/request scope; `cacheSignal`
  returns an `AbortSignal | null` in RSC environments (`null` in Client
  Components) for aborting work; `@types/react-dom` augments `CacheSignal` to
  extend `AbortSignal`, and work started outside rendering is not aborted. Both
  are not cross-request caches. Experimental taint APIs (`experimental_taint*`)
  are defense-in-depth, not a replacement for filtering data and authorization.
- Authentication, authorization, input validation, caching, routing, and
  deployment remain framework responsibilities. The Next.js skill owns those
  App Router rules; React owns the component/function semantics.

## Testing

- Prefer React Testing Library's user-centric queries and `user-event` over
  implementation-detail assertions and raw component instances. Use
  `data-testid` only as a fallback and query by role/name/label where possible.
- Wrap direct renders and updates in async `act` when not using Testing
  Library helpers; prefer `await act(async () => ...)`, and ensure the act
  environment flag is configured when testing outside the library.
- Test Strict Mode behavior, Effect setup/cleanup, Suspense fallbacks and
  reveals, actions/optimistic UI, error boundaries, and hydration when those
  behaviors are part of the feature. Mock at network/module boundaries and
  verify cleanup after tests.
- React Compiler does not remove the need to test behavior. Run tests with the
  project's actual compiler configuration and lint rules so compiler-skipped
  components are still covered.
- `<Profiler>` measures render costs in profiling builds/tests; explain its
  semantics and hand off the broader profiling workflow to the debugging skill.
- `StrictMode` is a development aid, not a production wrapper; test behavior
  under it rather than disabling it to hide cleanup bugs.

## TypeScript expectations

- Use React 19 type packages (`@types/react@19`, `@types/react-dom@19`).
- Props should be explicit and narrow. Public component props should be typed;
  avoid `any` and unnecessary casts.
- Generic `ReactElement` props default to `unknown`; supply explicit prop
  generics when reading them.
- Prefer `ComponentProps<typeof Component>` and `ComponentProps<'element'>`
  over handwritten DOM prop types.
- Avoid legacy APIs removed in React 19: `ReactDOM.render` and `findDOMNode`.
- Type event handlers, refs, and action state. Use `unknown` plus validation for
  external input rather than asserting a type.

## Security and safety

- Never pass unsanitized user content to `dangerouslySetInnerHTML`; prefer
  rendering text, and sanitize with a maintained library when HTML is required.
  React 19.3 accepts `TrustedHTML` values so browser Trusted Types policies can
  validate the sink.
- Nonce and CSP integration must cover hoisted scripts/styles and resource
  preloads where the application enables a strict Content Security Policy.
- Do not put secrets or unfiltered personal data in client props, serialized
  SSR state, URLs, error messages, or logs. Component stacks and error causes
  can expose internals; redact them in production reporting.
- Use `useId` for generated DOM IDs instead of random values so server and
  client output match and IDs remain valid for accessibility relationships and
  view transitions.
- Treat external input as `unknown` until validated. Security checks and
  authorization happen on the server/framework, never only in React rendering.

## Scope boundaries

| React skill owns | Other skills own |
| --- | --- |
| Component model, state, hooks, Effects, refs, Context, portals, Error boundaries | Next.js routing, Server Components framework boundary, caching, Server Actions framework rules |
| Actions/forms API, transitions, Suspense, Activity, ViewTransition, compiler and lint | Accessibility semantics and audits; performance metrics and budgets; debugging workflow |
| React Server Components and Server Function API semantics/directives | Next.js App Router RSC integration, request boundaries, caching, and deployment |
| React DOM client/server/resource APIs and SSR/hydration primitives | Redux state architecture and RTK Query cache |
| React TypeScript and testing patterns | Tailwind styling and Next.js build/runtime configuration |

React Server Components are a React feature, but a framework implements their
bundling, `use client`/`use server` file boundary, data loading, security, and
caching. This skill describes the React API semantics and leaves the App Router
contract to the Next.js skill.

## Anti-patterns to call out

- Deriving state in an Effect or syncing props into state with an Effect.
- Missing Effect cleanup, missing `AbortController`, or stale closures hidden
  with disabled lint rules.
- Adding `useEffectEvent` to a dependency array or using it as a general event
  callback.
- Manual `useMemo`/`useCallback` everywhere without measuring or checking the
  compiler.
- Rendering browser-only values on the server and patching after mount.
- Using array index keys for stateful reorderable items.
- Assuming `use client` is needed in every file, or that it makes code
  server-only. It marks a client module boundary.
- Treating `useOptimistic` as server-side authorization or validation.
- Using an error boundary to catch event-handler or async callback errors, or
  suppressing hydration warnings instead of finding the mismatch.
- Returning a new `getSnapshot` object on every call or an unstable `subscribe`
  function to `useSyncExternalStore`.
- Passing unsanitized HTML to `dangerouslySetInnerHTML`, or exposing secrets
  and raw component stacks in client props and logs.
- Testing implementation details, using sync `act` for async updates, or
  leaving mocked resources and Effects un-cleaned after tests.

## Sources

- [React versions](https://react.dev/versions) and
  [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3)
  (accessed 2026-12-30).
- [React 19.2 release notes](https://react.dev/blog/2025/10/01/react-19-2) and
  [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)
  (accessed 2026-12-30).
- [React API reference map](https://react.dev/llms.txt) and
  [React DOM reference](https://react.dev/reference/react-dom)
  (accessed 2026-12-30).
- [captureOwnerStack](https://react.dev/reference/react/captureOwnerStack),
  [useTransition](https://react.dev/reference/react/useTransition),
  [browser](https://react.dev/reference/react-dom/browser),
  [renderToPipeableStream](https://react.dev/reference/react-dom/server/renderToPipeableStream),
  [requestFormReset](https://react.dev/reference/react-dom/requestFormReset), and
  [panicThreshold](https://react.dev/reference/react-compiler/panicThreshold)
  (accessed 2026-12-30).
- [React Server Components](https://react.dev/reference/rsc/server-components)
  and [Server Functions](https://react.dev/reference/rsc/server-functions)
  (accessed 2026-12-30).
- [React Compiler configuration](https://react.dev/reference/react-compiler/configuration),
  [ESLint plugin react-hooks](https://react.dev/reference/eslint-plugin-react-hooks),
  and the stable [eslint-plugin-react-hooks package](https://www.npmjs.com/package/eslint-plugin-react-hooks)
  (accessed 2026-12-30).
- [useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore),
  [act](https://react.dev/reference/react/act), and
  [React DOM common components](https://react.dev/reference/react-dom/components/common)
  (accessed 2026-12-30).
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
  (accessed 2026-12-30).
- [React Developer Tools](https://react.dev/learn/react-developer-tools) and
  [React Compiler](https://react.dev/learn/react-compiler) (accessed
  2026-12-30).
