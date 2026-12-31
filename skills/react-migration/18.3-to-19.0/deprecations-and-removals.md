# React 18.3 → 19.0 Deprecations and Removals

**Version:** React 18.3.x → 19.0.x.

## Read this when

- You are removing a legacy React or React DOM API, resolving 18.3 deprecation warnings, checking new deprecations, or
  deciding whether to fix now or record a handoff during the 18.3 → 19.0 step.

## Removed legacy React APIs (R19.0-01)

- `propTypes` and function-component `defaultProps` are ignored; migrate to TypeScript/types and ES default parameters.
  Class `defaultProps` remains supported.
- Legacy Context (`contextTypes`/`getChildContext`) is removed; migrate to `createContext` and `contextType`.
- String refs are removed; use callback refs or `createRef`.
- Module pattern factories and `React.createFactory` are removed; return JSX/elements directly.
- `react-test-renderer/shallow` is removed; install `react-shallow-renderer` or migrate tests to Testing Library.
- `react-is` removes the deprecated `isConcurrentMode` and `isAsyncMode` helpers; remove reliance on them.
- UMD builds are removed; use an ESM build or ESM CDN instead of a UMD script.
- Libraries importing React internals (`SECRET_INTERNALS...`) must update after the secret suffix rename; this is not
  public compatibility API.

## Removed legacy React DOM APIs (R19.0-02)

- `react-dom/test-utils` moves `act` to `react` and removes the other utilities; the legacy `act` re-export is
  deprecated and will be removed later, so import `act` from `react` instead.
- `ReactDOM.render` and `ReactDOM.hydrate` are removed; migrate to `createRoot` and `hydrateRoot`.
- `ReactDOM.unmountComponentAtNode` is removed; use `root.unmount()`.
- `ReactDOM.findDOMNode` is removed; use DOM refs.
- `renderToStaticNodeStream` is removed from `react-dom/server`; migrate to the streaming or static server APIs.
- Removed unstable DOM APIs (`unstable_flushControlled`, `unstable_createEventHandle`,
  `unstable_renderSubtreeIntoContainer`, `unstable_runWithPriority`) have no compatibility path; remove their use.

## New deprecations (R19.0-03)

- `element.ref` access warns (`Accessing element.ref is no longer supported. ref is now a regular prop…`); read
  `element.props.ref` instead.
- `react-test-renderer` logs a deprecation warning and uses concurrent rendering; migrate tests to
  `@testing-library/react` or another supported testing approach.

## Timing and handoff

- **Fix now:** only when a removed or deprecated API blocks the target, build, or tests.
- **Otherwise:** defer. Use the consumer project's issue tracker when one exists; otherwise put it in the change
  description and final handoff. The skill creates no tracking file.
- **Keep the step bounded:** do not turn it into a broad testing or architecture rewrite, and do not duplicate runtime,
  tooling, or security instructions.

## Sources

- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
