# View Transitions and Fragment Refs

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Animating UI changes with `<ViewTransition>` or `addTransitionType`.
- Using fragment refs and `FragmentInstance` to focus or observe a group of children without a wrapper element.

## View transitions and transition types

In React 19.3, `<ViewTransition>` is stable and animates updates marked as transitions, Suspense reveals, or deferred
updates. Activation props (`enter`, `exit`, `update`, `share`, `default`) accept `'auto'`, `'none'`, a class name, or an
object mapping transition types to those values. `enter`/`exit` require the `<ViewTransition>` boundary itself to mount
or unmount (and it must wrap a DOM node and be placed before any DOM nodes); swapping children inside one persistent
boundary is an `update`, not enter/exit. Use `addTransitionType` inside the transition to label the cause of the change
and map `'to-new'`/`'to-old'` (or your own types) to classes in `enter`/`exit`; `default` supplies the fallback for
unlisted types, and `'none'` disables an animation. Respect `prefers-reduced-motion` in CSS; motion policy belongs to
the `accessibility` skill.

```tsx
// components/diff-view/DiffView.tsx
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
      {showNew ? (
        <ViewTransition
          key="new"
          enter={{ 'to-new': 'fade-in', default: 'none' }}
          exit={{ 'to-old': 'fade-out', default: 'none' }}
        >
          <p>New content</p>
        </ViewTransition>
      ) : (
        <ViewTransition
          key="old"
          enter={{ 'to-old': 'fade-in', default: 'none' }}
          exit={{ 'to-new': 'fade-out', default: 'none' }}
        >
          <p>Old content</p>
        </ViewTransition>
      )}
    </div>
  )
}
```

```css
@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes fade-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

::view-transition-new(.fade-in) {
  animation: fade-in 200ms ease-out;
}

::view-transition-old(.fade-out) {
  animation: fade-out 200ms ease-in;
}

@media (prefers-reduced-motion: reduce) {
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none;
  }
}
```

## Fragment refs

React 19.3 stabilizes fragment refs. Attach a ref to a Fragment to receive a `FragmentInstance` for focusing, observing,
or listening across a group of children without a wrapper element. Instance methods include `focus()`, `blur()`,
`observeUsing(observer)`, and `unobserveUsing(observer)`; always pair observation with `unobserveUsing`/observer cleanup
so hidden or unmounted groups do not retain nodes.

```tsx
// components/grouped-fields/GroupedFields.tsx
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

## Anti-patterns

- Swapping keyed children inside a persistent `<ViewTransition>` and expecting enter/exit; use `update`, or mount and
  unmount separate boundaries.
- Putting a DOM node before `<ViewTransition enter=...>` instead of letting the boundary itself mount the node.
- Omitting `prefers-reduced-motion` handling from view transition CSS.
- Using fragment refs to avoid adding semantic elements or labels that the accessibility tree needs.

## Validation

- Verify enter/exit classes activate for each transition type and that `update` handles in-place changes.
- Confirm reduced-motion CSS disables view transition animations and controls remain usable during transitions.
- Typecheck transition maps, `addTransitionType` calls, and `FragmentInstance` refs with `tsc --noEmit`.

## Sources

- [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-30).
- [ViewTransition](https://react.dev/reference/react/ViewTransition) and
  [addTransitionType](https://react.dev/reference/react/addTransitionType) (accessed 2026-12-30).
- [Fragment](https://react.dev/reference/react/Fragment) (accessed 2026-12-30).
