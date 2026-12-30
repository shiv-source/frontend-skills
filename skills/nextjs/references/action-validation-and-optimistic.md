# Action Validation and Optimistic UI

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Building form UI with `useActionState`, `useFormStatus`, `useOptimistic`, pending state, or progressive enhancement.
- Shaping field validation feedback, error state, or form reset behavior.

## Action state and validation

Keep shared types and initial state in a neutral module imported by both the action and client form. Treat `FormData`
and arguments as `unknown`, validate shape and ownership (use a schema library such as zod/valibot and map issues to
field errors when validation grows), return typed field errors, and never throw for expected validation failures.

```ts
// app/posts/formState.ts
export interface PostFormState {
  ok: boolean
  errors: Partial<Record<'title' | 'body', string>>
  message: string
}

export const emptyPostState: PostFormState = { ok: false, errors: {}, message: '' }
```

```ts
// app/posts/actions.ts
'use server'

import { revalidatePath, updateTag } from 'next/cache'
import type { PostFormState } from './formState'

export async function createPost(previous: PostFormState, formData: FormData): Promise<PostFormState> {
  void previous
  const session = await getSession()
  if (!session) return { ok: false, errors: {}, message: 'You must be signed in.' }

  const titleValue = formData.get('title')
  const bodyValue = formData.get('body')
  const title = typeof titleValue === 'string' ? titleValue.trim() : ''
  const body = typeof bodyValue === 'string' ? bodyValue.trim() : ''
  const errors: PostFormState['errors'] = {}
  if (title.length < 3) errors.title = 'Title needs at least 3 characters.'
  if (body.length < 10) errors.body = 'Body needs at least 10 characters.'
  if (Object.keys(errors).length > 0) return { ok: false, errors, message: 'Fix the highlighted fields.' }

  await insertPost({ authorId: session.userId, title, body })
  updateTag('posts')
  revalidatePath('/posts')
  return { ok: true, errors: {}, message: 'Post created.' }
}

async function getSession(): Promise<{ userId: string } | null> {
  return null
}
async function insertPost(post: { authorId: string; title: string; body: string }): Promise<void> {
  void post
}
```

## Forms and pending/optimistic UI

Use `<form action={action}>` with `useActionState` for state and pending state, and `useFormStatus` inside a child
component for reusable submit buttons. Use `useOptimistic` for temporary UI; never treat it as validation or
authorization. Keep one component per file.

```tsx
// app/posts/_components/SubmitButton.tsx
'use client'

import { useFormStatus } from 'react-dom'

export function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} aria-busy={pending}>
      {pending ? 'Publishing...' : 'Publish'}
    </button>
  )
}
```

```tsx
// app/posts/_components/PostForm.tsx
'use client'

import { useActionState, useId } from 'react'
import { createPost } from '../actions'
import { emptyPostState } from '../formState'
import { SubmitButton } from './SubmitButton'

export function PostForm() {
  const [state, formAction] = useActionState(createPost, emptyPostState)
  const formId = useId()
  const titleId = `${formId}-title`
  const bodyId = `${formId}-body`

  return (
    <form action={formAction}>
      <label htmlFor={titleId}>Title</label>
      <input
        id={titleId}
        name="title"
        aria-invalid={Boolean(state.errors.title)}
        aria-describedby={state.errors.title ? `${titleId}-error` : undefined}
      />
      {state.errors.title ? (
        <p id={`${titleId}-error`} role="alert">
          {state.errors.title}
        </p>
      ) : null}

      <label htmlFor={bodyId}>Body</label>
      <textarea
        id={bodyId}
        name="body"
        aria-invalid={Boolean(state.errors.body)}
        aria-describedby={state.errors.body ? `${bodyId}-error` : undefined}
      />
      {state.errors.body ? (
        <p id={`${bodyId}-error`} role="alert">
          {state.errors.body}
        </p>
      ) : null}

      <SubmitButton />
      <p role="status">{state.message}</p>
    </form>
  )
}
```

- Progressive enhancement: a `<form action={...}>` with a Server Action works before client JavaScript loads when the
  action is a Server Function. Do not call `preventDefault()` on the form.
- Reset forms intentionally with `requestFormReset` (or `useOptimistic` reset) when needed; keep button accessible names
  stable while pending.
- Expected validation errors belong in action state tied to fields with `aria-invalid` and `aria-describedby`; validate
  `FormData` values as `unknown` and return typed field errors rather than throwing.
- Use `useOptimistic` only for temporary pending UI; server validation and authorization remain authoritative.

## Anti-patterns

- Trusting optimistic or client-side validation as a security boundary.
- Using `useFormStatus` outside the form subtree or replacing button labels while pending.
- Throwing for expected field validation errors instead of returning typed state.

## Validation

- Assert pending, optimistic, field-error, and success UI with Testing Library `user-event`.
- Confirm the form submits without client JavaScript where progressive enhancement is claimed.
- Type action state and payloads explicitly; keep `tsc --noEmit` free of `any`.

## Sources

- [Next.js forms guide](https://nextjs.org/docs/app/guides/forms) and
  [mutating data](https://nextjs.org/docs/app/getting-started/mutating-data) (accessed 2026-12-30).
- [Next.js Server Actions and Mutations](https://nextjs.org/docs/app/guides/server-actions) (accessed 2026-12-30).
- [React useActionState](https://react.dev/reference/react/useActionState),
  [useFormStatus](https://react.dev/reference/react-dom/hooks/useFormStatus), and
  [useOptimistic](https://react.dev/reference/react/useOptimistic) (accessed 2026-12-30).
