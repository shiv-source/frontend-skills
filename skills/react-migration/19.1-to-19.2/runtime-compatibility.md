# React 19.1 → 19.2 Runtime Compatibility

**Version:** React 19.1.x → 19.2.x.

## Read this when

- A `R19.2-01`, `R19.2-03`, `R19.2-04`, `R19.2-06`, or `R19.2-09` trigger appears and you need the behavior explanation
  or resolution.

## Streaming SSR Suspense reveal batching (R19.2-01)

React DOM now batches Suspense boundary reveals during streaming SSR to align with client rendering and prepare for
reveal animations. Affected surfaces are streaming SSR routes with multiple Suspense boundaries, fallback replacement
order, and visual or snapshot tests. Accept the documented batching behavior; compare rendered content and fallback
states, and change app code only for a real regression. No source edit is expected for most apps.

## `useId` prefix change (R19.2-03)

The default `useId` prefix changed from `:r:`/`«r»` to `_r_` so generated IDs are valid for view-transition names and
XML names. Affected surfaces are DOM ID snapshots, CSS or JavaScript selectors that assume the old punctuation, and
hydration ID mismatches. Confirm server and client render the same tree with the same `identifierPrefix`; review and
update old-prefix assumptions only when the diff is explained by this change.

## React-owned container warning (R19.2-04)

React DOM warns when a React-owned node is used as a container and also has text content. Affected surfaces are
`createRoot`/`hydrateRoot` targets in templates, tests, and server HTML. Use an empty dedicated root element, move
existing text into the app tree, and do not suppress the warning.

## Prerender return shape (R19.2-06)

The `react-dom/static` prerender APIs now return a `postponed` state alongside the prelude for the new resume APIs.
Existing callers of `prerender` or `prerenderToNodeStream` must inspect their return handling and adapt to the
documented shape. Verify existing prerender output; treat `resume`, `resumeToPipeableStream`, `resumeAndPrerender`, and
`resumeAndPrerenderToNodeStream` adoption as optional and deferred.

## Documented fixes (R19.2-09)

The verified release includes fixes for Client Actions form-submit crashes, `useDeferredValue` popstate and
initial-value bugs, dehydrated Suspense resuspend behavior, `React.use` inside `React.lazy`, the `progressiveChunkSize`
SSR option, nested Suspense SSR, and hanging after abort. Re-run the matching forms, deferred-value, lazy, Suspense,
SSR, and abort surfaces. Fix only failures explained by these documented fixes; do not change passing code.

## Sources

- [React 19.2 release post](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [`useId` reference](https://react.dev/reference/react/useId) (accessed 2026-12-31).
- [`renderToPipeableStream` reference](https://react.dev/reference/react-dom/server/renderToPipeableStream) (accessed
  2026-12-31).
