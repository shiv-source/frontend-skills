# Selectors and Entities

**Version:** Redux Toolkit 2.17.0 (Reselect 5.4.x, Immer 11.2.x), TypeScript 7.1.2 (strict).

## Read this when

- Writing selectors, memoizing derived data, normalizing collections, or using entity adapters.
- Fixing re-render loops from unstable selector results.

## Selectors

A selector is a pure function from `RootState` to derived data. Keep selectors pure and stable; return the smallest
piece of state a component needs.

- Select primitives or existing references directly when possible; select entire slices only when needed.
- Use `createSelector` (re-exported Reselect) for derived/filtered/sorted collections that would otherwise create a new
  reference on every render.
- Input selectors should be stable and return stable references; output selectors memoize on input results.
- Avoid inline object/array literals in `useSelector` and avoid `state => ({ ... })` without a shallow-equality
  comparison. Move selectors to named functions.
- Type selectors explicitly using `RootState`; avoid `any` in selector parameters and return types.

```ts
// app/features/cart/selectors.ts
import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '../../store/store'
import type { CartItem } from './cartSlice'

const createAppSelector = createSelector.withTypes<RootState>()

export const selectCartItems = (state: RootState): readonly CartItem[] => state.cart.items

export const selectCartCount = createAppSelector([selectCartItems], (items) =>
  items.reduce((total, item) => total + item.quantity, 0),
)

export const selectItemById = createAppSelector([selectCartItems, (_state, id: string) => id], (items, id) =>
  items.find((item) => item.id === id),
)
```

For selectors that return a payload, type the second argument explicitly (for example `(_state, id: string) => id`) and
avoid capturing component scope in the selector factory.

## Memoization rules

- Reselect imports from RTK's `createSelector`; type it once with `createSelector.withTypes<RootState>()` rather than
  annotating every input selector or casting. Do not create a new selector instance per render.
- Reselect 5's default memoizer is `weakMapMemoize`; it has **no default max cache size**. It caches per argument set:
  object arguments are held weakly and released by GC, but primitive arguments (IDs, offsets, timestamps) stay in
  internal `Map`s until `clearCache` is called or the selector instance is dropped. A shared parameterized
  `selectItemById(state, id)` is fine for a bounded set of IDs, but unbounded distinct primitive IDs grow memory.
- For unbounded primitive IDs, create a selector factory per component/instance inside `useMemo`, or bound both the
  argument cache and result cache with `{ memoizeOptions: { maxSize }, argsMemoizeOptions: { maxSize } }` (Reselect
  5.3+; `lruMemoize` is also an option). Do not assume the default cache is LRU or bounded.
- Do not put derived state in the store purely to avoid memoization; derive with selectors.
- React's compiler does not remove the need for stable selector results; avoid new object/array references on every call
  unless the component uses an appropriate equality function.

## Entity adapters

Use `createEntityAdapter` for normalized collections with lookup by ID, sorting, and predictable CRUD operations. It
generates `addOne`, `addMany`, `setAll`, `updateOne`, `upsertOne`, `removeOne`, `removeMany`, `selectById`,
`selectByIds`, and `selectAll`/`selectTotal` selectors.

RTK 2.14–2.17 improvements:

- `removeMany({ where })` removes entities matching a partial field match using strict `===` for every key (arrays/ID
  lists are also accepted); an empty `where` removes nothing—use `removeAll` to clear. The accepted filter type is
  exported as `RemoveManyFilter<T>`.
- `selectByIds(state, ids)` memoizes on the **`ids` array reference**, so pass a stable array (or select per-ID
  selectors) to avoid recomputing; internals were optimized in 2.17—use adapter reducers/selectors rather than mutating
  state shape.

```ts
// app/features/products/productsSlice.ts
import { createEntityAdapter, createSlice, type PayloadAction } from '@reduxjs/toolkit'

export interface Product {
  id: string
  name: string
  category: string
  inStock: boolean
}

export const productsAdapter = createEntityAdapter<Product>({
  sortComparer: (a, b) => a.name.localeCompare(b.name),
})

interface ProductsState extends ReturnType<typeof productsAdapter.getInitialState> {
  selectedId: string | null
}

const initialState: ProductsState = productsAdapter.getInitialState({ selectedId: null })

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    productsLoaded: productsAdapter.setAll,
    productUpserted: productsAdapter.upsertOne,
    productsByCategoryRemoved(state, action: PayloadAction<string>) {
      productsAdapter.removeMany(state, { where: { category: action.payload } })
    },
    productRemoved: productsAdapter.removeOne,
  },
})

export const { productsLoaded, productUpserted, productsByCategoryRemoved, productRemoved } = productsSlice.actions
export const productsReducer = productsSlice.reducer

interface ProductsRootState {
  products: ProductsState
}

const productSelectors = productsAdapter.getSelectors((state: ProductsRootState) => state.products)
export const selectAllProducts = productSelectors.selectAll
export const selectProductById = productSelectors.selectById
export const selectProductsByIds = productSelectors.selectByIds
```

Combine these selectors in components with the typed `useAppSelector` hook (see the React integration reference) instead
of reading large slices through the hook directly.

## Entity adapter selectors

- `adapter.getSelectors(selectSlice)` returns memoized `selectAll`, `selectTotal`, `selectById`, and `selectByIds`; use
  them instead of mapping `state.ids` manually.
- Combine adapter selectors with `createSelector` for filtered lists; avoid re-sorting in components.
- Keep `sortComparer` stable and pure; it affects stored `ids` order and memoization.

## Anti-patterns

- Inline selectors returning new objects/arrays on every call without an equality check.
- Creating `createSelector` instances inside components or event handlers.
- Storing normalized collections as deeply nested objects/arrays instead of an entity adapter.
- Writing reducers that mutate entity state directly instead of using adapter methods.
- Selecting whole slices into every component and filtering in render.
- Using `removeMany` by manually filtering IDs when `{ where }` expresses the intent.
- Importing Immer's types directly instead of RTK's public types (`Draft` from `@reduxjs/toolkit`; cache-update `Patch`
  from `@reduxjs/toolkit/query`).

## Validation

- Test selectors directly: derived counts/filters, parameterized selectors, entity adapter `removeMany({ where })`, and
  `selectByIds` behavior.
- Assert selector referential stability: same inputs return the same reference; changed inputs recompute.
- Test parameterized selectors over many primitive IDs and confirm bounded caching/factory behavior where required.
- Check components do not re-render on unrelated state changes (React DevTools/Profiler) rather than guessing.
- `npx tsc --noEmit` passes with typed selectors and no `any`.
- Verify entity state shape and sorting after add/upsert/remove operations.

## Sources

- [Redux Toolkit selectors and entity adapters](https://redux.js.org/usage/deriving-data-selectors) and
  [entities guide](https://redux.js.org/toolkit/api/createEntityAdapter) (accessed 2026-12-30).
- [Reselect](https://redux.js.org/usage/deriving-data-selectors) (accessed 2026-12-30).
- [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases) for 2.14–2.17 changes (accessed
  2026-12-30).
- [`@reduxjs/toolkit` on npm](https://www.npmjs.com/package/@reduxjs/toolkit) (accessed 2026-12-30).
