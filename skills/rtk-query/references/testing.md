# Testing RTK Query

**Version:** RTK Query (Redux Toolkit 2.17.0), React Redux 9.3.3, Vitest 5.1.x, Testing Library 16.3.x, TypeScript
7.1.2.

## Read this when

- Writing tests for endpoints, hooks, cache lifecycle, invalidation, mutations, optimistic updates, or streaming.
- Preventing timer/subscription leakage between tests.

## Fresh store per test

Create a fresh store per test; never share a module-scope store. RTK 2.15's per-store runtime prevents cross-test
timer/subscription state from leaking through shared API objects, but shared stores still leak state. Use
`resetApiState` between tests when reusing a store, or prefer a new store instance for every test.

```ts
// app/services/testUtils.ts
import { configureStore } from '@reduxjs/toolkit'
import { productsApi } from './productsApi'

export function setupApiStore() {
  return configureStore({
    reducer: { [productsApi.reducerPath]: productsApi.reducer },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(productsApi.middleware),
  })
}

export type TestApiStore = ReturnType<typeof setupApiStore>
```

```ts
import { expect, test, vi } from 'vitest'
import { productsApi } from './productsApi'
import { setupApiStore } from './testUtils'

test('loads a product and caches it', async () => {
  const fetchMock = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(Response.json({ id: 'p1', name: 'Mug', priceCents: 1200, category: 'kitchen' }))
  const store = setupApiStore()

  const result = await store.dispatch(productsApi.endpoints.getProduct.initiate('p1')).unwrap()
  expect(result.name).toBe('Mug')

  const cached = productsApi.endpoints.getProduct.select('p1')(store.getState())
  expect(cached.data?.name).toBe('Mug')
  expect(fetchMock).toHaveBeenCalledTimes(1)

  store.dispatch(productsApi.util.resetApiState())
  fetchMock.mockRestore()
})
```

## Mock at the network boundary

Mock `fetch` (for example MSW or `vi.spyOn(globalThis, 'fetch')`), or provide a test `baseQuery`/`fakeBaseQuery` via
dependency injection. Do not mock internal RTK Query functions or reach into action shapes.

Test paths: loading, success, empty, error (4xx/5xx/network), retry, cancellation/abort, tag invalidation, cache
retention/removal, optimistic update rollback/guarded undo, and streaming cleanup.

```ts
import { fakeBaseQuery } from '@reduxjs/toolkit/query'
import { createApi } from '@reduxjs/toolkit/query/react'

export const testApi = createApi({
  reducerPath: 'testApi',
  baseQuery: fakeBaseQuery(),
  endpoints: (builder) => ({
    getGreeting: builder.query<string, void>({
      queryFn: async () => ({ data: 'hello' }),
    }),
  }),
})
```

For error tests, return a typed normalized error (`{ error: { status: 500, data: ... } }`) and assert the hook/trigger
exposes the typed error rather than exposing raw `Response` objects.

## Hooks and components

Render hooks via a consumer component or `renderHook` with a store `<Provider>` and freshly created store. Use
`user-event` for interactions and assert loading/error/empty/success UI and cache updates. Do not assert on internal
cache state unless testing cache behavior directly.

```tsx
import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { expect, test } from 'vitest'
import { productsApi } from './productsApi'
import { setupApiStore } from './testUtils'
import { ProductDetails } from './ProductDetails'

test('shows product details from cache', async () => {
  const store = setupApiStore()
  store.dispatch(
    productsApi.util.upsertQueryData(
      'getProduct',
      'p1',
      Promise.resolve({
        id: 'p1',
        name: 'Mug',
        priceCents: 1200,
        category: 'kitchen',
      }),
    ),
  )
  render(
    <Provider store={store}>
      <ProductDetails id="p1" />
    </Provider>,
  )
  expect(await screen.findByRole('heading', { name: 'Mug' })).toBeDefined()
})
```

## Timers, polling, and cleanup

- Use `vi.useFakeTimers()` for `keepUnusedDataFor`, `pollingInterval`, refetch max-age, and debounce tests; advance
  timers inside `act` and restore real timers after each test.
- Verify unsubscribing/removing cache entries stops polling and leaves no timers or subscriptions.
- Restore fetch/timer mocks and unmount components after each test.

```ts
test('stops polling after unsubscribe', async () => {
  vi.useFakeTimers()
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json([]))
  const store = setupApiStore()
  const subscription = store.dispatch(
    productsApi.endpoints.listProducts.initiate(
      {},
      { subscribe: true, subscriptionOptions: { pollingInterval: 1000 } },
    ),
  )
  await vi.advanceTimersByTimeAsync(2500)
  const callsWhileSubscribed = fetchMock.mock.calls.length
  expect(callsWhileSubscribed).toBeGreaterThan(1)
  subscription.unsubscribe()
  await vi.advanceTimersByTimeAsync(5000)
  expect(fetchMock.mock.calls.length).toBe(callsWhileSubscribed)
  fetchMock.mockRestore()
  vi.useRealTimers()
})
```

## Test type safety

Type endpoint store helpers, mocked response payloads, and error results explicitly. Avoid `any` in test helpers and
cast responses only after runtime validation or through typed fixtures. `getRunningQueriesThunk` and `initiate()`
results should be awaited through `.unwrap()` with typed success/error handling.

## Anti-patterns

- Shared module-scope store across tests or leaked polling timers.
- Mocking internal RTK Query actions/cache state instead of network boundaries.
- Asserting only happy paths; omit error, empty, cancellation, invalidation, optimistic rollback, or cleanup.
- Leaving `vi.useFakeTimers()` or mocked `fetch` active for later tests.
- Testing implementation details (internal cache shape) instead of selectors/utilities and UI behavior.
- Passing `any` through endpoint generics or test fixtures.

## Validation

- Run the suite with fresh stores per test and random order; confirm no leaked timers/subscriptions.
- Assert loading/error/empty/success, retry/cancel, tag invalidation, retention removal, optimistic rollback and guarded
  undo, and streaming cleanup.
- Verify fetch/timer mocks are restored after every test.
- `npx tsc --noEmit` passes with typed store/helper/test code and no `any`.
- Test cache isolation between two concurrent stores (2.15 per-store runtime).

## Sources

- [RTK Query overview](https://redux.js.org/toolkit/rtk-query/overview) and
  [Redux writing tests](https://redux.js.org/usage/writing-tests) (accessed 2026-12-30).
- [Vitest fake timers](https://vitest.dev/api/vi.html#vi-usefaketimers) and
  [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) (accessed 2026-12-30).
- [`@reduxjs/toolkit` on npm](https://www.npmjs.com/package/@reduxjs/toolkit) (accessed 2026-12-30).
