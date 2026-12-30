# Component Architecture and File Layout

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Splitting a large `.tsx` file or deciding when a component should become several components.
- Organizing components, pages, hooks, features, tests, and shared modules for a React application.

## Core rule: small, focused, one component per file

Put one exported React component in each `.tsx` file and name the file after that component. A component owns one reason
to change: one section of the UI or one bounded interaction. It may keep private types, constants, and pure helpers in
the same file, but another React component belongs in another file.

Split when a component does any of the following:

- mixes unrelated responsibilities (data orchestration, filtering, form state, and several UI sections in one file);
- renders large JSX trees with independent state, Effects, or event handlers;
- contains repeated markup that differs only by data, or nested conditionals/maps that obscure the main layout;
- grows past roughly 150–200 lines or its returned JSX no longer fits on one screen — treat this as a review trigger,
  not a quota;
- needs a name for a subtree that can be tested or reused on its own.

Extract a child component for UI, a custom hook for reusable stateful behavior, and a plain function for pure
transforms. Do not split solely to reduce line count, and do not create one-line pass-through components without a
semantic boundary.

```tsx
// components/search-field/SearchField.tsx
import { useId, useState } from 'react'

export interface SearchFieldProps {
  initialQuery?: string
  onSearch: (query: string) => void
}

export function SearchField({ initialQuery = '', onSearch }: SearchFieldProps) {
  const [query, setQuery] = useState(initialQuery)
  const inputId = useId()
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        onSearch(query.trim())
      }}
    >
      <label htmlFor={inputId}>Search</label>
      <input id={inputId} value={query} onChange={(event) => setQuery(event.target.value)} />
      <button type="submit">Search</button>
    </form>
  )
}
```

Props are explicit and typed at the component boundary. Use `ComponentProps<'button'>` / `ComponentPropsWithRef<'div'>`
for DOM wrappers instead of re-declaring HTML attributes, and keep public prop interfaces narrow.

## Default project layout

Adapt to the project's existing conventions first. For a standalone React app without established conventions, use this
feature-oriented layout (add `src/` when the project uses a source root):

```text
components/
  button/
    Button.tsx
    Button.test.tsx
    Button.module.css
  search-field/
    SearchField.tsx
pages/
  home/
    Home.tsx
    Home.test.tsx
hooks/
  useDebouncedValue.ts
features/
  cart/
    components/cart-summary/CartSummary.tsx
    hooks/useCartCount.ts
    cartSlice.ts
    selectors.ts
lib/
  formatCurrency.ts
```

- **`components/<component-name>/<Component>.tsx`** holds reusable, app-wide UI. Use a lowercase (kebab-case for
  multi-word names) component folder and a PascalCase file matching the exported component:
  `components/button/Button.tsx` exports `Button`, and `components/search-field/SearchField.tsx` exports `SearchField`.
  Keep the component, its test, and optional styles together.
- **`pages/<route>/<Route>.tsx`** is a thin route entry (`pages/home/Home.tsx`). It reads route params, chooses layout,
  and composes feature components; it does not hold a large form or data table inline.
- **`hooks/useThing.ts`** holds app-wide hooks. Feature-only hooks live under `features/<feature>/hooks/useThing.ts`.
  One authored hook per file, named `use...`; typed Redux binding modules may group `useAppSelector`/`useAppDispatch` in
  `store/hooks.ts` (see the custom-hooks guidance).
- **`features/<feature>/`** owns a vertical slice: its components, hooks, state, API calls, and tests. Feature
  components follow the same pattern under `features/<feature>/components/<component-name>/<Component>.tsx`. Import
  another feature only through its public entry; promote code to `components/` or `hooks/` after a second feature needs
  it.
- **`lib/` and `types/`** hold framework-free utilities and shared domain types with no React imports. Use camelCase
  `.ts` files for hooks, context modules, slices, and utilities (`useDebouncedValue.ts`, `themeContext.ts`,
  `cartSlice.ts`); reserve `.tsx` for files containing JSX. Never put two authored hooks in one file.
