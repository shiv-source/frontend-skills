# React 19.2 → 19.3 Runtime Compatibility

**Version:** React 19.2.x → 19.3.x.

## Read this when

- A `R19.3-01/02/03/04/09/10/11` trigger appears and you need the behavior explanation or resolution.

## Strict Mode hydration and conditional `use` (R19.3-01, R19.3-02)

React 19.3 double-invokes Effects in Strict Mode during hydration, matching client-rendered roots. Affected surfaces are
development hydration routes and effects that are not cleanup-idempotent. Run hydration under Strict Mode with console
capture; fix effect setup/cleanup rather than suppressing behavior.

A development warning appears when a component suspended via `use()` in a previous render then did not call `use()` when
it finished—typically code reading `promise.status`/`promise.value` and bypassing `use()`. Conditional `use()` is valid;
always call `use()` for the same promise on every render. If the stack points to a library, upgrade/patch it or record a
handoff; do not rewrite valid app code or suppress the warning.

## Forms, resize batching, and transitions (R19.3-03, R19.3-04, R19.3-09)

`onReset` now fires when React automatically resets a form after a Server Function; `submit` events include `submitter`,
and `FormData` uses the submitter parameter. Exercise resets, submit handlers, selected submitter state, and form
payloads; update handlers/tests only where they depended on the old behavior.

Resize updates are batched until the next frame. Frame-sensitive tests or handlers that assumed one synchronous update
per event need review; change code only for the documented batching.

Transitions now render independently instead of being entangled in one render, so a slow transition no longer holds up
unrelated transitions. Review timing-sensitive transition tests and change assertions only where they encoded the old
entanglement.

## Documented fixes and wording (R19.3-10, R19.3-11)

Re-run affected surfaces for Fast Refresh (`lazy`, `memo`, component kind), context propagation through Suspense,
`useDeferredValue` recovery, `useSyncExternalStore` in hidden Activity trees, `useEffectEvent` latest values in
`forwardRef`/`memo`, form status reset, title hoisting, focus restore, `FragmentInstance` listener leaks,
`<ViewTransition>` Safari/SuspenseList crashes, Strict Mode moved-children effects, `<select>` parser rules, synthetic
`toggle` `source`, number input `defaultValue`, unchanged `innerHTML`, Deno server hangs, and SSR/RSC fixes. Fix only
failures explained by these fixes.

`useActionState` error text now says “action state” instead of “form state”. Review snapshots and log assertions; update
only those asserting the old wording. Do not broaden error-handling changes.

## Sources

- [React 19.3 release post](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-31).
- [`use` reference](https://react.dev/reference/react/use) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
