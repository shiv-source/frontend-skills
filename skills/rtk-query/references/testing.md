# Testing RTK Query

**Version:** RTK Query (Redux Toolkit 2.17.0), React Redux 9.3.3, Vitest 5.1.x, Testing Library 16.3.x, TypeScript
7.1.2.

## Read this when

- Writing tests for endpoints, hooks, cache lifecycle, invalidation, mutations, optimistic updates, or streaming.
- Preventing timer/subscription leakage between tests.

## Fresh store per test

Create a fresh store per test; never share a module-scope store. RTK 2.15's per-store runtime prevents cross-test
timer/subscription state from leaking through shared API objects, but shared stores still leak state. Use
`resetApiState` between tests when reusing a store, or prefer a new store instance for every test. Track stores so
`afterEach` can reset them and restore mocks/timers even when a test fails.

```ts
// app/services/testUtils.ts
import { configureStore } from '@reduxjs/toolkit'
import { productsApi } from './productsApi'

function makeStore() {
  return configureStore({
    reducer: { [productsApi.reducerPath]: productsApi.reducer },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(productsApi.middleware),
  })
}

const stores: TestApiStore[] = []
export type TestApiStore = ReturnType<typeof makeStore>

export function setupApiStore(): TestApiStore {
  const store = makeStore()
  stores.push(store)
  return store
}

export function cleanupApiStores(): void {
  for (const store of stores.splice(0)) store.dispatch(productsApi.util.resetApiState())
}
```

## Node, test, and SSR base URLs

`fetchBaseQuery` builds `new Request(url)`, which requires an absolute URL in Node. In tests/SSR use an env-derived
absolute base URL (or inject a test `baseQuery`/`fakeBaseQuery`); a relative `'/api/'` base URL throws `ERR_INVALID_URL`
before any fetch mock runs.

```ts
// app/services/productsApi.test.ts
import { afterEach, expect, test, vi } from 'vitest'
import { cleanupApiStores, setupApiStore } from './testUtils'
import { productsApi } from './productsApi'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  cleanupApiStores()
})

test('loads a product in Node/SSR through an absolute Request URL', async () => {
  const fetchMock = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() =>
      Promise.resolve(Response.json({ id: 'p1', name: 'Mug', priceCents: 1200, category: 'kitchen' })),
    )
  const store = setupApiStore()
  const result = await store.dispatch(productsApi.endpoints.getProduct.initiate('p1')).unwrap()
  expect(result.name).toBe('Mug')
  expect(fetchMock).toHaveBeenCalledTimes(1)
  const cached = productsApi.endpoints.getProduct.select('p1')(store.getState())
  expect(cached.data?.name).toBe('Mug')
})
```

## Mock at the network boundary

Mock `fetch` with MSW (preferred for integration tests) or return a fresh `Response` from a `vi.spyOn` factory for every
call; never reuse one `Response` instance across polls. Avoid mocking internal RTK Query functions or action shapes.
Test loading, success, empty, error (4xx/5xx/network), retry, cancellation/abort, tag invalidation, and optimistic
rollback. For typed errors, inject `fakeBaseQuery<ApiError>()` with `queryFn` returning `{ error }`; catch blocks and
`.unwrap()` rejections remain `unknown` and need narrowing guards.

## Hooks and components

Render hooks with a fresh store `<Provider>` and `user-event`; assert loading/error/empty/success UI and cache updates
rather than internal state shapes.

```tsx
// app/features/products/components/product-details/ProductDetails.tsx
import { useGetProductQuery } from '../../../../services/productsApi'

export function ProductDetails({ id }: { id: string }) {
  const { data, isLoading, isError } = useGetProductQuery(id)
  if (isLoading) return <p role="status">Loading</p>
  if (isError || !data) return <p role="alert">Product unavailable</p>
  return <h2>{data.name}</h2>
}
```

