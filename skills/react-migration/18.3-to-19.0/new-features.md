# React 18.3 → 19.0 New Features

**Version:** React 18.3.x → 19.0.x.

## Read this when

- A new React, React DOM, RSC, or static-rendering API appears while preparing or verifying the 18.3 → 19.0 step, or
  `R19.0-12`/`R19.0-13` needs deferred-feature detail.

## Deferred React and RSC features (R19.0-12)

Recognize these as React 19 additions; do not adopt or rewrite working code to use them during the compatibility step:
Actions/async transitions, form `action`/`formAction`, `requestFormReset`, `useActionState`, `useOptimistic`,
`useFormStatus`, `use`, `useDeferredValue` initialValue, Context provider shorthand, ref-as-prop adoption, stable Server
Components/Server Functions, and BigInt rendering. If an existing usage blocks the target, fix only the blocking
compatibility use; leave broader adoption to the `react` skill after the step is accepted.

## Deferred React DOM and static features (R19.0-13)

Recognize and defer document metadata tags, stylesheet precedence, async scripts, resource preloading APIs, custom
elements, static `prerender`/`prerenderToNodeStream`, `inert`, Popover API, `onScrollEnd`, `imageSizes`/`imageSrcSet`,
SVG `transformOrigin`, `fetchPriority` on `img`/`link`, and `<hr>` inside `<select>`. Existing calls to removed DOM APIs
are compatibility work owned by `deprecations-and-removals.md`, not feature adoption.

## Sources

- [React v19 release post](https://react.dev/blog/2024/12/05/react-19) (accessed 2026-12-31).
- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
