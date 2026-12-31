# React 18.3 → 19.0 New Features

**Version:** React 18.3.x → 19.0.x.

## Read this when

- A new React, React DOM, RSC, or static-rendering API appears while preparing or verifying the 18.3 → 19.0 step, or
  `R19.0-12`/`R19.0-13` needs deferred-feature detail.

## Deferred React and RSC features (R19.0-12)

Recognize these React 19 additions; do not adopt or rewrite working code to use them during the compatibility step:

- Actions and async transitions
- Form `action`/`formAction` and `requestFormReset`
- `useActionState`, `useOptimistic`, `useFormStatus`, and `use`
- `useDeferredValue` initialValue
- Context provider shorthand and ref-as-prop adoption
- Stable Server Components and Server Functions

If an existing usage blocks the target, fix only the blocking compatibility use; leave broader adoption to the `react`
skill after acceptance.

## Deferred React DOM and static features (R19.0-13)

Recognize and defer these additions:

- Document metadata tags
- Stylesheet precedence and async scripts
- Resource preloading APIs
- Custom elements
- Static `prerender` and `prerenderToNodeStream`

Existing calls to removed DOM APIs are compatibility work owned by `deprecations-and-removals.md`, not feature adoption.

## Sources

- [React v19 release post](https://react.dev/blog/2024/12/05/react-19) (accessed 2026-12-31).
- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