```tsx
// app/features/products/components/product-details/ProductDetails.test.tsx
import { cleanup, render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { afterEach, expect, test, vi } from 'vitest'
import { cleanupApiStores, setupApiStore } from '../../../../services/testUtils'
import { productsApi } from '../../../../services/productsApi'
import { ProductDetails } from './ProductDetails'

afterEach(() => {
  cleanup()
  cleanupApiStores()
})

test('shows product details from seeded cache', async () => {
  const store = setupApiStore()
  await store.dispatch(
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

Use `userEvent.setup({ advanceTimers: vi.advanceTimersByTime })` with fake timers and restore real timers in
`afterEach`.

## Timers, polling, and cleanup

- Use `vi.useFakeTimers()` for `keepUnusedDataFor`, `pollingInterval`, refetch max-age, and debounce tests; advance
  timers inside `act` for component tests and restore real timers after each test.
- Verify unsubscribing/removing cache entries stops polling and leaves no timers or subscriptions.
- Restore fetch/timer mocks, MSW listeners, `setupListeners` unsubscribe, and unmount components after each test,
  including failed tests; use `userEvent.setup({ advanceTimers })` when combining fake timers and interactions.

```ts
// app/services/polling.test.ts
import { afterEach, expect, test, vi } from 'vitest'
import { cleanupApiStores, setupApiStore } from './testUtils'
import { productsApi } from './productsApi'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  cleanupApiStores()
})

test('polls with fresh responses and stops after unsubscribe', async () => {
  vi.useFakeTimers()
  const fetchMock = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() =>
      Promise.resolve(Response.json([{ id: 'p1', name: 'Mug', priceCents: 1200, category: 'kitchen' }])),
    )
  const store = setupApiStore()
  const subscription = store.dispatch(
    productsApi.endpoints.listProducts.initiate(
      {},
      {
        subscribe: true,
        subscriptionOptions: { pollingInterval: 1000 },
      },
    ),
  )
  await vi.advanceTimersByTimeAsync(2500)
  const callsWhileSubscribed = fetchMock.mock.calls.length
  expect(callsWhileSubscribed).toBeGreaterThan(1)
  expect(productsApi.endpoints.listProducts.select({})(store.getState()).data?.[0]?.name).toBe('Mug')
  subscription.unsubscribe()
  await vi.advanceTimersByTimeAsync(5000)
  expect(fetchMock.mock.calls.length).toBe(callsWhileSubscribed)
})
```

## Test type safety

Type store helpers, mocked response payloads, and error results explicitly. Avoid `any` in test helpers and cast
responses only after runtime validation or through typed fixtures. `getRunningQueriesThunk` and `initiate()` results
should be awaited through `.unwrap()` with narrow error handling.

## Anti-patterns

- Shared module-scope store across tests or leaked polling timers.
- Mocking internal RTK Query actions/cache state instead of network boundaries.
- Reusing one `Response` instance across polling calls or asserting only happy paths.
- Leaving `vi.useFakeTimers()` or mocked `fetch` active for later tests, especially on failure.
- Testing internal cache shape instead of selectors/utilities and UI behavior.
- Passing `any` through endpoint generics or test fixtures.

## Validation

- Run the suite with fresh stores per test and random order; confirm no leaked timers/subscriptions.
- Assert loading/error/empty/success, retry/cancel, tag invalidation, retention removal, optimistic rollback and guarded
  undo, and streaming cleanup.
- Verify fetch/timer/MSW/setupListeners cleanup after every test, SSR/Node smoke uses an absolute base URL, strict `tsc`
  passes with no `any`, and two concurrent stores stay isolated (2.15 per-store runtime).

## Sources

- [RTK Query overview](https://redux.js.org/toolkit/rtk-query/overview) and
  [Redux writing tests](https://redux.js.org/usage/writing-tests) (accessed 2026-12-30).
- [Vitest fake timers](https://vitest.dev/api/vi.html#vi-usefaketimers) and
  [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) (accessed 2026-12-30).
- [`@reduxjs/toolkit` on npm](https://www.npmjs.com/package/@reduxjs/toolkit) (accessed 2026-12-30).
