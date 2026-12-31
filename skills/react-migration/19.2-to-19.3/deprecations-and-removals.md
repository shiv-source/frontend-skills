# React 19.2 → 19.3 Deprecations and Removals

**Version:** React 19.2.x → 19.3.x.

## Read this when

- You are checking deprecated or removed APIs, old wording or API assumptions, or whether a follow-up should be fixed
  now or handed off during the 19.2 → 19.3 hop.

## Verified window

This hop's official React 19.3 notes do not introduce a new React runtime API removal or deprecation that requires a
broad rewrite. React 19 removals and deprecations remain owned by the React 19 upgrade guide and are not a reason to
expand this hop into unrelated cleanup. If an existing removed or deprecated API blocks the target build or runtime
gate, fix only the blocking use and explain it in the hop change description; otherwise record a handoff.

## Wording and feature changes

`useActionState` error text changed from “form state” to “action state”; this is a behavior wording change (`R19.3-11`),
not a deprecation. Update only assertions that encode the old wording, and do not broaden error-handling changes.

The stable View Transitions, Fragment Refs, `browser()`, direct Server Component Context, and new DOM surface additions
in this window are optional feature adoption, not required migration work. Recognize them so the agent defers them;
adoption guidance belongs to the `react` skill after the hop.

## Timing and handoff

Fix now only when a deprecated or removed API blocks the target or a required gate. Deferred items use the consumer
project's issue tracker when one exists; otherwise put them in the change description and final handoff. The skill
creates no tracking file. Do not turn a deferred deprecation into a broad refactor, and do not leave the hop when a
blocking warning or deprecation remains unresolved.

## Sources

- [React 19.3 release post](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-31).
- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
