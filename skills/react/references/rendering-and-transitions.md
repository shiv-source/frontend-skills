# Rendering and Transitions

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Working with Suspense, `use()`, `lazy`, transitions, `useDeferredValue`, `Activity`, `ViewTransition`, or fragment
  refs.
- Reviewing render purity, list keys, `Profiler`, or `StrictMode` behavior.

## Render purity and Strict Mode

Rendering must be pure: no external mutations, browser reads that affect output, or side effects. React may render,
discard, and re-render components; `StrictMode` double-invokes render, initializers, and Effects in development to
expose impure code. Fix the impurity instead of disabling `StrictMode`.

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
reading them with `use()` inside Suspense. Create and cache the promise outside render — starting one during render
replays Suspense. Validate untrusted JSON before resolving. Wrap async work in Suspense and an error boundary for
rejected promises; calling `use()` outside component render warns.

```tsx
// components/user-name/UserName.tsx
import { use } from 'react'

export interface User {
  id: string
  name: string
}

export function UserName({ userPromise }: { userPromise: Promise<User> }) {
  const user = use(userPromise)
  return <span>{user.name}</span>
}
```

```tsx
// pages/user-profile/UserProfile.tsx — the parent creates the promise once.
import { Suspense } from 'react'
import { UserName, type User } from '../../components/user-name/UserName'

export function UserProfile({ userPromise }: { userPromise: Promise<User> }) {
  return (
    <Suspense fallback={<p>Loading user...</p>}>
      <UserName userPromise={userPromise} />
    </Suspense>
  )
}
```

Context can also be read with `use(MyContext)` conditionally.

## Transitions

Use `startTransition` or `useTransition` to mark non-urgent updates so urgent input updates remain responsive.
Transitions interrupt and restart; they do not make work faster. `useTransition` exposes `isPending` for feedback. Only
wrap state updates that are safe to interrupt; keep controlled input state updates urgent.

```tsx
import { useEffect, useRef, useState, useTransition } from 'react'

export function SearchResults() {
  const [results, setResults] = useState<readonly string[]>([])
  const [isPending, startTransition] = useTransition()
  const current = useRef<AbortController | null>(null)

  useEffect(() => () => current.current?.abort(), [])

  function handleSearch(query: string) {
    current.current?.abort()
    const controller = new AbortController()
    current.current = controller
    startTransition(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: controller.signal })
        if (!response.ok) throw new Error('Search failed')
        const data: unknown = await response.json()
        if (controller.signal.aborted) return
        if (Array.isArray(data) && data.every((item): item is string => typeof item === 'string')) setResults(data)
      } catch {
        if (!controller.signal.aborted) setResults([])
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

Use `useDeferredValue` to defer an expensive subtree while the input updates immediately; prefer `useTransition` when
you own the state update and need pending feedback.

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
state. Use it to pre-render background UI or preserve hidden panel state. It is not a CSS hide/show replacement: choose
`hidden`, `display: none`, or conditional rendering based on whether state, Effects, and pre-rendering should persist.

```tsx
import { Activity, useState } from 'react'

export function Panels({ panels }: { panels: readonly { id: string; content: string }[] }) {
  const [active, setActive] = useState(panels[0]?.id ?? '')
  return (
    <div>
      {panels.map((panel) => (
        <button key={panel.id} type="button" aria-pressed={active === panel.id} onClick={() => setActive(panel.id)}>
          {panel.id}
        </button>
      ))}
      {panels.map((panel) => (
        <Activity key={panel.id} mode={active === panel.id ? 'visible' : 'hidden'}>
          <p>{panel.content}</p>
        </Activity>
      ))}
    </div>
  )
}
```

## View transitions and transition types

In React 19.3, `<ViewTransition>` is stable and animates updates marked as transitions, Suspense reveals, or deferred
updates. Use `addTransitionType` to label the cause of a transition so enter and exit animations can differ. Respect
`prefers-reduced-motion` in CSS; motion policy belongs to the `accessibility` skill.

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

`<Profiler id="Panel" onRender={onRender}>` measures render costs in profiling builds and tests. Use it to confirm a
suspected render cost; hand broader performance measurement and budgets to the `web-performance` skill.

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
- Test rapid input and unmount during requests; assert stale responses are ignored.
- Verify View Transition CSS includes reduced-motion handling and controls stay usable during transitions.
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
