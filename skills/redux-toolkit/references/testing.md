# Testing Redux Toolkit State

**Version:** Redux Toolkit 2.17.0, React Redux 9.3.3, Vitest 5.1.x, Testing Library 16.3.x, TypeScript 7.1.2.

## Read this when

- Writing reducer, selector, thunk, listener, or component tests with a Redux store.
- Preventing state leakage between tests or typing test helpers.

## Fresh store per test

Create a fresh store for every test (or `beforeEach`). Never share a module-scope store between tests: actions, side
effects, and subscriptions leak across cases and make failures order-dependent.

Use the `makeStore` factory from the app and type test helpers with `AppStore`/`RootState`/`AppDispatch`.

```ts
// app/store/testUtils.ts
import { makeStore, type AppStore, type RootState } from './store'

export interface TestStore {
  store: AppStore
  preloadedState?: Partial<RootState>
}

export function setupStore(preloadedState?: Partial<RootState>): TestStore {
  return { store: makeStore(preloadedState), preloadedState }
}

export type TestState = RootState
```

```ts
// app/features/cart/cartSlice.test.ts
import { describe, expect, test } from 'vitest'
import { itemAdded, itemRemoved, cartReducer } from './cartSlice'
import { setupStore } from '../../store/testUtils'

describe('cartSlice', () => {
  test('accumulates quantities for duplicate items', () => {
    let state = cartReducer(undefined, { type: '' })
    state = cartReducer(state, itemAdded({ id: 'a', name: 'Mug', quantity: 1 }))
    state = cartReducer(state, itemAdded({ id: 'a', name: 'Mug', quantity: 2 }))
    expect(state.items).toEqual([{ id: 'a', name: 'Mug', quantity: 3 }])
  })

  test('removes items through a fresh store', () => {
    const { store } = setupStore()
    store.dispatch(itemAdded({ id: 'b', name: 'Hat', quantity: 1 }))
    store.dispatch(itemRemoved('b'))
    expect(store.getState().cart.items).toHaveLength(0)
  })
})
```

## Selectors and entity adapters

- Test selectors with plain state objects or stores; assert derived values and referential stability (same inputs return
  same output reference).
- Cover entity adapter operations: `setAll`, `upsertOne`, `removeMany({ where })`, `selectByIds`, sorting, and empty
  states.
- Do not mock `createSelector`; test real memoization behavior.

```ts
// app/features/cart/selectors.test.ts
import { expect, test } from 'vitest'
import { selectCartCount } from './selectors'
import { setupStore } from '../../store/testUtils'
import { itemAdded } from './cartSlice'

test('selector derives total quantity', () => {
  const { store } = setupStore()
  store.dispatch(itemAdded({ id: 'a', name: 'Mug', quantity: 3 }))
  expect(selectCartCount(store.getState())).toBe(3)
})
```

## Thunks and listeners

- Mock at the network boundary (`vi.spyOn(globalThis, 'fetch')` or inject `extra`/API client); restore mocks after each
  test.
- Assert `pending`/`fulfilled`/`rejected` state transitions and typed `rejectWithValue` errors.
- Test AbortSignal cancellation/stale-response behavior where implemented.
- For listeners, dispatch the triggering action, wait deterministically (fake timers or `condition`/`take` completion),
  and assert side-effect calls; verify cancellation, per-store isolation across concurrent stores, and cleanup on
  unmount/unsubscribe.

```ts
// app/features/cart/cartThunks.test.ts
import { afterEach, expect, test, vi } from 'vitest'
import { saveCart } from './cartThunks'
import { setupStore } from '../../store/testUtils'

afterEach(() => {
  vi.restoreAllMocks()
})

test('saveCart records a rejected error state', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 500 }))
  const { store } = setupStore()
  await store.dispatch(saveCart({ items: [] }))
  expect(store.getState().cart.status).toBe('error')
  expect(store.getState().cart.error).toBe('Save failed (500)')
})

test('saveCart abort restores idle status instead of an error', async () => {
  vi.spyOn(globalThis, 'fetch').mockImplementation((_input, init) => {
    return new Promise<Response>((_resolve, reject) => {
      const signal = init?.signal
      if (signal?.aborted) {
        reject(new DOMException('Aborted', 'AbortError'))
        return
      }
      signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
    })
  })
  const { store } = setupStore()
  const request = store.dispatch(saveCart({ items: [] }))
  request.abort()
  await request
  expect(store.getState().cart.status).toBe('idle')
  expect(store.getState().cart.error).toBeNull()
})
```

