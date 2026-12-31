# React 19.0 → 19.1 Deprecations and Removals

**Version:** React 19.0.x → 19.1.x.

## Read this when

- You are checking deprecated or removed APIs, replacement timing, or whether a follow-up should be fixed now or handed
  off during the 19.0 → 19.1 step.

## Verified window

This step's official React 19.1 notes do not introduce a new React API deprecation that requires a broad rewrite.
Required runtime compatibility changes in this window—production dev-only export removal and HTML comment container
removal—are owned by `runtime-compatibility.md`; do not duplicate them here. Existing React 19 removals and deprecations
remain owned by the React 19 upgrade guide and are not a reason to expand this step into unrelated cleanup.

## Timing and handoff

- **Fix now:** only when an existing deprecated or removed API blocks the target or a required gate.
- **Otherwise:** defer. Use the consumer project's issue tracker when one exists; otherwise put it in the change
  description and final handoff. The skill creates no tracking file. Do not turn a deferred deprecation into a broad
  refactor, duplicate another owner's compatibility or behavior instructions, or leave the step when a blocking warning
  or deprecation remains unresolved.

## Sources

- [React 19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0) (accessed 2026-12-31).
- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
