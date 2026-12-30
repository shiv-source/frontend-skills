# Navigation and Prefetching

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Using `<Link>`, `next/form`, router hooks, redirects, `useLinkStatus`, view transitions, or slow-network pending UI.
- Configuring Partial Prefetching, `navigation()`/`prefetch()`, or understanding instant navigations and Activity state.

## Link and navigation APIs

- Use `<Link href="...">` for client-side navigation with prefetching. `next/form`'s `<Form>` extends HTML forms for
  search-param submissions with client navigation and prefetching.
- Hooks: `useRouter` (`push`, `replace`, `refresh`, `back`, `forward`, `prefetch`), `usePathname`, `useParams`,
  `useSearchParams`, `useSelectedLayoutSegment(s)`, and `useLinkStatus`.
- Native History API (`pushState`/`replaceState`) integrates with `usePathname`/`useSearchParams`; URL hook updates are
  scheduled as React Transitions.
- Redirects: use `redirect`/`permanentRedirect` in Server Components, Server Actions, Route Handlers, and Client
  Component render paths — not in Client event handlers (use `useRouter` there). Configure `next.config`
  `redirects`/`rewrites`/`headers` for static rules; Proxy runs before routes and config matching order matters.

```tsx
import Link from 'next/link'

export function Nav() {
  return (
    <nav>
      <Link href="/dashboard" prefetch={true}>
        Dashboard
      </Link>
      <Link href="/settings" prefetch="navigation">
        Settings
      </Link>
    </nav>
  )
}
```

`<Link prefetch="navigation">` (16.5) prefetches all cached content for an important link, including content normally
deferred by `navigation()`. Default `<Link>` loads the App Shell under Partial Prefetching; `<Link prefetch={true}>`
requests URL-specific cached content too.

```tsx
'use client'

import { useLinkStatus } from 'next/link'

export function PendingLabel() {
  const { pending } = useLinkStatus()
  return <span aria-live="polite">{pending ? 'Loading...' : ''}</span>
}
```

```tsx
import Form from 'next/form'

export function SearchForm() {
  return (
    <Form action="/search">
      <label htmlFor="q">Search</label>
      <input id="q" name="q" type="search" />
      <button type="submit">Search</button>
    </Form>
  )
}
```

```ts
import { redirect } from 'next/navigation'

export async function requireSession(): Promise<void> {
  const session = await getSession()
  if (!session) redirect('/login')
}

async function getSession(): Promise<{ userId: string } | null> {
  return null
}
```

## Prefetching and Partial Prefetching

- Next.js 16's prefetch cache is incremental: shared layouts are deduplicated, requests cancel when links leave the
  viewport, and invalidation triggers re-prefetching.
- Partial Prefetching extracts reusable App Shells per route and prefetches as much or as little content as a link
  requests. It requires `cacheComponents` and is enabled app-wide via `partialPrefetching: true` or per segment via the
  `prefetch` segment config; a segment's explicit `prefetch` value overrides the app default.
- `await navigation()` defers runtime work until an actual navigation (content stays out of the shell and per-link
  prefetches). `await prefetch()` defers until a per-link prefetch or navigation. Both require Cache Components and are
  scoped to the subtree below the call; wrap the deferred component in Suspense.
- Prefetching is **disabled in development**. Judge production prefetch behavior with the Navigation Inspector, Instant
  Insights, or `@next/playwright`'s `instant()` helper — not dev clicks.

```tsx
// app/posts/[slug]/page.tsx
import { Suspense } from 'react'
import { Comments } from './_components/Comments'

export default function PostPage({ params }: PageProps<'/posts/[slug]'>) {
  return (
    <Suspense fallback={<p>Loading comments...</p>}>
      <Comments params={params} />
    </Suspense>
  )
}
```

```tsx
// app/posts/[slug]/_components/Comments.tsx
import { navigation } from 'next/cache'

export async function Comments({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  await navigation()
  const comments = await loadComments(slug)
  return (
    <ul>
      {comments.map((comment) => (
        <li key={comment.id}>{comment.body}</li>
      ))}
    </ul>
  )
}

async function loadComments(slug: string): Promise<readonly { id: string; body: string }[]> {
  void slug
  return []
}
```

