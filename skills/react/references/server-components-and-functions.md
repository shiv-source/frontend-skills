# Server Components and Server Functions

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Writing React Server Components, `'use client'` boundaries, or `'use server'` Server Functions.
- Reasoning about serialization, Context, `cache`/`cacheSignal`, or experimental taint APIs.

## Directives and environments

- Server Components run ahead of bundling, can be `async`, and stay out of the client bundle; there is no
  `'use server component'` directive.
- `'use client'` marks a module boundary: the module and its direct imports join the client bundle; add it only at the
  smallest interactive boundary.
- `'use server'` marks a Server Function (async, callable from Client Components), either top-level in a module or
  inline in a Server Component.
- Server Components cannot use client hooks/browser APIs or create Context; Client Components cannot be `async` or
  access server-only resources. The framework owns RSC transport/routing/caching; Next.js App Router rules belong to
  `nextjs`.

```ts fragmentx
// Server Component (default in an RSC environment)
export default async function InvoicePage({ invoiceId }: { invoiceId: string }) {
  const invoice = await loadInvoice(invoiceId)
  if (!invoice) return <p>Invoice not found.</p>
  return (
    <section>
      <h1>Invoice {invoice.id}</h1>
      <InvoiceActions invoiceId={invoice.id} />
    </section>
  )
}

async function loadInvoice(id: string): Promise<{ id: string } | null> {
  return id ? { id } : null
}
```

```ts fragmentx
'use client'

import { useState } from 'react'

export function InvoiceActions({ invoiceId }: { invoiceId: string }) {
  const [status, setStatus] = useState<'idle' | 'saving'>('idle')
  return (
    <button type="button" disabled={status === 'saving'} onClick={() => setStatus('saving')}>
      Mark invoice {invoiceId} paid
    </button>
  )
}
```

## Serialization across the boundary

Props passed from Server Components to Client Components must be serializable: primitives, plain objects/arrays, `Date`,
`Map`, `Set`, `BigInt`, typed arrays, and React-supported Promises; functions, class instances, DOM nodes, and closures
are not serializable unless Server Functions. Return only the fields the client needs; anything passed becomes public in
the browser payload.

The same applies to Server Function arguments/returns. Forms pass `FormData`. Treat input as `unknown`, validate it in
the Server Function or data layer, and authorize before mutating; a Server Function is a public POST entry point. Return
safe DTO/error state, not internal details.

```ts
// app/profile/actions.ts
'use server'

export interface UpdateProfileResult {
  ok: boolean
  fieldErrors: Partial<Record<'name' | 'email', string>>
  message?: string
}

export async function updateProfile(formData: FormData): Promise<UpdateProfileResult> {
  const viewer = await getCurrentUser()
  if (!viewer) return { ok: false, fieldErrors: {}, message: 'You must be signed in.' }

  const nameValue = formData.get('name')
  const emailValue = formData.get('email')
  const name = typeof nameValue === 'string' ? nameValue.trim() : ''
  const email = typeof emailValue === 'string' ? emailValue.trim() : ''
  const fieldErrors: UpdateProfileResult['fieldErrors'] = {}

  if (name.length === 0) fieldErrors.name = 'Name is required.'
  if (!email.includes('@')) fieldErrors.email = 'Email is invalid.'
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors }

  await persistProfile(viewer.id, { name, email })
  return { ok: true, fieldErrors: {} }
}

async function getCurrentUser(): Promise<{ id: string } | null> {
  return null
}

async function persistProfile(userId: string, profile: { name: string; email: string }): Promise<void> {
  void userId
  void profile
}
```

## Context constraints

Context is created in Client Components (`createContext` lives in client modules). In React 19.3, a Server Component can
render a client Context directly as `<UserContext value={...}>`; it cannot call `useContext` or create Context, and
values must be serializable. Keep providers as deep as possible.

