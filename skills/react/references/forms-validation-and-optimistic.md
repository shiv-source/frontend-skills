# Forms Validation and Optimistic UI

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Narrowing `FormData` safely, dispatching payload-based actions, recovering from optimistic errors, or reading
  `useFormStatus` fields.
- Designing client/server validation boundaries and accessible error feedback.

## FormData and validation boundaries

- `FormData.get()` returns `FormDataEntryValue | null` (`string | File | null`); narrow with `typeof value === 'string'`
  instead of `String(value)`, which turns a `File` into `"[object File]"`.
- Validate format and usability on the client; validate trust, permissions, uniqueness, and business rules on the
  server. Treat external payloads as `unknown` and parse them before use.
- Return field-level errors in action state, bound with `aria-invalid` and `aria-describedby`; never rely on color alone
  or echo passwords/tokens/stack traces into form state.

```ts
// app/forms/readFormValue.ts
export function readFormString(formData: FormData, key: string): string | null {
  const value = formData.get(key)
  return typeof value === 'string' ? value : null
}
```

## Payload-based `useActionState`

For repeated rows or updates, dispatch a typed payload with the action dispatcher instead of building a hidden form:

```tsx
// app/messages/message-form.tsx
'use client'

import { useActionState, useId } from 'react'

interface FormState {
  ok: boolean
  error?: string
}

async function updateMessage(_previous: FormState, payload: { id: string; text: string }): Promise<FormState> {
  if (payload.text.trim().length === 0) return { ok: false, error: 'Text is required.' }
  const response = await fetch(`/api/messages/${encodeURIComponent(payload.id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return response.ok ? { ok: true } : { ok: false, error: 'Save failed.' }
}

export function MessageForm({ id }: { id: string }) {
  const [state, dispatch, isPending] = useActionState(updateMessage, { ok: false })
  const inputId = useId()
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const text = new FormData(event.currentTarget).get('text')
        if (typeof text === 'string') dispatch({ id, text })
      }}
    >
      <label htmlFor={inputId}>Message</label>
      <input id={inputId} name="text" aria-invalid={Boolean(state.error)} />
      {state.error ? <p role="alert">{state.error}</p> : null}
      <button type="submit" disabled={isPending}>
        {isPending ? 'Saving...' : 'Save'}
      </button>
    </form>
  )
}
```

## `useFormStatus` fields

`useFormStatus` must run inside the `<form>` (not the component rendering it) and exposes `pending`, `data`, `method`,
and `action`. Read `data` defensively because entries may be `File` or `null`:

```tsx
// app/messages/submit-button.tsx
'use client'

import { useFormStatus } from 'react-dom'

export function SubmitButton({ label }: { label: string }) {
  const { pending, data, method, action } = useFormStatus()
  const textValue = data?.get('text')
  const text = typeof textValue === 'string' ? textValue : ''
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      data-method={method}
      data-action={typeof action === 'string' ? action : undefined}
    >
      {pending ? (text ? `Sending ${text}...` : 'Sending...') : label}
    </button>
  )
}
```

## Optimistic error recovery

`useOptimistic` renders temporary state while an action/transition is pending and reverts when it settles. Keep the
optimistic update synchronous inside the transition, catch failures to show a recoverable message, and reconcile
canonical state only after success (wrap post-await setters in `startTransition`). Generate optimistic IDs once in the
event handler, not during render. Never treat optimistic state as validation or authorization.

```tsx
// app/messages/messages-panel.tsx
'use client'

import { useOptimistic, useState, useTransition } from 'react'

export interface Message {
  id: string
  text: string
  sending?: boolean
}

async function sendMessage(text: string): Promise<void> {
  const response = await fetch('/api/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!response.ok) throw new Error('send failed')
}

export function MessagesPanel({ initial }: { initial: readonly Message[] }) {
  const [messages, setMessages] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [optimisticMessages, addOptimisticMessage] = useOptimistic(
    messages,
    (current: readonly Message[], message: Message): readonly Message[] => [...current, message],
  )
  const [isPending, startTransition] = useTransition()

  function handleSend(text: string): void {
    const optimisticMessage: Message = { id: crypto.randomUUID(), text, sending: true }
    setError(null)
    startTransition(async () => {
      addOptimisticMessage(optimisticMessage)
      try {
        await sendMessage(text)
        startTransition(() => setMessages((current) => [...current, { id: optimisticMessage.id, text }]))
      } catch {
        setError('Message failed to send. Your text is still available.')
      }
    })
  }

  return (
    <section>
      {optimisticMessages.map((message) => (
        <p key={message.id} aria-busy={message.sending}>
          {message.text}
        </p>
      ))}
      <button type="button" disabled={isPending} onClick={() => handleSend('Hello')}>
        Send
      </button>
      {error ? <p role="alert">{error}</p> : null}
    </section>
  )
}
```

## Anti-patterns

- Coercing `FormData` values with `String(...)` without narrowing; trusting client validation for authorization.
- Clearing user input or hiding errors when an optimistic update fails; updating state after `await` outside a
  transition; generating optimistic IDs during render.
- Calling `useFormStatus` in the component that renders `<form>`; relying on color alone for errors.

## Validation

- Test submit, pending, success, field-error, and optimistic rollback states with `user-event`; assert accessible error
  associations and recovery messages.
- Type action state/payloads explicitly and keep `tsc --noEmit` free of `any`; verify server authorization and error
  redaction in the owning framework skill.
- Run `eslint-plugin-react-hooks` and confirm no set-state-in-effect or transition warnings.

## Sources

- [React `useActionState`](https://react.dev/reference/react/useActionState),
  [`useOptimistic`](https://react.dev/reference/react/useOptimistic), and
  [`useFormStatus`](https://react.dev/reference/react-dom/hooks/useFormStatus) (accessed 2026-12-30).
- [React 19 release notes](https://react.dev/blog/2024/12/05/react-19) and
  [Actions guide](https://react.dev/reference/react/useActionState) (accessed 2026-12-30).
