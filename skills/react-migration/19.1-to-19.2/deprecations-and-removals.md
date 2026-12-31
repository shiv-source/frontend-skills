# React 19.1 → 19.2 Deprecations and Removals

**Version:** React 19.1.x → 19.2.x.

## Read this when

- You are checking deprecated or removed APIs, a legacy lint configuration, or whether a follow-up should be fixed now
  or handed off during the 19.1 → 19.2 step.

## Verified window

This step's official React 19.2 notes do not introduce a new React runtime API removal or deprecation that requires a
broad rewrite. React 19 removals and deprecations (for example legacy DOM APIs, `element.ref`, and
`react-test-renderer`) remain owned by the React 19 upgrade guide and are not a reason to expand this step into a
general cleanup. If an existing removed or deprecated API blocks the target build or runtime gate, fix only the blocking
use and explain it in the step change description; otherwise record a handoff.

## Timing and handoff

- **Fix now:** only when an existing deprecated or removed API blocks the target or a required gate.
- **Otherwise:** defer. Use the consumer project's issue tracker when one exists; otherwise put it in the change
  description and final handoff. The skill creates no tracking file. Do not turn a deferred deprecation into a broad
  refactor, duplicate another owner's compatibility or tooling instructions, or start the next step while a blocking
  deprecation or warning remains unresolved.

## Sources

- [React 19.2 release post](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-31).
- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
