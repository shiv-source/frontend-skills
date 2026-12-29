# Server Actions and Forms

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Creating Server Functions/Server Actions, `<form action>`, validation, pending/optimistic UI, or revalidating after a
  mutation.

## Server Functions are public endpoints

`'use server'` marks a Server Function callable from Client Components. In Next.js it runs as a POST request against the
page that invokes it. Treat every action as an untrusted entry point:

- Authenticate and authorize inside every action, near the data; rendering a form only for signed-in users is not a
  security boundary.
- Validate `FormData`, arguments, and identifiers; treat them as `unknown` until parsed. Schema validation checks shape
  only — also check ownership (IDOR) from the session.
- Return only the fields the UI needs; action results are serialized to the client. Never return raw database rows,
  secrets, tokens, or stack traces.
- Model expected validation errors as returned state, not thrown exceptions. Throw/redirect only for unexpected failures
  or control flow.

See the security reference for authentication, closure encryption, origins, and rate limiting.

```ts
// app/posts/actions.ts
'use server'

import { revalidatePath, updateTag } from 'next/cache'

export interface PostFormState {
  ok: boolean
  errors: Partial<Record<'title' | 'body', string>>
  message: string
}

export const emptyPostState: PostFormState = { ok: false, errors: {}, message: '' }

export async function createPost(previous: PostFormState, formData: FormData): Promise<PostFormState> {
  void previous
  const session = await getSession()
  if (!session) return { ok: false, errors: {}, message: 'You must be signed in.' }

  const title = formData.get('title')
  const body = formData.get('body')
  const errors: PostFormState['errors'] = {}
  if (typeof title !== 'string' || title.trim().length < 3) errors.title = 'Title needs at least 3 characters.'
  if (typeof body !== 'string' || body.trim().length < 10) errors.body = 'Body needs at least 10 characters.'
  if (Object.keys(errors).length > 0) return { ok: false, errors, message: 'Fix the highlighted fields.' }

  await insertPost({ authorId: session.userId, title: title.trim(), body: body.trim() })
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
authorization.

```tsx
'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { createPost, emptyPostState } from './actions'

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} aria-busy={pending}>
      {pending ? 'Publishing...' : 'Publish'}
    </button>
  )
}

export function PostForm() {
  const [state, formAction] = useActionState(createPost, emptyPostState)
  return (
    <form action={formAction}>
      <label htmlFor="title">Title</label>
      <input id="title" name="title" aria-invalid={Boolean(state.errors.title)} />
      {state.errors.title ? <p role="alert">{state.errors.title}</p> : null}

      <label htmlFor="body">Body</label>
      <textarea id="body" name="body" aria-invalid={Boolean(state.errors.body)} />
      {state.errors.body ? <p role="alert">{state.errors.body}</p> : null}

      <SubmitButton />
      <p role="status">{state.message}</p>
    </form>
  )
}
```

- Progressive enhancement: a `<form action={...}>` with a Server Action works before client JavaScript loads when the
  action is a Server Function. Do not call `preventDefault()` on the form.
- Reset forms intentionally with `requestFormReset` when needed; keep button accessible names stable while pending.
- Expected validation errors belong in action state tied to fields with `aria-invalid` and `aria-describedby`; do not
  rely on color alone.

## Single-roundtrip updates and sequential dispatch

- Next.js dispatches Server Actions one at a time per client; a second action waits for the first. Do not use
  `Promise.all` to parallelize Server Actions from the client. For parallel work, run it inside one action, fetch in
  parallel in a Server Component, or use a Route Handler for non-mutation requests.
- When an action triggers an immediate revalidation, the action result and a newly rendered RSC Payload for the current
  route return in the same response. A re-render is included when the action calls `updateTag`, `revalidatePath`,
  `revalidateTag` with a profile resolving to `expire: 0`, `refresh`, mutates cookies through `cookies()`, or calls
  `redirect`.
- `revalidateTag(tag, 'max')` (stale-while-revalidate) does **not** include a re-render in the action response; the page
  reflects the change on a later read.
- Place revalidation calls before `redirect`, because `redirect` throws and code after it does not run.
- After any mutation, invalidate the relevant Next.js cache tags and any mirrored client cache (for example an RTK Query
  cache) — they are separate layers with separate lifetimes.

```ts
'use server'

import { redirect } from 'next/navigation'
import { updateTag } from 'next/cache'

export async function archivePost(postId: string): Promise<void> {
  const session = await getSession()
  if (!session) redirect('/login')
  await archiveOwnedPost(postId, session.userId)
  updateTag('posts')
  redirect('/posts')
}

async function archiveOwnedPost(postId: string, userId: string): Promise<void> {
  void postId
  void userId
}
```

## Alternative action targets

- Call a Server Action from event handlers or Effects via a `startTransition` or direct call when a form is not
  appropriate; actions are still public POST endpoints and need the same checks.
- Use Route Handlers for webhooks, non-UI clients, or non-mutation endpoints; do not call Route Handlers from Server
  Components for the same app's data.
- Prefer auth libraries over hand-built session cryptography; cookie writes from actions must use secure flags.

## Anti-patterns

- Assuming only rendered forms can invoke an action, or trusting hidden inputs for identity/price/owner.
- Returning raw errors, database records, or secrets from an action.
- Throwing for expected validation failures instead of returning typed field errors.
- Calling `preventDefault()` on an action form or using `useFormStatus` outside the form subtree.
- Parallelizing actions with `Promise.all` from the client.
- Relying on `revalidateTag(tag, 'max')` for immediate read-your-writes; use `updateTag` or `{ expire: 0 }`.
- Calling `redirect` before revalidation, or calling `redirect` inside a try/catch that swallows it.

## Validation

- Test each action directly and through the form: unauthenticated, unauthorized/IDOR, invalid input, success, and thrown
  errors.
- Assert pending, optimistic, field-error, and success UI; confirm field errors are programmatically tied to inputs.
- Verify an action works without client JS where progressive enhancement is claimed.
- Confirm mutation + revalidation + re-render in one response with Playwright network assertions or Next DevTools.
- Typecheck action signatures and `useActionState` state with strict TypeScript; no `any`.

## Sources

- [Next.js forms guide](https://nextjs.org/docs/app/guides/forms) and
  [mutating data](https://nextjs.org/docs/app/getting-started/mutating-data) (accessed 2026-12-30).
- [Next.js Server Actions and Mutations](https://nextjs.org/docs/app/guides/server-actions) (accessed 2026-12-30).
- [React useActionState](https://react.dev/reference/react/useActionState),
  [useFormStatus](https://react.dev/reference/react-dom/hooks/useFormStatus), and
  [useOptimistic](https://react.dev/reference/react/useOptimistic) (accessed 2026-12-30).
- [Next.js data security](https://nextjs.org/docs/app/guides/data-security) (accessed 2026-12-30).