- Next.js keeps its lowercase framework filenames (`app/<segment>/page.tsx`, `layout.tsx`, `route.ts`, `actions.ts`);
  route-local components use `_components/<Name>.tsx` and shared components use the layout above.

Pages stay thin by delegating:

```tsx
// components/home-search-field/HomeSearchField.tsx
export function HomeSearchField({ onSearch }: { onSearch: (query: string) => void }) {
  return <input aria-label="Search" onChange={(event) => onSearch(event.target.value)} />
}
```

```tsx
// features/search/components/results-list/ResultsList.tsx
export function ResultsList() {
  return <ul aria-label="Results" />
}
```

```tsx
// pages/home/Home.tsx
import { HomeSearchField } from '../../components/home-search-field/HomeSearchField'
import { ResultsList } from '../../features/search/components/results-list/ResultsList'

export function Home({ onSearch }: { onSearch: (query: string) => void }) {
  return (
    <main>
      <h1>Search</h1>
      <HomeSearchField onSearch={onSearch} />
      <ResultsList />
    </main>
  )
}
```

## Imports, barrels, and boundaries

- Prefer direct imports (`components/button/Button`) in application code. Optional `index.ts` files belong at a
  component or feature public boundary, not in a repository-wide barrel that re-exports everything; root barrels hide
  dependencies and create circular imports.
- Keep server-only modules out of client barrels (`server-only`, `'use client'` boundaries). Do not re-export a Client
  Component and a server-only data module from one shared index.
- Co-locate tests with the unit they test (`Button.test.tsx`, `Home.test.tsx`); put cross-feature end-to-end tests in
  the project's existing e2e directory.
- Colocate small single-use helpers/types with their component; promote them only when shared. Avoid generic
  `utils.ts`/`helpers.ts` dumping grounds.
- When using Next.js App Router, framework files keep their required names (`app/<segment>/page.tsx`, `layout.tsx`) and
  own routing. Put route-local UI in `app/<segment>/_components/` and shared UI in `components/`; do not add a parallel
  `pages/` tree for App Router. Follow the `nextjs` skill for routing and Server Component boundaries.

## Anti-patterns

```tsx anti-pattern
// Avoid: one file exporting a page, header, filters, table, modal, and form.
export function HomePage() {
  /* hundreds of lines */
}
export function Filters() {
  /* ... */
}
export function ResultsTable() {
  /* ... */
}

// Avoid: a page that is one giant component with every fetch, filter, and dialog inline.
export default function Home() {
  // fetch + local state + form + modal + table all in one return
  return <div>{/* ... */}</div>
}
```

- Copying the same JSX into several components instead of extracting a named component.
- Putting app-wide state or feature logic in a `components/` leaf that should receive props.
- Re-exporting every feature from one root `index.ts` and importing through it.
- Creating `pages/` alongside an existing App Router `app/` directory.

## Validation

- Confirm each `.tsx` component file lives in a lowercase/kebab-case folder, exports one component, and matches its file
  name; page files compose rather than implement large sections directly.
- Run `tsc --noEmit` in strict mode; check component props are typed and no `any` or unsafe assertions were added.
- Run component tests by feature; verify extracted components can be rendered with props alone and that imports do not
  introduce cycles or cross-feature coupling.
- Review the layout against the project's existing conventions before introducing new folders.

## Sources

- [React: Thinking in React](https://react.dev/learn/thinking-in-react) and
  [Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component) (accessed 2026-12-30).
- [React: Your UI as a Tree](https://react.dev/learn/understanding-your-ui-as-a-tree) and
  [Keeping Components Pure](https://react.dev/learn/keeping-components-pure) (accessed 2026-12-30).
- [React: TypeScript](https://react.dev/learn/typescript) (accessed 2026-12-30).
- [TypeScript: JSX](https://www.typescriptlang.org/docs/handbook/jsx.html) (accessed 2026-12-30).
