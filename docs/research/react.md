# React 19.3 Research

**Verified:** 2026-12-30  
**Target:** React and React DOM 19.3.x in strict TypeScript.  
**Owner of:** React component and hook semantics, client rendering, React DOM,
Actions, transitions, Suspense, the React Compiler workflow, and standalone
React SSR primitives.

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

### Actions and forms

- `useActionState` manages action state and pending state for form actions.
- `useFormStatus` reads the parent form's submission state from a child.
- `useOptimistic` renders an optimistic UI while an action is pending.
- `<form action={...}>` accepts server or client action functions. Server
  Function execution is framework-owned; React owns the action/form contract.
- Validate and authorize on the server regardless of client-side validation.
- Use `use()` for promise or Context reads where it genuinely simplifies
  rendering; handle Suspense boundaries and errors deliberately. React 19.3
  warns when `use` is used incorrectly in a conditional.

### Concurrent rendering, Suspense, and transitions

- Use `startTransition` for non-urgent state updates, `useDeferredValue` for
  deferring an expensive subtree, and `<Suspense>` for fallbacks around async
  work.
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
  render paths instead of `typeof window` branching that breaks hydration.

### React Compiler

- The compiler handles memoization automatically and reduces the need for
  manual `useMemo`, `useCallback`, and `React.memo`.
- Do not assume the compiler is enabled. Detect the project configuration.
- Manual memoization is justified only for a measured problem, for referential
  stability required by a non-React consumer, or when the compiler is known to
  skip a component.
- Compiler correctness depends on pure components and Rules of React. Fix rule
  violations instead of disabling diagnostics.
- Next.js enables compiler support through `reactCompiler`; it remains an
  explicit opt-in and increases compile time.

## Standalone SSR and hydration

- React's server APIs and client hydration APIs own the standalone React path:
  `hydrateRoot` on the client and streaming server rendering on the server.
- React docs recommend Node Streams APIs in Node.js over Web Streams for SSR
  (`renderToPipeableStream`, `prerenderToNodeStream`, and resume variants):
  Node streams are faster in Node and Web Streams do not compress by default.
- React 19.2 batches streamed Suspense reveals for a short period to protect
  LCP and align with client rendering; React 19.3 fixes multiple hydration and
  dehydrated Suspense issues.
- Do not read browser globals during render. Read them in Effects, event
  handlers, or explicit client-only components; `browser()` is the React 19.3
  primitive for an SSR opt-out.
- The initial client state must match the server output. Framework-specific
  serialization and request boundaries belong to the framework skill.
- In standalone SSR, per-request state must never live in module scope. This is
  especially important for Redux stores; see
  [redux-toolkit.md](redux-toolkit.md).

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

## Scope boundaries

| React skill owns | Other skills own |
| --- | --- |
| Component model, state, hooks, Effects, refs, Context | Next.js routing, Server Components boundary, caching, Server Actions framework rules |
| Actions/forms API, transitions, Suspense, Activity, ViewTransition, compiler | Accessibility semantics and audits; performance metrics and budgets; debugging workflow |
| Standalone React DOM SSR and hydration primitives | Redux state architecture and RTK Query cache |
| React TypeScript patterns | Tailwind styling and Next.js build/runtime configuration |

React Server Components are a React feature, but a framework implements their
bundling, `use client`/`use server` file boundary, data loading, and caching.
This skill should describe the React API semantics and leave the App Router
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

## Sources

- [React versions](https://react.dev/versions) (accessed 2026-12-30).
- [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3)
  (accessed 2026-12-30).
- [React 19.2 release notes](https://react.dev/blog/2025/10/01/react-19-2)
  (accessed 2026-12-30).
- [React Compiler](https://react.dev/learn/react-compiler),
  [React Developer Tools](https://react.dev/learn/react-developer-tools), and
  [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)
  (accessed 2026-12-30).
