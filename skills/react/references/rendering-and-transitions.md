# Rendering and Transitions

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Working with Suspense, `use()`, `lazy`, transitions, `useDeferredValue`, `Activity`, `ViewTransition`, or fragment
  refs.
- Reviewing render purity, list keys, `Profiler`, or `StrictMode` behavior.

## Render purity and Strict Mode

Rendering must be pure: no external mutation, no browser API reads that affect output, and no side effects. React may
render, discard, and re-render components in development and concurrent rendering. `StrictMode` double-invokes render,
initializers, and Effects in development to expose impure code; it is a development aid, not a production wrapper. Fix
the impurity instead of disabling `StrictMode`.

Use stable keys for list items. `lazy(() => import('./Chart'))` loads a component on demand and must be rendered inside
a `<Suspense>` boundary with a fallback.

```tsx
import { lazy, Suspense } from 'react'

const Chart = lazy(() => import('./Chart'))

export function Dashboard({ showChart }: { showChart: boolean }) {
  return showChart ? (
    <Suspense fallback={<p>Loading chart...</p>}>
      <Chart />
    </Suspense>
  ) : null
}
```

## `use()` and Suspense

`use()` reads a Promise or Context. Prefer passing promises from a Server Component or loader to a Client Component and
reading them with `use()` inside Suspense. Create and cache the promise outside render — never start a new promise
during render, which replays Suspense on every render. The producer validates untrusted JSON into `User` before
resolving. `use()` must still run within a component render; wrap async work in Suspense and provide an error boundary
for rejected promises. In React 19.3, calling `use()` in unsupported places warns.

```tsx
import { Suspense, use } from 'react'

interface User {
  id: string
  name: string
}

function UserName({ userPromise }: { userPromise: Promise<User> }) {
  const user = use(userPromise)
  return <span>{user.name}</span>
}

// The parent (Server Component, loader, or cached data layer) creates the promise once and passes it down.
export function UserPage({ userPromise }: { userPromise: Promise<User> }) {
  return (
    <Suspense fallback={<p>Loading user...</p>}>
      <UserName userPromise={userPromise} />
    </Suspense>
  )
}
```

Context can also be read with `use(MyContext)`, including conditionally inside render.

## Transitions

Use `startTransition` or `useTransition` to mark non-urgent updates so urgent input updates remain responsive.
Transitions interrupt and restart; they do not make work faster. `useTransition` exposes `isPending` for feedback. Only
wrap state updates that are safe to interrupt; keep controlled input state updates urgent.

```tsx
import { useTransition, useState } from 'react'

export function SearchResults() {
  const [results, setResults] = useState<readonly string[]>([])
  const [isPending, startTransition] = useTransition()

  function handleSearch(nextQuery: string) {
    startTransition(async () => {
      const response = await fetch(`/api/search?q=${encodeURIComponent(nextQuery)}`)
      const data: unknown = await response.json()
      if (Array.isArray(data) && data.every((item): item is string => typeof item === 'string')) {
        setResults(data)
      }
    })
  }

  return (
    <div>
      <input aria-label="Search" onChange={(event) => handleSearch(event.target.value)} />
      {isPending ? <p role="status">Searching...</p> : null}
      <ul>
        {results.map((result) => (
          <li key={result}>{result}</li>
        ))}
      </ul>
    </div>
  )
}
```

### `useDeferredValue`

Use `useDeferredValue` to defer rendering an expensive subtree while the input updates immediately. It is useful when
you control the expensive child but not the state update; prefer `useTransition` when you own the state update and need
pending feedback.

```tsx
import { useDeferredValue, useState } from 'react'

export function FilterableList({ items }: { items: readonly string[] }) {
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const visible = items.filter((item) => item.toLowerCase().includes(deferredQuery.toLowerCase()))

  return (
    <div>
      <input aria-label="Filter" value={query} onChange={(event) => setQuery(event.target.value)} />
      <ul>
        {visible.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}
```

## `Activity`

`<Activity mode="hidden">` hides its children, unmounts their Effects, and defers updates while preserving component
state. Use it to pre-render background UI or preserve hidden tab state. It is not a CSS hide/show replacement: choose
`hidden`, `display: none`, or conditional rendering based on whether state, Effects, and pre-rendering should persist.