```ts fragmentx
'use client'

import { createContext, useContext } from 'react'

export interface Viewer {
  id: string
  role: 'admin' | 'member'
}

export const ViewerContext = createContext<Viewer | null>(null)

export function useViewer(): Viewer {
  const viewer = useContext(ViewerContext)
  if (!viewer) throw new Error('useViewer must be used inside ViewerContext')
  return viewer
}
```

```ts fragmentx
// Server Component can render the client Context provider directly in React 19.3.
import type { ReactNode } from 'react'
import { ViewerContext, type Viewer } from './ViewerContext'

export function Shell({ viewer, children }: { viewer: Viewer; children: ReactNode }) {
  return <ViewerContext value={viewer}>{children}</ViewerContext>
}
```

## `cache()` and `cacheSignal()`

- `cache(fn)` memoizes for one server render/request; it is not a persistent cache and does not work in Client
  Components. Define memoized functions at module scope so Server Components share them.
- Keys use shallow `Object.is` comparison; pass primitives or stable references. Errors are cached too.
- In RSC environments, `cacheSignal()` returns a `CacheSignal` while rendering and `null` outside rendering or in Client
  Components. With both `@types/react` and `@types/react-dom` installed, `CacheSignal extends AbortSignal`, so pass it
  directly to `fetch` and use `.aborted`; work started outside rendering is not aborted.
- `cache()` and `cacheSignal()` are render-scoped deduplication/cancellation tools, not a framework data cache.

```ts
// app/products/loadProduct.ts
import type {} from 'react-dom' // loads @types/react-dom CacheSignal augmentation
import { cacheSignal } from 'react'

export async function loadProduct(url: string): Promise<unknown> {
  const signal = cacheSignal()
  // cacheSignal() is null outside RSC rendering; pass it when present.
  const response = signal ? await fetch(url, { signal }) : await fetch(url)
  if (!response.ok) throw new Error(`Request failed (${response.status})`)
  const data: unknown = await response.json()
  return data
}
```

```ts fragment
import { cache } from 'react'

export interface Member {
  id: string
  name: string
}

export const getMember = cache(async (id: string): Promise<Member | null> => {
  return loadMemberFromDatabase(id)
})

async function loadMemberFromDatabase(id: string): Promise<Member | null> {
  return id ? { id, name: 'Ada' } : null
}
```

## Experimental taint APIs

`experimental_taintObjectReference` and `experimental_taintUniqueValue` are experimental defense-in-depth APIs
preventing specific values from reaching Client Components. They do not replace DTO filtering, `server-only`, or
authorization and are not required for normal apps.

## Bundler and version caveats

React warns that RSC bundler/framework transport APIs are not semver-stable across 19.x minors; do not build a custom
RSC framework from internals without pinning exact versions. Use the framework integration and its documented
`'use client'`/`'use server'` rules.

## Anti-patterns

- Putting `'use client'` at the top of every file; it enlarges the client bundle and blocks server-only code.
- Assuming `'use client'` makes code server-only, or assuming `'use server'` authorizes the caller.
- Passing secrets, tokens, session objects, full DB rows, or class instances across the server-to-client boundary.
- Creating memoized `cache()` functions inside a component, or treating `cache()` as a cross-request cache.
- Reading `params`, cookies, headers, or sessions without an owning authorization check.
- Importing experimental taint APIs as a substitute for DTO filtering and access checks.

## Validation

- Typecheck server/client modules and serializable prop types with `tsc --noEmit`.
- Test Server Function validation/authorization with malformed and unauthorized payloads.
- Inspect client bundle/network payload for server-only fields, secrets, or full records.
- Verify `cache()` dedupes within one request and does not persist across requests.
- Confirm framework-owned behavior (routing, caching, Server Action security) against the `nextjs` skill when used
  together.

## Sources

- [React Server Components](https://react.dev/reference/rsc/server-components) and
  [Server Functions](https://react.dev/reference/rsc/server-functions) (accessed 2026-12-30).
- [cache](https://react.dev/reference/react/cache) and [cacheSignal](https://react.dev/reference/react/cacheSignal)
  (accessed 2026-12-30).
- [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3) and
  [React 19.2 release notes](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-30).