## Instant navigation, View Transitions, and Activity

- A navigation is instant when the browser renders the static/cached/fallback UI immediately while the server streams
  the rest. Instant Insights and the Navigation Inspector surface navigations that are not instant.
- View transitions are stable with React 19.3: wrap shared elements in `<ViewTransition name=...>` and use
  `transitionTypes` on `<Link>` and `useRouter().push()/replace()` for directional motion. Link/router navigations are
  transitions; browser Back/Forward, history swipes, and `router.back()`/`forward()` are not. CSS and reduced-motion
  ownership stay with the app/accessibility guidance.
- Cache Components preserve component state across navigations using React's `<Activity>`. Effects clean up and re-run,
  but `useState`, form values, and scroll position can persist. Close menus/dialogs explicitly, reset forms on
  navigation, and derive open state from the URL when old unmount behavior was relied on.

```tsx
import Link from 'next/link'

export function FeedLink() {
  return (
    <Link href="/feed" transitionTypes={['slide-in']}>
      Open feed
    </Link>
  )
}
```

```tsx
'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'

export function MobileMenu() {
  const pathname = usePathname()
  const [openPath, setOpenPath] = useState<string | null>(null)
  const open = openPath === pathname

  return (
    <div>
      <button type="button" aria-expanded={open} onClick={() => setOpenPath(open ? null : pathname)}>
        Menu
      </button>
      {open ? <nav aria-label="Mobile">Menu content</nav> : null}
    </div>
  )
}
```

## Slow-network UX

- Use `useLinkStatus` for per-link pending feedback, and `useTransition`/`isPending` for router updates.
- Keep accessible names stable while loading; disable repeated submissions with `disabled`/`aria-busy` rather than
  replacing the label with an icon only.
- Show pending state immediately for client navigations; do not rely solely on a global loading spinner that hides the
  current page.
- Respect reduced motion in view transition CSS (`@media (prefers-reduced-motion: reduce)` disables animations).

## Anti-patterns

- Calling `redirect()` inside a Client Component event handler; use `useRouter().push/replace`.
- Importing `next/router` (Pages Router) in App Router code.
- Using `middleware.ts` as current; Next.js 16 uses `proxy.ts`.
- Configuring both `partialPrefetching` and stale per-link assumptions, or judging prefetching in `next dev`.
- Relying on route components unmounting to close menus/dialogs under Cache Components Activity preservation.
- Removing the current route from the tree while a navigation is pending without pending feedback.
- Importing `next/form` and calling `preventDefault` instead of letting the form navigate.

## Validation

- Test links, back/forward, redirects, and pending states in a production build (`next start`) with network throttling.
- Use Playwright and `@next/playwright` `instant()` to assert the immediate UI on navigation and reload.
- Run the Navigation Inspector/Instant Insights in development and fix blocking navigations.
- Verify reduced-motion behavior and that view transitions do not trap focus or delay interactivity.
- Confirm route props and `<Link href>` types with `typedRoutes` and `npx tsc --noEmit`.

## Sources

- [Next.js linking and navigating](https://nextjs.org/docs/app/getting-started/linking-and-navigating) and
  [prefetching guide](https://nextjs.org/docs/app/guides/prefetching) (accessed 2026-12-30).
- [`<Link>`](https://nextjs.org/docs/app/api-reference/components/link),
  [`next/form`](https://nextjs.org/docs/app/api-reference/components/form), and
  [`useLinkStatus`](https://nextjs.org/docs/app/api-reference/functions/use-link-status) (accessed 2026-12-30).
- [`navigation`](https://nextjs.org/docs/app/api-reference/functions/navigation),
  [`prefetch`](https://nextjs.org/docs/app/api-reference/functions/prefetch), and
  [instant navigation](https://nextjs.org/docs/app/guides/instant-navigation) (accessed 2026-12-30).
- [Next.js view transitions](https://nextjs.org/docs/app/guides/view-transitions) and
  [Next.js 16.5 release notes](https://nextjs.org/blog/next-16-5) (accessed 2026-12-30).
