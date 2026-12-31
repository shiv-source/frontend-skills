# React 19.1 → 19.2 Runtime Compatibility

**Version:** React 19.1.x → 19.2.x.

## Read this when

- A `R19.2-01`, `R19.2-03`, `R19.2-04`, `R19.2-06`, or `R19.2-09` trigger appears and you need the behavior explanation
  or resolution.

## Streaming SSR Suspense reveal batching (R19.2-01)

React DOM batches Suspense boundary reveals during streaming SSR to align with client rendering and prepare for reveal
animations, and blocks on Suspensey Fonts during server-rendered content reveal.

- **Affected surfaces:** streaming SSR routes with multiple Suspense boundaries or fonts, fallback replacement order,
  and visual or snapshot tests.
- **Check:** accept the documented batching and font-loading behavior; compare rendered content and fallback states, and
  change app code only for a real regression. No source edit is expected for most apps.

## `useId` prefix change (R19.2-03)

The default `useId` prefix changed from `:r:`/`«r»` to `_r_` so IDs are valid for view-transition and XML names.

- **Affected surfaces:** DOM ID snapshots, CSS/JS selectors assuming old punctuation, and hydration ID mismatches.
- **Check:** confirm server/client render the same tree with the same `identifierPrefix`; update old-prefix assumptions
  only when explained.

## React-owned container warning (R19.2-04)

React DOM warns when a React-owned node is used as a container and also has text content.

- **Affected surfaces:** `createRoot`/`hydrateRoot` targets in templates, tests, and server HTML.
- **Check:** use an empty dedicated root, move existing text into the app tree, and do not suppress the warning.

## Prerender return shape (R19.2-06)

The `react-dom/static` prerender APIs now return a `postponed` state alongside the prelude.

- **Check:** existing callers of `prerender` or `prerenderToNodeStream` must inspect their return handling and adapt to
  the documented shape; verify existing prerender output.
- **Deferred:** new resume/partial pre-rendering APIs are deferred (`R19.2-07`).

## Documented fixes (R19.2-09)

The release includes fixes for Client Actions form-submit crashes, `useDeferredValue` popstate/initial-value bugs,
dehydrated Suspense resuspend, `React.use` in `React.lazy`, `progressiveChunkSize`, nested Suspense SSR, and abort
hangs. It also stops warning for ARIA 1.3 attributes, changes context/component-stack diagnostics, and adjusts
text-hydration wording.

- **Check:** re-run forms, deferred-value, lazy, Suspense, SSR, abort, ARIA, and hydration surfaces. Update snapshots
  only for documented changes; fix explained failures.

## Sources

- [React 19.2 release post](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [`useId` reference](https://react.dev/reference/react/useId) (accessed 2026-12-31).
- [`renderToPipeableStream` reference](https://react.dev/reference/react-dom/server/renderToPipeableStream) (accessed
  2026-12-31).
