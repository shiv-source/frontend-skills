# Forms and Actions

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Building forms with `<form action>`, `useActionState`, `useFormStatus`, or `useOptimistic`.
- Designing progressive enhancement, pending UI, or client/server validation boundaries.

## Action model

A form action is a function passed to `<form action={...}>` or `<button formAction={...}>`. React 19 accepts either a
Server Function or a client async function. React owns the action/form contract: pending state, form reset behavior,
optimistic state, and progressive enhancement. The framework or bundler owns Server Function transport, authorization,
and execution; React does not make a client action secure.

- Server-side validation and authorization are mandatory regardless of client validation.
- Return expected validation errors as action state; throw only for unexpected failures that an error boundary should
  handle.
- Prefer one action round trip that returns updated state over chaining client Effects after submit.
- Actions run in transitions, so pending UI does not block unrelated interaction.

## `useActionState`

`useActionState(action, initialState)` returns `[state, formAction, isPending]`. The action receives the previous state
and the form data (or a dispatched payload). Use it for server actions and client actions alike; the action must be
stable or declared outside the component.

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

`useFormStatus` reads the status of the parent `<form>` and must be called from a component rendered inside that form,
not from the component that renders the form. Its fields are `pending`, `data`, `method`, and `action`. Use it for
reusable submit buttons or field sets.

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

Do not use `useFormStatus` to infer whether a specific action succeeded; read the action state returned by
`useActionState`.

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

Generate optimistic ids once in the event handler (`crypto.randomUUID()`), not during render, so list keys stay stable
and unique.

## Progressive enhancement and reset

- Use `<form action={...}>` with a real server endpoint/action so the form can submit without client JavaScript where
  the framework supports it.
- Do not call `preventDefault()` on a form with a React action; let React manage submission.
- Call `requestFormReset(form)` from `react-dom` when you need to reset an uncontrolled form after an action completes
  outside React's automatic reset behavior.
- Keep button names stable while pending; expose busy state with `disabled` and `aria-busy` rather than removing the
  label.

```tsx
import { requestFormReset } from 'react-dom'
import type { FormEvent } from 'react'

export function resetAfterSubmit(event: FormEvent<HTMLFormElement>): void {
  requestFormReset(event.currentTarget)
}
```

## Validation boundaries

- Validate format and usability on the client for immediate feedback; validate trust, permissions, uniqueness, and
  business rules on the server.
- Return field-level errors in action state and bind them to inputs with `aria-invalid` and `aria-describedby`. Never
  rely on color alone.
- Treat external payloads as `unknown` in server code and parse them before use.
- Redact sensitive failures; do not echo passwords, tokens, or internal stack traces into form state.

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

- Test submit, pending, success, and field-error states with Testing Library `user-event`.
- Verify the form still submits correctly without client JavaScript when the framework supports it.
- Type action state and payloads explicitly; ensure `tsc --noEmit` passes with no `any`.
- Assert error messages are programmatically associated and announced; hand off WCAG checks to the `accessibility` skill
  when deeper review is needed.

## Sources

- [React docs: Actions](https://react.dev/reference/react/useActionState) (accessed 2026-12-30).
- [useFormStatus](https://react.dev/reference/react-dom/hooks/useFormStatus) and
  [useOptimistic](https://react.dev/reference/react/useOptimistic) (accessed 2026-12-30).
- [requestFormReset](https://react.dev/reference/react-dom/requestFormReset) (accessed 2026-12-30).
- [React 19 release notes](https://react.dev/blog/2024/12/05/react-19) (accessed 2026-12-30).
