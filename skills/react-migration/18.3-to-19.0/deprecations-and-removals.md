# React 18.3 → 19.0 Deprecations and Removals

**Version:** React 18.3.x → 19.0.x.

## Read this when

- You are removing a legacy API, checking new deprecations, or deciding fix vs handoff for 18.3 → 19.0.

## Removed legacy React APIs (R19.0-01)

- `propTypes` and function-component `defaultProps` are ignored; use TypeScript/types and ES default parameters. Class
  `defaultProps` remains supported.
- Legacy Context (`contextTypes`/`getChildContext`) is removed; migrate to `createContext` and `contextType`.
- String refs are removed; use callback refs or `createRef`.
- Module pattern factories and `React.createFactory` are removed; return JSX/elements directly.
- `React.unstable_act` is removed; import `act` from `react`.
- `react-test-renderer/shallow` is removed; install `react-shallow-renderer` or migrate tests to Testing Library.
- `react-is` removes the deprecated `isConcurrentMode` and `isAsyncMode` helpers; remove reliance on them.
- UMD builds are removed; use an ESM build or ESM CDN instead of a UMD script.
- Libraries importing React internals (`SECRET_INTERNALS...`) must update; not a public API.

## Removed legacy React DOM APIs (R19.0-02)

- `react-dom/test-utils` moves `act` to `react` and removes the other utilities; the legacy `act` re-export is
  deprecated and will be removed later; import `act` from `react`.
- `ReactDOM.render` and `ReactDOM.hydrate` are removed; migrate to `createRoot` and `hydrateRoot`.
- `ReactDOM.unmountComponentAtNode` is removed; use `root.unmount()`.
- `ReactDOM.findDOMNode` is removed; use DOM refs.
- `renderToNodeStream` and `renderToStaticNodeStream` are removed from `react-dom/server`; use `renderToPipeableStream`
  (Node) or `renderToReadableStream` (Web Streams/edge), and `prerender`/`prerenderToNodeStream` for static rendering.
- Removed unstable DOM APIs (`unstable_flushControlled`, `unstable_createEventHandle`,
  `unstable_renderSubtreeIntoContainer`, `unstable_runWithPriority`) have no replacement; remove their use.

## New deprecations (R19.0-03)

`element.ref` access warns (`Accessing element.ref is no longer supported. ref is now a regular prop…`); read
`element.props.ref`. `react-test-renderer` logs a deprecation warning and uses concurrent rendering; migrate tests to
`@testing-library/react` or another supported approach.

## Timing and handoff

Fix now only when a removed or deprecated API blocks the target, build, or tests. Otherwise defer to the project issue
tracker or the change description/final handoff; create no tracking file. Do not turn the step into a testing or
architecture rewrite, or duplicate runtime, tooling, or security instructions owned elsewhere.

## Sources

- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) and
  [`renderToNodeStream` reference](https://react.dev/reference/react-dom/server/renderToNodeStream) (accessed
  2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
