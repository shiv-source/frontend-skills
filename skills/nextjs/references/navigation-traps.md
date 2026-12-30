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
- [Migrating to Cache Components](https://nextjs.org/docs/app/guides/migrating-to-cache-components) (accessed
  2026-12-30).
