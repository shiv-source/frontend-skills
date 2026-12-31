# React 19.2 → 19.3 Deprecations and Removals

**Version:** React 19.2.x → 19.3.x.

## Read this when

- You are checking deprecated or removed APIs, API assumptions, or whether a follow-up should be fixed now or handed off
  during the 19.2 → 19.3 step.

## Verified window

This step's official React 19.3 notes do not introduce a new React runtime API removal or deprecation that requires a
broad rewrite. React 19 removals and deprecations remain owned by the React 19 upgrade guide and are not a reason to
expand this step into unrelated cleanup. If an existing removed or deprecated API blocks the target build or runtime
gate, fix only the blocking use and explain it in the step change description; otherwise record a handoff.

## Timing and handoff

- **Fix now:** only when an existing deprecated or removed API blocks the target or a required gate.
- **Otherwise:** defer. Use the consumer project's issue tracker when one exists; otherwise put it in the change
  description and final handoff. The skill creates no tracking file. Do not turn a deferred deprecation into a broad
  refactor, duplicate another owner's compatibility or behavior instructions, or leave the step when a blocking warning
  or deprecation remains unresolved.

## Sources

- [React 19.3 release post](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-31).
- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
