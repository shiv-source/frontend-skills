# React 19.0 → 19.1 Runtime Compatibility

**Version:** React 19.0.x → 19.1.x.

## Read this when

- A `R19.1-01/02/03/04/05/06/10` trigger appears and you need the behavior explanation or resolution.

## Owner Stack behavior (R19.1-01)

React 19.1 adds development-only Owner Stacks and `captureOwnerStack`; 19.1.1 fixes ES2015 `function.name` semantics.

- **Check:** verify dev error overlays and stack snapshots; production diagnostics stay unchanged.
- **Deferred:** do not adopt `captureOwnerStack` during the compatibility step.

## Suspense and hydration behavior (R19.1-02)

Suspense works more broadly across client, server, and hydration; hydration scheduling reduces client rendering, raises
client-boundary priority, renders unfinished boundaries on the client instead of frozen fallbacks, and reduces retry GC
pressure. A spurious “Waiting for Paint” development log is removed.

- **Check:** exercise Suspense in all applicable modes, review fallback/reveal timing and snapshot differences, and
  change app code only for real regressions.

## `useId` format (R19.1-03)

`useId` now returns valid CSS selectors using the `«r123»` format instead of `:r123:`.

- **Affected surfaces:** generated DOM IDs, snapshots, CSS/JS selectors, and hydration mismatches.
- **Check:** confirm server/client render the same tree with the same `identifierPrefix`; update only old colon-format
  assumptions.

## Development effect warning (R19.1-04)

React 19.1 adds a development-only warning for `null`/`undefined` created in `useEffect`, `useInsertionEffect`, or
`useLayoutEffect`. The exact warning text is not published.

- **Check:** capture development warnings, inspect effect setup/cleanup/return behavior, and fix the owning effect
  instead of suppressing the warning.

## Production `act` and container removal (R19.1-05, R19.1-06)

- **Production `act` (`R19.1-05`):** dev-only methods are no longer exported in production; `React.act` is unavailable.
  Keep `act` in test/development code and verify the production build.
- **HTML comment containers (`R19.1-06`):** using an HTML comment as a DOM container is no longer supported. Replace
  comment containers with element containers for `createRoot`/`hydrateRoot` and verify mount and hydration.

## Documented fixes (R19.1-10)

Review empty `href` double warnings, hoistable-root detection when the container is a Document, responsive image
preloads using HTML rather than headers, flattened positional-child key warnings in development, Portal component name
resolution, passive-effect scheduling, dev/prod consistency, React Native Offscreen asserts, and RSC stream hangs,
double-counted pending chunks, and custom error-name replay.

- **Check:** fix only explained failures and review warnings/snapshot differences.

## Sources

- [React 19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
