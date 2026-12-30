# State Debugging (Redux and RTK Query)

**Version:** Redux Toolkit 2.17.0, React Redux 9.3.3, RTK Query, Redux DevTools.

## Read this when

- Investigating Redux state, action flows, RTK Query cache/request behavior, or per-store isolation issues.
- Debugging stale selectors, refetch storms, optimistic update failures, or SSR/Next.js state problems.

## Redux DevTools

`configureStore` enables Redux DevTools by default. Use the DevTools extension to inspect:

- **Action log:** what dispatched, payloads, order, and stack traces; name actions meaningfully (slice/action) so
  workflows are readable.
- **State diff:** exactly which fields changed per action; check for missing reducers, accidental mutations, or
  non-serializable values.
- **Time travel:** replay past states to isolate the action that introduced a bug.
- **Dispatch/import/export:** reproduce an action sequence locally; sanitize state/actions before sharing.

`configureStore` enables Redux DevTools by default in every environment unless you pass
`devTools: process.env.NODE_ENV !== 'production'`; gate it so production builds do not expose state or actions to the
extension. RTK 2.14's `createApiActionSanitizer(api)` is display-only: it appends the `(endpointName)` suffix to
displayed action types and leaves dispatched actions, payload, and meta unchanged, so it does not redact data. For
sensitive data, configure custom `devTools.actionSanitizer`/`stateSanitizer` hooks that strip `payload`,
`meta.arg.originalArgs`, `meta.baseQueryMeta`, and cached query/mutation data before recording or sharing traces.

## RTK Query cache and request inspection

- RTK Query exposes request lifecycle actions (pending/fulfilled/rejected) and cache state in DevTools.
- Use typed cache entry selectors and endpoint selectors (`api.endpoints.x.select(arg)`), not internal state shapes, to
  inspect/read cache entries.
- RTK 2.15 makes RTK Query runtime state **per store**: subscribe counts, timers, running requests, polling, and cache
  lifecycle belong to each store. Cross-request/cross-test leakage is no longer explained by a shared API closure —
  inspect the specific store and its middleware.
- Inspect active subscriptions/refetch triggers: `refetchOnMountOrArgChange`, `refetchOnFocus`/`refetchOnReconnect`
  (with max age), `pollingInterval`, and tag invalidation (`providesTags`/`invalidatesTags`).
- Use `api.util.selectInvalidatedBy`/`selectCachedArgsForQuery` to understand affected entries and `removeQueryData`
  removal behavior.

## Common failure patterns

| Symptom                           | Likely causes to verify                                                                                              |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| No state updates / cache missing  | API reducer or middleware not registered, wrong store instance, action not dispatched                                |
| Duplicate server data             | Server responses stored in slices while RTK Query also caches them                                                   |
| Refetch storm / no refetch        | Overlapping/broad tags, wrong `providesTags`/`invalidatesTags`, unmounted/no subscribers, retention settings         |
| Optimistic update sticks on error | Missing rollback/guarded `undo({ ifUnchanged: true })` or error path swallowed                                       |
| Stale listener closure            | Listener middleware reading stale state; verify with `condition(..., { checkCurrent: true })` or latest `getState()` |
| Action loops / duplicate effects  | Listener/effect dispatching its trigger action again; check matcher/conditions                                       |
| Tests leak timers/subscriptions   | Shared store or not resetting API state; use fresh store per test and `resetApiState()`                              |
| SSR cross-request state leakage   | Module-scope store; verify per-request factory and serialized preloaded state                                        |

## Next.js and SSR boundaries

- Do not debug client Redux state from Server Components: hooks/Context and the store do not run there. Check the
  `'use client'` boundary and which component hosts the store provider first.
- In Next.js App Router, verify the store is created per client in a Client Component provider (not module scope, not in
  `useEffect` seeding) and that Server Actions invalidate Next.js cache tags and client cache separately.
- Hydration mismatches from store state usually come from state seeded asynchronously after mount or different
  server/client serialized state; compare preloaded state shapes and check for non-serializable values.
- For SSR state transfer, verify serialization/escaping and that tokens/PII are excluded before hydration.

## Investigation examples

```ts
// Inspect listener relevance with checkCurrent when debouncing state changes.
listenerMiddleware.startListening({
  actionCreator: itemAdded,
  effect: async (_action, listenerApi) => {
    const stillRelevant = await listenerApi.condition((_action, currentState) => currentState.cart.items.length > 0, {
      timeout: 1000,
      checkCurrent: true,
    })
    if (stillRelevant) {
      console.debug('cart still has items')
    }
  },
})
```

```ts
// Read cached entry through a typed selector rather than internal state paths.
const selector = productsApi.endpoints.getProduct.select('p1')
const entry = selector(store.getState())
console.debug(entry?.status, entry?.data?.name)
```

## Anti-patterns

- Reading/mutating internal RTK Query state shapes or `state.api.queries[...]` directly.
- Assuming a single shared API runtime across stores/tests (pre-2.15 model).
- Logging full Redux state/actions containing tokens or PII to console or issue trackers.
- Debugging Redux inside Server Components or module-scope server stores.
- Suppressing serializability/immutability checks to make DevTools clean.
- Guessing tag behavior without inspecting lifecycle actions/subscriptions.

## Validation

- Capture the action sequence/state diff that reproduces the bug and confirm the fix removes it.
- Verify per-store isolation with two stores/cache instances; confirm tags invalidate expected detail/list entries.
- Test optimistic rollback and streaming/listener cleanup; confirm timers/subscriptions are removed.
- Re-run reproduction in production build where SSR/Next.js caching differs; confirm no hydration warnings.
- Confirm production builds disable DevTools (`devTools: process.env.NODE_ENV !== 'production'`) or apply custom
  sanitizers before recording/sharing evidence; `createApiActionSanitizer` only labels action types.

## Sources

- [Redux DevTools releases](https://github.com/reduxjs/redux-devtools/releases) and
  [Redux Toolkit DevTools configuration](https://redux.js.org/toolkit/api/configureStore) (accessed 2026-12-30).
- [`createApiActionSanitizer`](https://redux.js.org/toolkit/rtk-query/api/createApiActionSanitizer) (accessed
  2026-12-30).
- [RTK Query cache behavior](https://redux.js.org/toolkit/rtk-query/usage/cache-behavior) and
  [request behavior](https://redux.js.org/toolkit/rtk-query/usage/request-behavior) (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) for 2.14 sanitizer/selectors and 2.15
  per-store runtime (accessed 2026-12-30).
- [Redux Toolkit setup with Next.js](https://redux.js.org/usage/nextjs) (accessed 2026-12-30).