```tsx
import { Activity, useState } from 'react'

export function Tabs({ tabs }: { tabs: readonly { id: string; content: string }[] }) {
  const [active, setActive] = useState(tabs[0]?.id ?? '')
  return (
    <div>
      {tabs.map((tab) => (
        <button key={tab.id} type="button" onClick={() => setActive(tab.id)}>
          {tab.id}
        </button>
      ))}
      {tabs.map((tab) => (
        <Activity key={tab.id} mode={active === tab.id ? 'visible' : 'hidden'}>
          <p>{tab.content}</p>
        </Activity>
      ))}
    </div>
  )
}
```

## View transitions and transition types

In React 19.3, `<ViewTransition>` is stable and animates updates marked as transitions, Suspense reveals, or deferred
updates. It is DOM-only. Use `addTransitionType` to label the cause of a transition so enter and exit animations can
differ. Respect `prefers-reduced-motion` in CSS; motion policy belongs to the `accessibility` skill.

```tsx
import { ViewTransition, addTransitionType, useState, useTransition } from 'react'

export function DiffView() {
  const [showNew, setShowNew] = useState(true)
  const [, startTransition] = useTransition()

  function toggle() {
    startTransition(() => {
      addTransitionType(showNew ? 'to-old' : 'to-new')
      setShowNew((value) => !value)
    })
  }

  return (
    <div>
      <button type="button" onClick={toggle}>
        Toggle
      </button>
      <ViewTransition enter="fade-in" exit="fade-out">
        {showNew ? <p key="new">New content</p> : <p key="old">Old content</p>}
      </ViewTransition>
    </div>
  )
}
```

```css
@media (prefers-reduced-motion: reduce) {
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none;
  }
}
```

## Fragment refs

React 19.3 stabilizes fragment refs. Attach a ref to a Fragment to receive a `FragmentInstance` for focusing, observing,
or listening across a group of children without a wrapper element.

```tsx
import { Fragment, useRef } from 'react'
import type { FragmentInstance } from 'react'

export function GroupedFields() {
  const groupRef = useRef<FragmentInstance>(null)
  return (
    <Fragment ref={groupRef}>
      <input aria-label="First name" />
      <input aria-label="Last name" />
    </Fragment>
  )
}
```

## Profiler and validation

`<Profiler id="Dashboard" onRender={onRender}>` measures render costs in profiling builds and tests. Use it to confirm a
suspected render cost; hand broader performance measurement and budgets to the `web-performance` skill.

```tsx
import { Profiler, type ProfilerOnRenderCallback, type ReactNode } from 'react'

const onRender: ProfilerOnRenderCallback = (id, phase, actualDuration) => {
  if (phase === 'update' && actualDuration > 16) {
    performance.mark(`slow-render-${id}`)
  }
}

export function Profiled({ children }: { children: ReactNode }) {
  return (
    <Profiler id="Panel" onRender={onRender}>
      {children}
    </Profiler>
  )
}
```

## Anti-patterns

```tsx anti-pattern
// Avoid: wrapping every state update in a transition, including controlled input values.
startTransition(() => setInputValue(next))

// Avoid: using Suspense without an error boundary for a promise that can reject.
<Suspense fallback={<p>Loading</p>}>{children}</Suspense>

// Avoid: using <Activity> as a CSS display toggle for content that should unmount.
<Activity mode={isOpen ? 'visible' : 'hidden'}>{content}</Activity>
```

## Validation

- Typecheck with `tsc --noEmit`; pass explicit `Promise<T>` types to `use()` rather than trusting `response.json()`.
- Test pending UI, interruption, error-boundary fallback, and reveal states under `StrictMode`.
- Verify View Transition CSS includes reduced-motion handling and that interactive elements stay usable during
  transitions.
- Use `<Profiler>` or React DevTools Performance Tracks to confirm render costs rather than guessing.

## Sources

- [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3) and
  [React 19.2 release notes](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-30).
- [use](https://react.dev/reference/react/use), [useTransition](https://react.dev/reference/react/useTransition), and
  [useDeferredValue](https://react.dev/reference/react/useDeferredValue) (accessed 2026-12-30).
- [Suspense](https://react.dev/reference/react/Suspense), [Activity](https://react.dev/reference/react/Activity), and
  [ViewTransition](https://react.dev/reference/react/ViewTransition) (accessed 2026-12-30).
- [addTransitionType](https://react.dev/reference/react/addTransitionType) and
  [Profiler](https://react.dev/reference/react/Profiler) (accessed 2026-12-30).