```ts test
// app/features/cart/listenerMiddleware.test.ts
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { makeStore } from '../../store/store'
import { itemAdded } from './cartSlice'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('debounces localStorage writes and persists the latest items', async () => {
  const setItem = vi.fn()
  vi.stubGlobal('localStorage', { setItem })
  const store = makeStore()
  store.dispatch(itemAdded({ id: 'a', name: 'Mug', quantity: 1 }))
  store.dispatch(itemAdded({ id: 'a', name: 'Mug', quantity: 2 }))
  await vi.advanceTimersByTimeAsync(299)
  expect(setItem).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(setItem).toHaveBeenCalledTimes(1)
  expect(setItem).toHaveBeenCalledWith('cart', JSON.stringify([{ id: 'a', name: 'Mug', quantity: 3 }]))
})

test('listener cancellation is isolated per store', async () => {
  const setItem = vi.fn()
  vi.stubGlobal('localStorage', { setItem })
  const storeA = makeStore()
  const storeB = makeStore()
  storeA.dispatch(itemAdded({ id: 'a', name: 'Mug', quantity: 1 }))
  storeB.dispatch(itemAdded({ id: 'b', name: 'Hat', quantity: 1 }))
  await vi.advanceTimersByTimeAsync(300)
  expect(setItem).toHaveBeenCalledTimes(2)
  expect(setItem).toHaveBeenCalledWith('cart', JSON.stringify([{ id: 'a', name: 'Mug', quantity: 1 }]))
  expect(setItem).toHaveBeenCalledWith('cart', JSON.stringify([{ id: 'b', name: 'Hat', quantity: 1 }]))
})
```

## Component tests

- Render with `<Provider store={store}>` and `user-event`; assert visible output and dispatch results.
- Use `renderHook` with a wrapper provider for hooks, or test through a small consumer component.
- Reset the store per test and avoid asserting on internal store state when user-visible behavior suffices.

```tsx
import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { expect, test } from 'vitest'
import { setupStore } from '../store/testUtils'
import { itemAdded } from '../features/cart/cartSlice'
import { CartSummary } from '../features/cart/components/cart-summary/CartSummary'

test('removes an item from the cart summary', async () => {
  const user = userEvent.setup()
  const { store } = setupStore()
  store.dispatch(itemAdded({ id: 'a', name: 'Mug', quantity: 1 }))
  render(
    <Provider store={store}>
      <CartSummary />
    </Provider>,
  )
  await user.click(screen.getByRole('button', { name: /remove mug/i }))
  expect(screen.queryByText(/Mug/)).toBeNull()
})
```

## Anti-patterns

- Module-scope shared store in tests.
- Testing implementation details (action type strings, internal state shape) when user-visible behavior suffices.
- Not restoring `fetch`/timer mocks, causing cross-test timing leaks.
- Ignoring rejected thunk/listener paths or unmount cleanup.
- Typing test helpers with `any` or casting store state.
- Reimplementing selectors in tests instead of testing the real selectors.

## Validation

- Run the test suite with fresh stores per test; confirm tests pass in random/repeated order.
- Assert reducer purity, selector memoization/referential stability, entity `removeMany({ where })`/`selectByIds`, thunk
  lifecycle/error/abort paths, and listener debounce/cancellation/isolation.
- Confirm aborted requests do not update state and timers/mocks are restored after each test.
- `npx tsc --noEmit` covers tests with strict types and no `any`.
- Check component tests under `StrictMode` where applicable.

## Sources

- [Redux Toolkit testing guide](https://redux.js.org/usage/writing-tests) (accessed 2026-12-30).
- [Redux FAQ: testing](https://redux.js.org/faq/code-structure) (accessed 2026-12-30).
- [Vitest documentation](https://vitest.dev/guide/) and
  [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) (accessed 2026-12-30).
