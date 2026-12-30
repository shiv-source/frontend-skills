# Large Store Architecture

**Version:** Redux Toolkit 2.17.0, React Redux 9.3.3, TypeScript 7.1.2 (strict).

## Read this when

- Structuring feature folders, slice boundaries, selector co-location, lazy-loaded slices, or normalization in a large
  app.
- Deciding undo/redo boundaries or keeping Redux from becoming a global dumping ground.

## Feature folders and slice boundaries

Colocate each feature's slice, selectors, actions, listener middleware registration, and tests under
`app/features/<feature>/`; keep cross-feature domain types in a shared `types/`/`entities/` module and avoid importing
feature internals across boundaries. One slice owns one domain concern and its reducers/actions expose intentful
commands, not raw setters.

- Keep server responses in the server-state cache (RTK Query/framework); Redux slices hold shared client state or
  normalized entity IDs.
- Selectors stay next to the slice (or in a dedicated feature selectors module) and use
  `createSelector.withTypes<RootState>()`; avoid circular runtime imports by importing `RootState` type-only or moving
  selectors out.
- Use `combineSlices` + lazy injection only for genuinely code-split feature slices; keep an eager root reducer as the
  default. Augment `LazyLoadedSlices` and call `injectInto(rootReducer)`/`rootReducer.inject(lazySlice)` at runtime;
  `inject` does not dispatch any actions. Optional lazy root keys and selector proxy behavior require explicit typing,
  and `overrideExisting` should stay off/false unless intentional.
- Decide undo/redo scope per slice/action list (for example editor history only) rather than wrapping the whole store;
  exclude non-deterministic/remote state from history and keep action granularity intentional.
- Normalize entities with `createEntityAdapter` at the boundary; avoid deeply nested duplicated objects. For very large
  lists, select only visible IDs and memoize derived rows with bounded caches.

## Boundary checklist

- Map each state field to an owner (slice), readers (selectors), and writers (actions/thunks/listeners).
- Verify no feature imports another feature's reducer; use actions/selectors or composition at the app layer.
- Test concurrent per-request stores and lazy slice injection; document any `overrideExisting` decision.
- Profile re-renders and memory for large collections; use selector granularity and pagination/virtualization.

## Anti-patterns

- One giant `appSlice` with unrelated fields; feature-to-feature reducer imports.
- Global Redux for transient form/URL/local state; storing server responses in slices.
- Lazy injection without type augmentation/runtime loading; undo/redo over remote/non-serializable state.

## Validation

- Typecheck strict with no `any`; verify `RootState` includes lazy slices where needed and selectors stay typed.
- Test lazy slice injection, selectors, undo/redo boundaries, and per-request store isolation.
- Profile component re-renders and memory for large lists; verify bounded caches/eviction.

## Sources

- [Redux style guide](https://redux.js.org/style-guide/) and
  [code structure FAQ](https://redux.js.org/faq/code-structure) (accessed 2026-12-30).
- [Redux Toolkit `combineSlices`](https://redux.js.org/toolkit/api/combineSlices) and
  [`createEntityAdapter`](https://redux.js.org/toolkit/api/createEntityAdapter) (accessed 2026-12-30).
- [Deriving data with selectors](https://redux.js.org/usage/deriving-data-selectors) (accessed 2026-12-30).
