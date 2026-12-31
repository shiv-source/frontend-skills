# React 19.2 → 19.3 New Features

**Version:** React 19.2.x → 19.3.x.

## Read this when

- A new React, React DOM, RSC, or browser-only API appears while preparing or verifying the 19.2 → 19.3 step, or
  `R19.3-07`/`R19.3-08` needs deferred-feature detail.

## Deferred React, DOM, and RSC features (R19.3-07)

Recognize and defer:

- Stable `<ViewTransition>` and `addTransitionType`
- Fragment Refs
- `browser()` and the `onBrowserBailout` server option
- Direct Server Component `<Context>` rendering
- `<Activity>` in Flight

Do not adopt or rewrite working code for them during the compatibility step. Trusted Types pass-through is
compatibility/security work owned by `security.md` (`R19.3-05`), not a reason to add a new policy.

## Deferred DOM surface additions (R19.3-08)

Recognize and defer:

- `onFullscreenChange`/`onFullscreenError`
- `maskType`
- Module `fetchPriority`
- The `credentialless` iframe attribute

Do not adopt them during the step; leave adoption guidance to the `react` skill after acceptance.

## Sources

- [React 19.3 release post](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [`browser`](https://react.dev/reference/react-dom/browser) (accessed 2026-12-31).
