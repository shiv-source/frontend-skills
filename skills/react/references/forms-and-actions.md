# Forms and Actions

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Building forms with `<form action>`, `useActionState`, `useFormStatus`, or `useOptimistic`.
- Designing progressive enhancement, pending UI, or client/server validation boundaries.

## Action model

A form action is a function passed to `<form action={...}>` or `<button formAction={...}>`. React 19 accepts a Server
Function or a client async function. React owns pending state, form reset, optimistic state, and progressive
enhancement; the framework owns Server Function transport and authorization (React does not make client actions secure).

- Validate and authorize on the server regardless of client validation.
- Return expected validation errors as action state; throw only unexpected failures.
- Prefer one action round trip over chaining client Effects after submit.
- Actions run in transitions, so pending UI does not block unrelated interaction.

## `useActionState`

`useActionState(action, initialState)` returns `[state, formAction, isPending]`. The action receives the previous state
and the form data (or a dispatched payload); it must be stable or declared outside the component.

```tsx
import { useActionState, useId } from 'react'

interface FormState {
  ok: boolean
  errors: Partial<Record<'email' | 'password', string>>
  message: string
}

const initialState: FormState = { ok: false, errors: {}, message: '' }

export async function signUpAction(previous: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get('email') ?? '')
  const password = String(formData.get('password') ?? '')
  const errors: FormState['errors'] = {}

  if (!email.includes('@')) errors.email = 'Enter a valid email address.'
  if (password.length < 12) errors.password = 'Use at least 12 characters.'
  if (Object.keys(errors).length > 0) return { ok: false, errors, message: 'Fix the highlighted fields.' }

  await saveAccount({ email, password })
  return { ok: true, errors: {}, message: 'Account created.' }
}

export function SignUpForm() {
  const [state, formAction, isPending] = useActionState(signUpAction, initialState)
  const formId = useId()
  const emailId = `${formId}-email`
  const passwordId = `${formId}-password`

  return (
    <form action={formAction}>
      <label htmlFor={emailId}>Email</label>
      <input
        id={emailId}
        name="email"
        type="email"
        aria-invalid={Boolean(state.errors.email)}
        aria-describedby={state.errors.email ? `${emailId}-error` : undefined}
      />
      {state.errors.email ? (
        <p id={`${emailId}-error`} role="alert">
          {state.errors.email}
        </p>
      ) : null}

      <label htmlFor={passwordId}>Password</label>
      <input
        id={passwordId}
        name="password"
        type="password"
        aria-invalid={Boolean(state.errors.password)}
        aria-describedby={state.errors.password ? `${passwordId}-error` : undefined}
      />
      {state.errors.password ? (
        <p id={`${passwordId}-error`} role="alert">
          {state.errors.password}
        </p>
      ) : null}

      <button type="submit" disabled={isPending}>
        {isPending ? 'Creating account...' : 'Create account'}
      </button>
      <p role="status">{state.message}</p>
    </form>
  )
}

async function saveAccount(account: { email: string; password: string }): Promise<void> {
  void account
}
```

## `useFormStatus`

`useFormStatus` reads the parent `<form>` status and must be called from a component inside that form, not from the
component rendering the form. Its fields are `pending`, `data`, `method`, and `action`. Use it for reusable submit
buttons or field sets; read the `useActionState` result to determine whether a specific action succeeded.

```tsx
import { useFormStatus } from 'react-dom'

export function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} aria-busy={pending}>
      {pending ? 'Submitting...' : label}
    </button>
  )
}
```

## `useOptimistic`

`useOptimistic` renders a temporary state while an action is pending. It must be called from a component that performs
the action, and optimistic updates are reverted when the action settles. Never treat optimistic state as validation or
authorization.

```tsx
import { useOptimistic, useTransition } from 'react'

interface Message {
  id: string
  text: string
  sending?: boolean
}

interface MessageListProps {
  messages: readonly Message[]
  sendMessage: (text: string) => Promise<void>
}

export function MessageList({ messages, sendMessage }: MessageListProps) {
  const [optimisticMessages, addOptimisticMessage] = useOptimistic(
    messages,
    (current: readonly Message[], message: Message): readonly Message[] => [...current, message],
  )
  const [isPending, startTransition] = useTransition()

  function handleSend(text: string) {
    const optimisticMessage: Message = { id: crypto.randomUUID(), text, sending: true }
    startTransition(async () => {
      addOptimisticMessage(optimisticMessage)
      await sendMessage(text)
    })
  }

  return (
    <div>
      {optimisticMessages.map((message) => (
        <p key={message.id} aria-busy={message.sending}>
          {message.text}
        </p>
      ))}
      <button type="button" disabled={isPending} onClick={() => handleSend('Hello')}>
        Send
      </button>
    </div>
  )
}
```

Generate optimistic ids once in the event handler (`crypto.randomUUID()`), not during render.

## Progressive enhancement and reset

- Use `<form action={...}>` with a real server endpoint/action so the form can submit without client JavaScript where
  the framework supports it.
- Do not call `preventDefault()` on a form with a React action; let React manage submission.
- React automatically resets uncontrolled fields after a successful `<form action={...}>` submission;
  `requestFormReset(form)` is only for manual submission (`onSubmit` + `startTransition`), called inside the transition
  before awaiting after reading `FormData`; outside an Action or Transition it warns in development and resets
  synchronously.
- Keep button names stable while pending; expose busy state with `disabled` and `aria-busy`.

```tsx
// components/search-form/SearchForm.tsx
import { startTransition, type FormEvent } from 'react'
import { requestFormReset } from 'react-dom'

export function SearchForm({ search }: { search: (query: string) => Promise<void> }) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const query = new FormData(form).get('query')
    if (typeof query !== 'string') return
    startTransition(async () => {
      requestFormReset(form)
      await search(query)
    })
  }
  return (
    <form onSubmit={handleSubmit}>
      <input name="query" aria-label="Search query" />
      <button type="submit">Search</button>
    </form>
  )
}
```

## Validation boundaries

- Validate format and usability on the client; validate trust, permissions, uniqueness, and business rules on the
  server.
- Return field-level errors in action state, bound with `aria-invalid` and `aria-describedby`; never rely on color
  alone.
- Treat external payloads as `unknown` and parse them before use.
- Redact sensitive failures; never echo passwords, tokens, or internal stack traces into form state.

## Anti-patterns

```tsx anti-pattern
// Avoid: preventDefault on a React action form.
;<form action={action} onSubmit={(event) => event.preventDefault()} />

// Avoid: calling useFormStatus in the same component that renders <form>.
function Form() {
  const { pending } = useFormStatus()
  return <form action={action}>{pending ? 'Working' : <button>Send</button>}</form>
}

// Avoid: trusting client validation or optimistic state for authorization.
```

## Validation

- Test submit, pending, success, and field-error states with `user-event`.
- Verify progressive enhancement submits without client JavaScript where the framework supports it.
- Type action state and payloads explicitly; keep `tsc --noEmit` free of `any`.
- Assert errors are programmatically associated and announced; hand WCAG checks to `accessibility`.

## Sources

- [React docs: Actions](https://react.dev/reference/react/useActionState) (accessed 2026-12-30).
- [useFormStatus](https://react.dev/reference/react-dom/hooks/useFormStatus) and
  [useOptimistic](https://react.dev/reference/react/useOptimistic) (accessed 2026-12-30).
- [requestFormReset](https://react.dev/reference/react-dom/requestFormReset) (accessed 2026-12-30).
- [React 19 release notes](https://react.dev/blog/2024/12/05/react-19) (accessed 2026-12-30).
