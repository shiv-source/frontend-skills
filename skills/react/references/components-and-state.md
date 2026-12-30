# Components and State

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Designing component APIs, props, `children`, or composition.
- Choosing where state lives, using Context, refs, keys, or typed props.

## Component model

Components are pure functions of props and state. Keep rendering side-effect free: no DOM reads or writes, mutations,
subscriptions, or fetches during render. Side effects belong in event handlers or Effects.

Prefer composition over configuration: pass data through props, pass UI through `children` or slot props, and lift state
only to the closest common parent that needs it. Use Context for data needed by a wide subtree (theme, locale,
authenticated viewer) rather than as a default replacement for explicit props.

- `ref` is a normal prop in React 19. Do not wrap components in `forwardRef`; type it with
  `ComponentPropsWithRef<'input'>` or an explicit `Ref<HTMLInputElement>` prop.
- Ref callbacks may return a cleanup function. Use the returned function to detach handlers or release resources instead
  of relying on a separate null callback.
- `useRef` requires an initial value in React 19. Use `useRef<T | null>(null)` when the value starts empty.

```tsx
// components/field/Field.tsx
import { useId, type ComponentPropsWithRef, type ReactNode } from 'react'

interface FieldProps extends ComponentPropsWithRef<'input'> {
  label: string
  hint?: ReactNode
}

export function Field({ label, hint, id: providedId, ...inputProps }: FieldProps) {
  const generatedId = useId()
  // Derive from useId or an explicit id prop, never from a non-unique name.
  const id = providedId ?? generatedId
  const hintId = hint ? `${id}-hint` : undefined
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-describedby={hintId} {...inputProps} />
      {hint ? <p id={hintId}>{hint}</p> : null}
    </div>
  )
}
```

Use `ComponentProps<'button'>` or `ComponentProps<typeof Button>` instead of handwritten DOM prop types. Public
components should have explicit prop interfaces; avoid `any` and unnecessary type assertions.

## State design

- Derive values during render instead of storing derived state. If a value can be computed from props or state, compute
  it; do not duplicate it in `useState`.
- Reset or remount state with `key` when an entity changes identity (for example a profile page keyed by user id) rather
  than synchronizing props into state in an Effect.
- Use `useReducer` for multi-field transitions where next state depends on previous state or many actions share logic.
- Keep state minimal and serializable. Avoid storing DOM nodes, functions, or derived collections in state.
- Use `useId` for generated DOM IDs used by labels and ARIA relationships so server and client output match.

```ts fragmentx
import { useId, useReducer } from 'react'

type Step = 'idle' | 'validating' | 'ready'
interface State {
  step: Step
  email: string
}

type Action = { type: 'edit'; email: string } | { type: 'submit' } | { type: 'reset' }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'edit':
      return { step: 'idle', email: action.email }
    case 'submit':
      return { ...state, step: 'validating' }
    case 'reset':
      return { step: 'idle', email: '' }
  }
}
```

## Context

Create Context with a sensible default or `null`, and provide a typed hook that fails clearly when used outside the
provider. Memoize the provider value only when the value would otherwise change on every render and consumers are proven
to re-render. Do not split one Context into many solely for performance without measurement; React Compiler removes many
re-render concerns.

```ts
// components/theme-provider/themeContext.ts
import { createContext } from 'react'

export interface Theme {
  name: 'light' | 'dark'
  toggle: () => void
}

export const ThemeContext = createContext<Theme | null>(null)
```

```tsx
// components/theme-provider/ThemeProvider.tsx
import type { ReactNode } from 'react'
import { ThemeContext, type Theme } from './themeContext'

export interface ThemeProviderProps {
  value: Theme
  children: ReactNode
}

export function ThemeProvider({ value, children }: ThemeProviderProps) {
  return <ThemeContext value={value}>{children}</ThemeContext>
}
```

```ts
// hooks/useTheme.ts
import { useContext } from 'react'
import { ThemeContext, type Theme } from '../components/theme-provider/themeContext'

export function useTheme(): Theme {
  const theme = useContext(ThemeContext)
  if (!theme) throw new Error('useTheme must be used inside ThemeProvider')
  return theme
}
```

React 19 renders `<ThemeContext value={...}>` directly; `ThemeContext.Provider` still works but is no longer required.
`createContext` lives in client modules; in React 19.3 a Server Component may render that client Context directly, but
cannot create Context or call `useContext`.

## Refs

Use refs for imperative DOM access, focus management, and storing mutable values that do not affect output. Do not read
or write `ref.current` during render except for lazy initialization. For custom imperative APIs, pair
`useImperativeHandle` with a forwarded ref prop (see hooks reference).

## Keys and lists

Use stable, domain-based keys for list items. Array indexes are unsafe for reorderable, removable, or stateful rows
because React reuses the wrong component state. Do not generate keys during render from random values or timestamps.
Keys are not props; never rely on `key` inside the child component.

```ts fragmentx
interface Todo {
  id: string
  title: string
}

export function TodoList({ todos }: { todos: readonly Todo[] }) {
  return (
    <ul>
      {todos.map((todo) => (
        <li key={todo.id}>{todo.title}</li>
      ))}
    </ul>
  )
}
```

## TypeScript patterns

- Type event handlers explicitly (`ChangeEvent<HTMLInputElement>`) only when the inline handler does not infer the type;
  rely on JSX inference first.
- Treat external input and API JSON as `unknown`; narrow with a type guard or schema before rendering or storing it.
- Model async or mutually exclusive UI as a discriminated union and handle every case; avoid `any`, non-null assertions,
  and double casts.
- Generic components should preserve literal types when useful and avoid `any` defaults; default to `unknown` and
  constrain with `extends`.
- Forward refs and DOM attributes with `ComponentPropsWithRef<'element'>` or an explicit `Ref` prop; type exported
  component props and helpers explicitly.
- Do not use removed legacy APIs (`ReactDOM.render`, `findDOMNode`, legacy string refs, `defaultProps` on function
  components). They belong only in migration notes.

## Anti-patterns

```tsx anti-pattern
// Avoid: deriving state in an Effect instead of computing during render.
useEffect(() => {
  setFullName(`${first} ${last}`)
}, [first, last])

// Avoid: array index key for reorderable rows.
items.map((item, index) => <Row key={index} item={item} />)

// Avoid: forwardRef wrapper when a normal ref prop works in React 19.
const Input = forwardRef<HTMLInputElement, Props>((props, ref) => <input ref={ref} {...props} />)
```

## Validation

- Run `tsc --noEmit` in strict mode and confirm no `any` or suppression comments were added.
- Test prop variants and list reordering; assert that state follows the keyed entity, not the position.
- Run `eslint-plugin-react-hooks` and fix purity or derived-state diagnostics.
- Exercise Context consumers outside their provider to confirm the error path is clear.

## Sources

- [React reference: components and APIs](https://react.dev/reference/react) (accessed 2026-12-30).
- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-30).
- [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-30).
- [React DOM common components](https://react.dev/reference/react-dom/components/common) (accessed 2026-12-30).
