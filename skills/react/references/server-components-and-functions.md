# Server Components and Server Functions

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Writing React Server Components, `'use client'` boundaries, or `'use server'` Server Functions.
- Reasoning about serialization, Context, `cache`/`cacheSignal`, or experimental taint APIs.

## Directives and environments

- Server Components run ahead of bundling in a separate environment, can be `async`, and are not included in the client
  bundle. There is no `'use server component'` directive: files are Server Components by default when the framework
  supports RSC.
- `'use client'` marks a **module boundary**: the module and everything it imports directly join the client bundle. It
  does not make code server-only; add it only at the smallest interactive boundary.
- `'use server'` marks a **Server Function** (an async function callable from Client Components). It can be a top-level
  directive in a module or an inline directive inside an async function in a Server Component.
- Server Components cannot use client-only hooks, browser APIs, or Context creation; Client Components cannot be `async`
  or access server-only resources. The framework/bundler implements the RSC transport, routing, and caching; React owns
  only the component and function semantics. Next.js App Router rules belong to the `nextjs` skill.

```tsx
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

```tsx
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

Props passed from Server Components to Client Components must be serializable: primitives, plain objects and arrays,
`Date`, `Map`, `Set`, `BigInt`, typed arrays, and Promises supported by React. Functions, class instances, DOM nodes,
and closures are not serializable unless they are Server Functions. Return only the fields the client needs; anything
passed to a Client Component becomes public in the browser payload.

The same rule applies to arguments and return values of Server Functions. Forms pass `FormData`. Treat untrusted input
as `unknown`, validate it in the Server Function or a server-side data layer, and authorize every call; a Server
Function is a public POST entry point.

```ts
'use server'

export interface UpdateProfileResult {
  ok: boolean
  fieldErrors: Partial<Record<'name' | 'email', string>>
}

export async function updateProfile(formData: FormData): Promise<UpdateProfileResult> {
  const nameValue = formData.get('name')
  const emailValue = formData.get('email')
  const name = typeof nameValue === 'string' ? nameValue.trim() : ''
  const email = typeof emailValue === 'string' ? emailValue.trim() : ''
  const fieldErrors: UpdateProfileResult['fieldErrors'] = {}

  if (name.length === 0) fieldErrors.name = 'Name is required.'
  if (!email.includes('@')) fieldErrors.email = 'Email is invalid.'
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors }

  await persistProfile({ name, email })
  return { ok: true, fieldErrors: {} }
}

async function persistProfile(profile: { name: string; email: string }): Promise<void> {
  void profile
}
```

## Context constraints

Context providers are created in Client Components (`createContext` lives in client modules). In React 19.3, a Server
Component can render a Context exported from a `'use client'` module directly as `<UserContext value={...}>` without a
wrapper provider. A Server Component cannot call `useContext` or create a new Context, and client Context values must
still be serializable across the boundary. Keep providers as deep as possible so static Server Component subtrees stay
optimizable.

```tsx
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

```tsx
// Server Component can render the client Context provider directly in React 19.3.
import type { ReactNode } from 'react'
import { ViewerContext, type Viewer } from './ViewerContext'

export function Shell({ viewer, children }: { viewer: Viewer; children: ReactNode }) {
  return <ViewerContext value={viewer}>{children}</ViewerContext>
}
```

## `cache()` and `cacheSignal()`

- `cache(fn)` memoizes a function for the lifetime of one server render/request. It is not a persistent cross-request
  cache and does not work in Client Components. Define the memoized function at module scope so multiple Server
  Components share it; calling `cache()` inside a component creates a new cache.
- Cache keys use shallow `Object.is` comparison. Pass primitives or stable references; errors are cached as well as
  results.
- In RSC environments, `cacheSignal()` returns an `AbortSignal` while rendering (and `null` outside rendering). Pass it
  to `fetch` and use `cacheSignal()?.aborted` to ignore cancellation errors. Current `@types/react` declares the return
  as an opaque `CacheSignal | null`; verify against the installed types before calling `AbortSignal` members.
- `cache()` and `cacheSignal()` are render-scoped deduplication and cancellation tools, not a replacement for a
  framework or server data cache.

```ts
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

`experimental_taintObjectReference` and `experimental_taintUniqueValue` are experimental, defense-in-depth APIs that
prevent specific objects or values from passing to a Client Component. They do not replace filtering DTOs,
authorization, or `server-only` boundaries, and they are not required for normal applications. Do not build production
guidance on experimental imports without a version-locked reason.

## Bundler and version caveats

React warns that the underlying RSC bundler/framework APIs are not guaranteed to be semver-stable across React 19.x
minor releases. Do not build a custom RSC framework from React internal transport APIs without pinning exact React
versions. Use the framework's RSC integration and its documented `'use client'` / `'use server'` rules.

## Anti-patterns

- Putting `'use client'` at the top of every file; it enlarges the client bundle and blocks server-only code.
- Assuming `'use client'` makes code server-only, or assuming `'use server'` authorizes the caller.
- Passing secrets, tokens, session objects, full database rows, or non-serializable class instances across the
  server-to-client boundary.
- Creating memoized `cache()` functions inside a component, or treating `cache()` as a cross-request cache.
- Reading `params`, cookies, headers, or sessions without assigning authorization to the owning server layer.
- Importing experimental taint APIs as a substitute for DTO filtering and access checks.

## Validation

- Typecheck server and client modules with `tsc --noEmit`; assert serializable prop types explicitly.
- Test Server Function input validation and authorization with malformed and unauthorized payloads.
- Inspect the client bundle or network payload to confirm no server-only fields, secrets, or full records are
  serialized.
- Verify `cache()` deduplication within one request and confirm data does not persist to the next request.
- Confirm framework-owned behavior (routing, caching, Server Action security) against the `nextjs` skill when used
  together.

## Sources

- [React Server Components](https://react.dev/reference/rsc/server-components) and
  [Server Functions](https://react.dev/reference/rsc/server-functions) (accessed 2026-12-30).
- [cache](https://react.dev/reference/react/cache) and [cacheSignal](https://react.dev/reference/react/cacheSignal)
  (accessed 2026-12-30).
- [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3) and
  [React 19.2 release notes](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-30).
- [React server docs](https://react.dev/reference/rsc/server-functions) (accessed 2026-12-30).
