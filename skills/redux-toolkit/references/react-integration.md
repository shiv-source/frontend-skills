# React Integration

**Version:** React Redux 9.3.3, React 19.3.1, Redux Toolkit 2.17.0, TypeScript 7.1.2 (strict).

## Read this when

- Wiring `<Provider>`, creating typed hooks with `.withTypes`, selecting state in components, or debugging re-renders.

## Provider and typed hooks

Wrap the React tree in `<Provider store={store}>` from `react-redux` and use hooks inside components. Create typed hooks
once with `.withTypes<RootState>()` for selectors and `.withTypes<AppDispatch>()` for dispatch; `.withTypes<AppStore>()`
for `useStore` when needed.

```tsx
// app/store/hooks.ts
import { useDispatch, useSelector, useStore } from 'react-redux'
import type { AppDispatch, AppStore, RootState } from './store'

export const useAppSelector = useSelector.withTypes<RootState>()
export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppStore = useStore.withTypes<AppStore>()
```

```tsx
// app/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { makeStore } from './store/store'
import { App } from '../App'

const store = makeStore()
const container = document.getElementById('root')
if (!container) throw new Error('Missing #root')

createRoot(container).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)
```

```tsx
// App.tsx
export function App() {
  return <main>App</main>
}
```

Server-rendered or Next.js apps must create the store per request/client (see the SSR and Next.js reference); do not
call `makeStore()` at module scope in server code.

## Selecting state in components

- Select only the fields a component needs. Avoid selecting an entire slice or derived objects inline.
- Use selectors from the selectors module (memoized with `createSelector`/entity adapters) and typed hooks.
- For derived collections that create new arrays/objects, use `createSelector` or an equality comparison (for example
  `shallowEqual` from `react-redux`).
- Dispatch actions via `useAppDispatch`; use event handlers, not Effects, for user-triggered dispatch.

```tsx
// app/features/cart/components/cart-summary/CartSummary.tsx
import { selectCartCount, selectCartItems } from '../../selectors'
import { itemRemoved } from '../../cartSlice'
import { useAppDispatch, useAppSelector } from '../../../../store/hooks'

export function CartSummary() {
  const count = useAppSelector(selectCartCount)
  const items = useAppSelector(selectCartItems)
  const dispatch = useAppDispatch()

  return (
    <section aria-label="Cart summary">
      <p>{count} items</p>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.name} × {item.quantity}
            <button type="button" onClick={() => dispatch(itemRemoved(item.id))}>
              Remove {item.name}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
```

`selectCartItems` returns the existing array reference from state, so no extra memoization is needed; use `shallowEqual`
only when a selector creates a new object/array on every call.

## Component-facing types

- Derive component prop types from domain types (`CartItem`) and dispatch typed actions; avoid exporting store internals
  to components.
- For async work, `const dispatch = useAppDispatch(); dispatch(saveCart({ items }))` returns a promise-like thunk
  result; unwrap/check `meta.requestStatus` when UI needs success/failure.
- Do not import `RootState` into presentation components that only need props; pass data/actions down or use feature
  hooks.
- Keep hooks in feature modules (`useCartCount`, `useCartActions`) when multiple components share the same
  selection/dispatch pattern.

```ts
// app/features/cart/hooks/useCartCount.ts
import { selectCartCount } from '../selectors'
import { useAppSelector } from '../../../store/hooks'

export function useCartCount(): number {
  return useAppSelector(selectCartCount)
}
```

```ts
// app/features/cart/hooks/useCartActions.ts
import { useMemo } from 'react'
import { itemAdded, itemRemoved } from '../cartSlice'
import { useAppDispatch } from '../../../store/hooks'

interface CartActions {
  addItem: (item: Parameters<typeof itemAdded>[0]) => void
  removeItem: (id: Parameters<typeof itemRemoved>[0]) => void
}

export function useCartActions(): CartActions {
  const dispatch = useAppDispatch()
  // Stable object/callback identities keep Effect dependencies predictable.
  return useMemo(
    () => ({
      addItem: (item) => {
        dispatch(itemAdded(item))
      },
      removeItem: (id) => {
        dispatch(itemRemoved(id))
      },
    }),
    [dispatch],
  )
}
```

## Re-render control and React 19

- React 19 and React Redux 9.3 are compatible; React Compiler does not remove the need for stable selectors and correct
  subscriptions.
- Select narrow values; split components or use feature selectors when one selector change re-renders a large tree.
- Do not use Redux as a message bus for every component interaction; local state is simpler for hover, open, input, and
  form state.
- In Strict Mode, subscriptions mount/cleanup twice in development; React Redux handles this — do not add custom
  subscription workarounds.
- Do not read/write the store from Server Components or module scope in Next.js; only Client Components use
  hooks/Context (see the SSR and Next.js reference).

## Anti-patterns

- `useSelector((state: any) => ...)` or untyped `useSelector`/`useDispatch` without `.withTypes`.
- Inline selectors returning `{ ... }` or `.filter()`/`.map()` arrays on every render.
- Selecting whole slices into leaf components.
- Dispatching inside render or Effects for direct user events.
- Creating a module-scope store in a server-rendered app.
- Using Redux for transient form/URL/local UI state.
- Importing store types into all presentation components instead of feature selectors/props.

## Validation

- Render components under `<StrictMode>` with a test store; assert state-driven output and dispatch behavior with
  Testing Library/user-event.
- Confirm no unnecessary re-renders when unrelated state changes using React DevTools Profiler; verify selectors are not
  returning new references per call.
- `npx tsc --noEmit` passes with `.withTypes` hooks and no `any`.
- Verify Server Components/SSR code never imports hooks/store (Next.js/SSR checks).

## Sources

- [React Redux hooks](https://react-redux.js.org/api/hooks) and
  [React Redux TypeScript guide](https://react-redux.js.org/using-react-redux/usage-with-typescript) (accessed
  2026-12-30).
- [Redux Toolkit TypeScript usage](https://redux.js.org/usage/usage-with-typescript) (accessed 2026-12-30).
- [Redux style guide](https://redux.js.org/style-guide/) (accessed 2026-12-30).
- [`react-redux` on npm](https://www.npmjs.com/package/react-redux) (accessed 2026-12-30).
