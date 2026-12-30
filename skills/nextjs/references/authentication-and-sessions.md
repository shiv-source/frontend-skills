# Authentication and Sessions

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Implementing sessions, login/logout/refresh, a Data Access Layer (DAL), DTOs, or authorization checks.
- Using Cache Components with authenticated routes or draft mode.

## Core rules

- Treat every Server Action, Route Handler, Proxy route, and page prop as a public entry point. Rendering a control only
  for authorized users is not authorization; check near the data on every request.
- A **server-only Data Access Layer (DAL)** verifies the session and centralizes data access. Return **DTOs** with only
  safe fields; never pass raw database records or secrets to Client Components.
- `React.cache` deduplicates DAL calls within one render pass; it is not a cross-request cache. Use Cache Components for
  persistent server caching and never cache user-specific data in a shared cache.
- Check ownership/authorization (IDOR), not just authentication: derive identity from the session, look up by owner, and
  treat client-supplied IDs as untrusted references.
- Use an auth library rather than hand-writing session cryptography.

## DAL, DTOs, and env boundaries

Mark server modules with `import 'server-only'` so accidental client imports fail the build. Only `NEXT_PUBLIC_`
variables are inlined into the client bundle; keep all secrets out of client props, URLs, logs, and serialized state.
Validate env variables at startup.

`requireUser` returns `UserDTO | null`, or redirects/returns not-found for RSC control flow; do not throw for expected
unauthenticated cases. Server Actions return a typed failure state instead. Keep shared action result types in a neutral
module imported by both actions and client forms.

```ts
// app/lib/dal.ts
import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

export interface UserDTO {
  id: string
  email: string
}

export const getCurrentUser = cache(async (): Promise<UserDTO | null> => {
  const session = await verifySessionCookie(await cookies())
  if (!session) return null
  const user = await findUserById(session.userId)
  return user ? toUserDTO(user) : null
})

export async function requireUser(): Promise<UserDTO> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user
}

async function verifySessionCookie(store: Awaited<ReturnType<typeof cookies>>): Promise<{ userId: string } | null> {
  void store
  return null
}
async function findUserById(id: string): Promise<{ id: string; email: string; passwordHash: string } | null> {
  void id
  return null
}
function toUserDTO(user: { id: string; email: string; passwordHash: string }): UserDTO {
  return { id: user.id, email: user.email }
}
```

```ts
// app/posts/actionState.ts
export interface ActionResult {
  ok: boolean
  message: string
}

export const initialActionResult: ActionResult = { ok: false, message: '' }
```

```ts
// app/posts/actions.ts
'use server'

import { revalidatePath, updateTag } from 'next/cache'
import { getCurrentUser } from '../lib/dal'
import type { ActionResult } from './actionState'

export async function deletePost(postId: string): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, message: 'You must be signed in.' }
  const id = postId.trim()
  if (id.length === 0) return { ok: false, message: 'Invalid post.' }
  const post = await findPostForOwner(id, user.id)
  if (!post) return { ok: false, message: 'Post not found.' }
  await deletePostById(post.id)
  updateTag('posts')
  revalidatePath('/posts')
  return { ok: true, message: 'Deleted.' }
}

async function findPostForOwner(postId: string, ownerId: string): Promise<{ id: string } | null> {
  void postId
  void ownerId
  return null
}
async function deletePostById(id: string): Promise<void> {
  void id
}
```

## Sessions and cookies

- Server-set session cookies use `HttpOnly`, `Secure` in production, `SameSite`, explicit `expires`/`maxAge`, and a
  scoped `Path`. Store minimal identifiers, not PII, in cookies; sign/encrypt them with a maintained library.
- Implement login, logout, and session refresh/revocation server-side; verify the session again on privileged actions.
  Login and password-reset flows must use safe error messages that do not reveal whether an account exists.
- Cookie writes (`cookies().set`/`delete`) happen in Server Actions or Route Handlers, never during render. Rotate the
  session token and expiry on refresh; delete the cookie server-side on logout.

```ts
// app/lib/session.ts
import 'server-only'
import { cookies } from 'next/headers'

const SESSION_COOKIE = 'session'
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
}

export async function createSession(token: string, expiresAt: Date): Promise<void> {
  await writeSession(token, expiresAt)
}

export async function refreshSession(token: string, expiresAt: Date): Promise<void> {
  await writeSession(token, expiresAt)
}

export async function destroySession(): Promise<void> {
  const store = await cookies()
  store.delete(SESSION_COOKIE)
}

async function writeSession(token: string, expiresAt: Date): Promise<void> {
  const store = await cookies()
  store.set(SESSION_COOKIE, token, { ...COOKIE_OPTIONS, expires: expiresAt })
}
```

- CSRF/origin: Next.js compares the `Origin` host with `x-forwarded-host` or `host` for Server Actions and rejects
  mismatches unless the host is configured. Use `experimental.serverActions.allowedOrigins` only for trusted proxy/CDN
  hosts (see the security hardening reference); never disable the check. Cookie-authenticated Route Handlers need their
  own Origin/CSRF validation.

## Cache Components and auth

- Reading a session (cookies/headers/DAL) makes the subtree request-bound; isolate authenticated UI under `<Suspense>`
  so the static shell can prerender.
- Never cache per-user data in a shared cache. Use `'use cache: private'` where per-request sharing across cache scopes
  is genuinely needed.
- `draftMode()` is async and bypasses caching for authenticated preview flows; require authenticated server access and
  never expose it as a public toggle.
- Do not rely on layouts for authorization — layouts do not re-render on every navigation and do not prevent nested
  segments or parallel slots from rendering. Authorize in the DAL and at data mutation points.

## Anti-patterns

- Throwing generic errors for expected unauthenticated requests instead of redirecting or returning typed state.
- Returning full database rows or session objects from actions/DAL functions.
- Storing PII in cookies or reading `process.env` secrets in Client Components.
- Module-scope session/user state or shared caches containing user data.
- Relying on layouts to protect nested routes or treating Proxy as authorization.

## Validation

- Test unauthenticated, unauthorized/IDOR, expired-session, and valid-session paths for every action, Route Handler, and
  protected page.
- Confirm `server-only` imports fail the build if imported from a Client Component.
- Inspect client payloads and network responses for secrets, PII, and raw records.
- Verify cookie flags (`HttpOnly`, `Secure`, `SameSite`, `Path`, expiry) and refresh/logout behavior in a production
  build.
- Confirm authenticated UI streams under Suspense and is never stored in a shared cache.

## Sources

- [Next.js authentication](https://nextjs.org/docs/app/guides/authentication) and
  [data security](https://nextjs.org/docs/app/guides/data-security) (accessed 2026-12-30).
- [`cookies`](https://nextjs.org/docs/app/api-reference/functions/cookies),
  [`draftMode`](https://nextjs.org/docs/app/api-reference/functions/draft-mode), and
  [environment variables](https://nextjs.org/docs/app/guides/environment-variables) (accessed 2026-12-30).
- [Next.js Server Actions](https://nextjs.org/docs/app/guides/server-actions) (accessed 2026-12-30).
