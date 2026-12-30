# Navigation Traps

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Rendering per-link pending indicators with `useLinkStatus` without layout shifts or noisy announcements.
- Using URL hooks such as `usePathname` in shared layouts or components under Cache Components.

## `useLinkStatus` pending indicators

`useLinkStatus` must be rendered inside a `<Link>` descendant. Inline text swaps and `aria-live` announcements on every
navigation cause layout shifts and noisy screen reader output; render a fixed-size, always-present hint (often
`aria-hidden`) and change its opacity or class while pending.

```tsx
// components/pending-label/PendingLabel.tsx
'use client'

import Link, { useLinkStatus } from 'next/link'

export function PendingLabel() {
  const { pending } = useLinkStatus()
  return <span aria-hidden className={pending ? 'pending' : undefined} style={{ width: '1em', height: '1em' }} />
}

export function PostLink() {
  return (
    <Link href="/posts/next">
      Next post <PendingLabel />
    </Link>
  )
}
```

## URL hooks and Suspense

`usePathname`, `useParams`, `useSelectedLayoutSegment(s)`, and `useSearchParams` can suspend under Cache Components when
the pathname depends on params not yet generated (`useSearchParams` always needs Suspense). Render URL-hook consumers in
shared layouts inside a `<Suspense>` boundary with a fallback; otherwise the build can fail.

```tsx
// components/mobile-menu/MobileMenu.tsx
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

```tsx
// app/layout.tsx
import { Suspense, type ReactNode } from 'react'
import { MobileMenu } from '../components/mobile-menu/MobileMenu'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Suspense fallback={<nav aria-label="Mobile">Menu</nav>}>
          <MobileMenu />
        </Suspense>
        {children}
      </body>
    </html>
  )
}
```

## Link, form, and router traps

- A `<Link>` to a Route Handler does not guarantee a simple navigation: prefetch and clicks may request the handler.
  Keep GET handlers side-effect-free and cache-safe; use a plain `<a>` (or `download` attribute) for downloads and
  side-effecting URLs.
- `Link` supports `onNavigate` to block/confirm client navigation (for example unsaved form changes); it cannot block
  full-page navigations. Keep the handler synchronous/quick and preserve native browser confirmation behavior.
- `router.prefetch(href, { kind })` accepts a prefetch kind (`'auto'`, `'full'`, `'viewport'`, `'disabled'` per
  installed types) and should be reserved for likely next navigations; check the installed Next version's types before
  using.
- `<Form>` from `next/form` handles GET navigation/search forms: `onSubmit` with `preventDefault()` overrides the
  built-in client navigation, `formAction` is not supported for overriding actions, and
  `method`/`encType`/`target`/`key` have caveats—use a normal `<form>` + Server Action for mutations and verify the
  installed docs for supported props.
- `router.push`/`replace`/`refresh` and hooks are Client Component APIs; keep them out of Server Components and test
  navigation/redirect behavior with real requests where status codes matter.

## Anti-patterns

- Rendering `useLinkStatus` outside the `<Link>` it should describe.
- Swapping link text or announcing "Loading..." on every navigation instead of a fixed-size hint.
- Calling `usePathname`/`useSearchParams` in a shared layout without a `<Suspense>` boundary under Cache Components.

## Validation

- Assert pending indicators remain inside `<Link>`, do not change layout size, and stay out of the accessibility tree
  when decorative.
- Build with Cache Components and confirm URL-hook consumers in layouts are wrapped in `<Suspense>`.

## Sources

- [`useLinkStatus`](https://nextjs.org/docs/app/api-reference/functions/use-link-status) and
  [`<Link>`](https://nextjs.org/docs/app/api-reference/components/link) (accessed 2026-12-30).
- [`usePathname`](https://nextjs.org/docs/app/api-reference/functions/use-pathname),
  [`useSearchParams`](https://nextjs.org/docs/app/api-reference/functions/use-search-params), and
  [`useParams`](https://nextjs.org/docs/app/api-reference/functions/use-params) (accessed 2026-12-30).
- [Migrating to Cache Components](https://nextjs.org/docs/app/guides/migrating-to-cache-components),
  [`<Link>`](https://nextjs.org/docs/app/api-reference/components/link),
  [`next/form`](https://nextjs.org/docs/app/api-reference/components/form), and
  [`useRouter`](https://nextjs.org/docs/app/api-reference/functions/use-router) (accessed 2026-12-30).
