# Upgrading Redux Toolkit and React Redux

**Version:** Redux Toolkit 2.17.0, React Redux 9.3.3, Redux 5, Immer 11, Reselect 5, TypeScript 7.1.2 (strict).

## Read this when

- Upgrading below the Redux Toolkit 2.17 / React Redux 9.3 floor or migrating legacy Redux/RTK code.
- Using the 2.14–2.17 feature gates without assuming APIs on older versions.

## Upgrade path

1. Record installed `@reduxjs/toolkit`, `react-redux`, `redux`, `immer`, `reselect`, and TypeScript versions; require
   TypeScript ≥ 5.4 (7.1 supported).
2. Run the official codemods where applicable (`npx @reduxjs/rtk-codemods` with the relevant transform, e.g. createSlice
   builder callbacks and createReducer updates) on a clean branch, then review every diff.
3. Upgrade RTK 2.x with React Redux 9.3.x, Redux 5, Immer 11, and Reselect 5; React Redux 9 requires React 18+ and
   removes legacy `connect`/store subscription patterns. Run typecheck and tests after each package group.
4. Migrate `extraReducers` to the builder callback form, object-syntax thunks/reducers to the modern APIs, and
   middleware to callback syntax with `Tuple` where order matters. Use `UnknownAction` instead of `AnyAction`.
5. Below the floor, do not use 2.14–2.17 APIs (`combineSlices` lazy injection/selectors, guarded optimistic undo,
   `retry`, `removeQueryData`, 2.15 per-store RTK Query runtime, 2.16 `checkCurrent`/`upsert` options, 2.17 Promise
   `upsertQueryData`/`nanoid` guidance) until upgraded; give migration-only guidance.

## 2.14–2.17 feature gates

- **2.14:** cache entry selectors, DevTools action sanitizer (display-only labeler), `Draft` type ownership, guarded
  optimistic updates foundation.
- **2.15:** RTK Query runtime state per store; do not rely on shared API closure state across stores.
- **2.16:** listener `condition(..., { checkCurrent: true })`, guarded optimistic `undo({ ifUnchanged: true })`,
  `upsertQueryEntries` options, `removeQueryData`.
- **2.17:** Promise support in `upsertQueryData` and current listener/thunk typing improvements.
- RTK-owned `Draft` comes from `@reduxjs/toolkit`; RTK Query cache `Patch` comes from `@reduxjs/toolkit/query` (do not
  import Immer types directly).

## Anti-patterns

- Copying pre-2.x `extraReducers` object syntax, `AnyAction`, or legacy middleware tuples into current code.
- Upgrading only RTK while leaving incompatible React Redux/Redux/Immer/Reselect majors.
- Ignoring codemod diffs or using new 2.14–2.17 APIs in sub-floor projects.
- Keeping `next-redux-wrapper` Pages Router patterns in App Router apps (follow the `rtk-query` skill's SSR limits).

## Validation

- `npx tsc --noEmit` with strict TypeScript and no `any`; run unit/component/SSR tests after upgrades.
- Confirm codemod changes preserve action payloads, reducer purity, middleware ordering, and SSR store isolation.
- Re-check package versions against the version matrix and official migration guide; record the access date.

## Sources

- [Migrating to Redux Toolkit 2.x](https://redux.js.org/usage/migrations/migrating-rtk-2) (accessed 2026-12-30).
- [Redux Toolkit createSlice](https://redux.js.org/toolkit/api/createSlice) and
  [configureStore](https://redux.js.org/toolkit/api/configureStore) (accessed 2026-12-30).
- [Redux style guide](https://redux.js.org/style-guide/) (accessed 2026-12-30).
- [`@reduxjs/toolkit` on npm](https://www.npmjs.com/package/@reduxjs/toolkit) and
  [`react-redux` on npm](https://www.npmjs.com/package/react-redux) (accessed 2026-12-30).
