# React 19.1 → 19.2 Deprecations and Removals

**Version:** React 19.1.x → 19.2.x.

## Read this when

- You are checking deprecated or removed APIs, a legacy lint configuration, or whether a follow-up should be fixed now
  or handed off during the 19.1 → 19.2 hop.

## Verified window

This hop's official React 19.2 notes do not introduce a new React runtime API removal or deprecation that requires a
broad rewrite. React 19 removals and deprecations (for example legacy DOM APIs, `element.ref`, and
`react-test-renderer`) remain owned by the React 19 upgrade guide and are not a reason to expand this hop into a general
cleanup. If an existing removed or deprecated API blocks the target build or runtime gate, fix only the blocking use and
explain it in the hop change description; otherwise record a handoff.

## Tooling compatibility

`eslint-plugin-react-hooks` v6 changes the `recommended` preset to flat config by default and keeps `recommended-legacy`
for legacy configurations. This is a tooling compatibility shift, not a requirement to adopt new compiler-powered rules
during the hop. Fix now only if the existing lint tool cannot install, parse, or build against the target and the change
is required to pass. Use the legacy preset only as a temporary compatibility choice, not as a permanent diagnostic
suppress. Optional rule adoption and React Compiler upgrades are separate tasks.

## Prerender compatibility

The `react-dom/static` prerender return-shape change is a required compatibility fix for existing callers (`R19.2-06`),
not a deprecation. Update existing callers for the documented return shape during the hop; adopting the new resume and
partial pre-rendering APIs is deferred.

## Timing and handoff

Deferred deprecations use the consumer project's issue tracker when one exists; otherwise put them in the change
description and final handoff. The skill creates no tracking file. Do not turn a deferred deprecation into a broad
refactor, and do not start the next hop while a blocking deprecation or warning remains unresolved.

## Sources

- [React 19.2 release post](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-31).
- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
