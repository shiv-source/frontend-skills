# Error Handling and Recovery

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Handling expected errors, `notFound()`, `error.tsx`, `global-error.tsx`, `catchError`, or redirect/not-found
  semantics.
- Designing safe fallback UI or deciding where event/async errors belong.

## Expected errors as values

Model expected failures (validation, missing resources, permission denials) as return values, not thrown exceptions.
Forms return typed field errors through `useActionState`; Server Components render explicit empty or unavailable states.
Use `notFound()` for missing resources, paired with a `not-found.tsx` file.

```tsx
// app/posts/[slug]/page.tsx
import { notFound } from 'next/navigation'

export default async function PostPage({ params }: PageProps<'/posts/[slug]'>) {
  const { slug } = await params
  const post = await findPost(slug)
  if (!post) notFound()
  return (
    <article>
      <h1>{post.title}</h1>
    </article>
  )
}

async function findPost(slug: string): Promise<{ title: string } | null> {
  void slug
  return null
}
```

`redirect()`, `permanentRedirect()`, and `notFound()` throw special control-flow signals. Do not wrap code that may call
them in a broad `try/catch` that swallows those signals; let them propagate.

## File conventions

- `error.tsx` is a **Client Component** error boundary for uncaught render errors in its segment. It receives
  `{ error, retry }` (`{ error, reset }` is also available; prefer `retry()` which re-fetches and re-renders the
  segment). `error` is `unknown`: a Server Component error arrives as an `Error` with a generic production message and a
  `digest`; a Client Component error may be any value. Narrow with `instanceof Error`.
- `global-error.tsx` catches errors in the root layout and must render its own `<html>` and `<body>`. Use it for
  last-resort fallback, not normal segment handling.
- `not-found.tsx` renders the UI for `notFound()` and unmatched routes. `loading.tsx` belongs to streaming (data
  fetching); error and not-found UI belong here.
- Error boundaries do not catch event-handler, timer, or detached async callback errors. Handle those with explicit
  `try`/`catch` and typed fallback state. Errors thrown inside a `startTransition` bubble to the nearest error boundary.

```tsx
// app/dashboard/error.tsx
'use client'

import { useEffect } from 'react'

export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[dashboard-error]', message)
  }, [error])

  const digest = error instanceof Error && 'digest' in error ? String(error.digest) : null

  return (
    <section role="alert">
      <h2>Dashboard unavailable</h2>
      <p>We could not load this section. Try again, or continue to another page.</p>
      {digest ? <p>Reference: {digest}</p> : null}
      <button type="button" onClick={() => retry()}>
        Try again
      </button>
    </section>
  )
}
```

```tsx
// app/global-error.tsx
'use client'

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  void error
  return (
    <html lang="en">
      <body>
        <main role="alert">
          <h1>Application error</h1>
          <button type="button" onClick={() => retry()}>
            Reload
          </button>
        </main>
      </body>
    </html>
  )
}
```

## Component-level boundaries with `catchError`

`catchError` from `next/error` (16.3+) creates component-level error boundaries that preserve `notFound`/`redirect`
behavior and expose `retry()` to re-fetch and re-render Server Components. Use it when a seeded error boundary around
one widget is better than a whole-segment `error.tsx`. `catchError` works from Client Components.

```tsx
// components/widget-boundary/WidgetBoundary.tsx
'use client'

import { catchError, type ErrorInfo } from 'next/error'

function WidgetFallback(props: { title: string }, { error, retry }: ErrorInfo) {
  void error
  return (
    <section role="alert">
      <h2>{props.title}</h2>
      <button type="button" onClick={() => retry()}>
        Retry
      </button>
    </section>
  )
}

export const WidgetBoundary = catchError(WidgetFallback)
```

```tsx
// app/dashboard/_components/Sidebar.tsx
import { Suspense, type ReactNode } from 'react'
import { WidgetBoundary } from '../../../components/widget-boundary/WidgetBoundary'

export function Sidebar({ children }: { children: ReactNode }) {
  return (
    <WidgetBoundary title="Recommendations">
      <Suspense fallback={<p>Loading recommendations...</p>}>{children}</Suspense>
    </WidgetBoundary>
  )
}
```

## Safe fallback UI and reporting

- Never render raw error messages, stack traces, database details, tokens, or secrets. Server Component error messages
  are intentionally generic in production; use `error.digest` to correlate with server logs.
- Report server-side with redaction and structured context (route, release, request ID). Client error reporting must not
  leak PII or credentials; see the debugging companion for investigation workflow.
- Provide a meaningful recovery action (retry, navigate home, reload) and accessible status/alert semantics; do not move
  focus unexpectedly.
- `suppressHydrationWarning` and swallowed warnings are not error handling; fix the root cause.

## Anti-patterns

- Throwing for expected validation failures instead of returning typed state.
- Using `error.tsx` to catch event-handler or unawaited async errors.
- Exposing `error.message` from server errors or stack traces in production UI.
- Placing `redirect`/`notFound` inside a broad `try/catch` that catches the thrown signal.
- Resetting an error boundary without fixing the cause, creating an infinite retry loop.
- Making `error.tsx` a Server Component, or forgetting `<html>`/`<body>` in `global-error.tsx`.
- Relying on `global-error.tsx` for segment-level recovery instead of nested `error.tsx`/`catchError`.

## Validation

- Test expected errors as values, `notFound()`, nested `error.tsx`, `global-error.tsx`, and `catchError` retry paths.
- Verify redirects and `notFound()` propagate through boundaries without being swallowed.
- Assert fallback UI exposes `role="alert"`, a working retry control, and no raw internal details.
- Check server logs contain the digest matching the user-facing reference ID, with secrets redacted.
- Typecheck error props and `ErrorInfo` with strict TypeScript; no `any`.

## Sources

- [Next.js error handling](https://nextjs.org/docs/app/getting-started/error-handling) and
  [`error.tsx`](https://nextjs.org/docs/app/api-reference/file-conventions/error) (accessed 2026-12-30).
- [`catchError`](https://nextjs.org/docs/app/api-reference/functions/catchError) and
  [`notFound`](https://nextjs.org/docs/app/api-reference/functions/not-found) (accessed 2026-12-30).
- [`redirect`](https://nextjs.org/docs/app/api-reference/functions/redirect) and
  [Next.js 16.3 release notes](https://nextjs.org/blog/next-16-3) (accessed 2026-12-30).
- [Next.js data security](https://nextjs.org/docs/app/guides/data-security) (accessed 2026-12-30).
