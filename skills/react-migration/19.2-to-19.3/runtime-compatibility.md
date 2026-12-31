# React 19.2 → 19.3 Runtime Compatibility

**Version:** React 19.2.x → 19.3.x.

## Read this when

- A `R19.3-01/02/03/04/09/10/11` trigger appears and you need the behavior explanation or resolution.

## Strict Mode hydration and conditional `use` (R19.3-01, R19.3-02)

- **Strict Mode hydration (`R19.3-01`):** React 19.3 double-invokes Effects in Strict Mode during hydration, matching
  client-rendered roots. Affected surfaces are development hydration routes and effects that are not cleanup-idempotent;
  run hydration under Strict Mode with console capture and fix effect setup/cleanup rather than suppressing behavior.
- **Conditional `use()` warning (`R19.3-02`):** a development warning now appears when a component seems to have been
  unblocked by a conditional `use()` call. Inspect conditional suspending reads, move them to valid component
  boundaries, and fix the warning rather than hiding it.

## Forms, resize batching, and transitions (R19.3-03, R19.3-04, R19.3-09)

- **Forms (`R19.3-03`):** `onReset` now fires when React automatically resets a form after a Server Function; `submit`
  events include `submitter`, and `FormData` uses the submitter parameter. Exercise resets, submit handlers, selected
  submitter state, and form payloads; update handlers/tests only where they depended on the old behavior.
- **Resize batching (`R19.3-04`):** resize updates are batched until the next frame. Frame-sensitive tests or handlers
  that assumed one synchronous update per event need review; change code only for the documented batching.
- **Transitions (`R19.3-09`):** transitions render independently instead of being entangled in one render, so a slow
  transition no longer holds up unrelated transitions. Review timing-sensitive tests and change assertions only where
  they encoded the old entanglement.

## Documented fixes and wording (R19.3-10, R19.3-11)

- **Fixes (`R19.3-10`):** re-run affected surfaces for Fast Refresh (`lazy`, `memo`, component kind), context
  propagation through Suspense, `useDeferredValue` recovery, `useSyncExternalStore` in hidden Activity trees,
  `useEffectEvent` latest values in `forwardRef`/`memo`, form status reset, title hoisting, focus restore,
  `FragmentInstance` listener leaks, `<ViewTransition>` Safari/SuspenseList crashes, number input `defaultValue`,
  unchanged `innerHTML`, Deno server hangs, and SSR/RSC fixes. Fix only failures explained by these fixes.
- **Wording (`R19.3-11`):** `useActionState` error text now says “action state” instead of “form state”. Review
  snapshots and log assertions; update only those asserting the old wording, and do not broaden error-handling changes.

## Sources

- [React 19.3 release post](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
