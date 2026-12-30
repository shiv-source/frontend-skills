# Routing and Server/Client Boundaries

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Creating layouts, pages, templates, route groups, dynamic/parallel/intercepting routes, or special files.
- Deciding where `'use client'` belongs, awaiting request APIs, or typing route props.

## File conventions

- `app/layout.tsx` is required at the root and must render `<html>` and `<body>`. Layouts are Server Components by
  default and preserve state across navigation; they cannot guard nested segments on their own.
- `page.tsx` makes a route segment publicly accessible. `template.tsx` remounts its children on navigation (resets
  state/Effects) unlike a layout.
- Route groups `(group)` organize files without a URL segment; private folders `_folder` opt out of routing. Keep route
  files thin: parse params and compose UI. Route-local components go in `app/<segment>/_components/<Name>.tsx`, shared
  UI in `components/<component-name>/<Component>.tsx`, features in `features/<feature>/`, hooks in `hooks/` or
  `features/<feature>/hooks/`; one PascalCase component per file. Do not add a parallel `pages/` tree.
- Naming: framework files lowercase (`page.tsx`, `layout.tsx`, `route.ts`, `actions.ts`), default exports descriptive
  PascalCase (`PostsPage`, `RootLayout`), hooks `useName.ts`, other modules camelCase `.ts`; label multi-file examples
  by path.
- Dynamic segments: `[slug]`, catch-all `[...slug]`, optional catch-all `[[...slug]]`.
- Parallel routes use `@slot` folders and render multiple pages in one layout. Every slot needs an explicit `default.js`
  (Next.js 16). Intercepting routes (`(.)`, `(..)`, `(...)`) render a route in another layout's slot; provide a modal
  `default.js` fallback plus a full-page fallback for direct loads.
- Special files: `loading.tsx` (segment fallback), `error.tsx` (segment error boundary, Client Component),
  `global-error.tsx` (root layout errors, renders its own `<html>`/`<body>`), `not-found.tsx`, `template.tsx`.
  `global-not-found.tsx` is experimental, not a default requirement.

```tsx
// app/(marketing)/layout.tsx
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return <div className="marketing">{children}</div>
}

// app/(marketing)/about/page.tsx
export default function AboutPage() {
  return <h1>About</h1>
}
```

## Parallel and intercepting routes

```text
app/
  layout.tsx
  @modal/default.tsx          # required explicit fallback
  @modal/(.)photo/[id]/page.tsx
  photo/[id]/page.tsx         # direct-load fallback
```

```tsx
// app/@modal/default.tsx
export default function ModalDefault() {
  return null
}
```

## Async request APIs

`params`, `searchParams`, `cookies()`, `headers()`, and `draftMode()` are async. Synchronous access was removed in
Next.js 16 — always `await` them. With Cache Components, request-time reads outside a cache scope must be isolated under
`<Suspense>`; awaiting at the top of a layout or page blocks the static shell. Push the dynamic read into a leaf
component wrapped in Suspense.

```tsx
// app/posts/page.tsx
import { Suspense } from 'react'
import { SessionBanner } from './_components/SessionBanner'

export default function PostsPage() {
  return (
    <Suspense fallback={<p>Loading session...</p>}>
      <SessionBanner />
    </Suspense>
  )
}

// app/posts/_components/SessionBanner.tsx
import { cookies } from 'next/headers'

export async function SessionBanner() {
  const store = await cookies()
  const theme = store.get('theme')?.value ?? 'light'
  return <p>Theme: {theme}</p>
}
```

## Typed route props and root params

Next.js 16 generates route-aware global type helpers — `PageProps<'/route'>`, `LayoutProps<'/route'>`, and
`RouteContext<'/route'>` — via `next dev`, `next build`, or `next typegen`. Use them instead of handwritten promise
types; do not edit `next-env.d.ts` by hand.

```tsx
// app/posts/[slug]/page.tsx
export default async function PostPage({ params }: PageProps<'/posts/[slug]'>) {
  const { slug } = await params
  return <h1>Post: {slug}</h1>
}
```

`generateStaticParams` must return at least one real param when Cache Components is enabled; returning `[]` throws. For
unlisted paths, await `params` inside Suspense so the shell can prerender. `next/root-params` exports one async getter
per root dynamic segment (for example `lang` for `app/[lang]/layout.tsx`) for Server Components, and those getters work
inside `'use cache'` scopes (16.3+). They cannot be used in Client Components, Server Actions, or Route Handlers. With
Cache Components, each root parameter needs at least one `generateStaticParams` value or the build fails.

```tsx
// app/[lang]/layout.tsx
import { lang } from 'next/root-params'

export async function generateStaticParams(): Promise<{ lang: string }[]> {
  return [{ lang: 'en' }]
}

export default async function RootLayout({ children }: LayoutProps<'/[lang]'>) {
  return (
    <html lang={await lang()}>
      <body>{children}</body>
    </html>
  )
}
```

## Server and Client boundaries

- Layouts and pages are Server Components by default. Add `'use client'` only at the smallest interactive boundary; once
  a module is client, its imports and directly rendered components join the client graph.
- Server Components can be passed into Client Components as `children` or props to interleave server-rendered UI. Props
  crossing the boundary must be serializable and contain only client-needed fields.
- Context providers must be Client Components. Render them as deep as possible so static Server Component subtrees stay
  optimizable.
- Use `server-only` and `client-only` packages to enforce module boundaries. Only `NEXT_PUBLIC_` env vars are inlined
  into the client bundle — treat every client prop as public.
- A third-party component that uses hooks or browser APIs needs a local `'use client'` wrapper when imported from a
  Server Component.

```tsx
// components/expandable/Expandable.tsx
'use client'

import { useState } from 'react'

export function Expandable({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <section>
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {title}
      </button>
      {open ? children : null}
    </section>
  )
}
```

## Client hooks and suspension

Client hooks such as `usePathname`, `useParams`, and `useSelectedLayoutSegment` may suspend when the route pathname is
not known; `useSearchParams` always needs a `<Suspense>` boundary under Cache Components. Do not call Route Handlers
from Server Components just to read the same app's data; call the data source directly.

## Anti-patterns

- Awaiting `params`/`cookies()`/`headers()` at the top of a layout or page, blocking the static shell.
- Putting `'use client'` at the root layout or every file, pulling server-only code into the client bundle.
- Reading secrets or env vars without `NEXT_PUBLIC_` inside a Client Component.
- Relying on a layout for authorization or expecting it to re-render on navigation.
- Omitting `default.js` for a parallel route slot.
- Synchronous `params`/`searchParams` (removed in Next 16) or `middleware.ts` as the current filename.
- Returning `[]` from `generateStaticParams` under Cache Components.

## Validation

- Run `next typegen` and `npx tsc --noEmit`; confirm `PageProps`/`LayoutProps`/`RouteContext` resolve.
- Build with `next build`; confirm Cache Components validation reports no blocking request-time reads outside Suspense.
- Test layout persistence, template remounting, parallel route defaults, and that `'use client'` boundaries contain no
  server-only imports.
- Inspect the client bundle/network payload for leaked server fields or env values.

## Sources

- [Next.js layouts and pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages),
  [server and client components](https://nextjs.org/docs/app/getting-started/server-and-client-components), and
  [project structure](https://nextjs.org/docs/app/getting-started/project-structure) (accessed 2026-12-30).
- [PageProps](https://nextjs.org/docs/app/api-reference/file-conventions/page) and
  [layouts](https://nextjs.org/docs/app/api-reference/file-conventions/layout) (accessed 2026-12-30).
- [Parallel routes](https://nextjs.org/docs/app/api-reference/file-conventions/parallel-routes) and
  [route groups](https://nextjs.org/docs/app/api-reference/file-conventions/route-groups) (accessed 2026-12-30).
- [TypeScript configuration](https://nextjs.org/docs/app/api-reference/config/typescript) (accessed 2026-12-30).
- [`next/root-params`](https://nextjs.org/docs/app/api-reference/functions/next-root-params) (accessed 2026-12-30).
