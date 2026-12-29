# Security and Authentication

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Implementing sessions, login/logout, a Data Access Layer (DAL), DTOs, or authorization checks.
- Hardening Server Actions, Proxy, CSP, env vars, client props, or Cache Components auth.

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

```ts
// app/lib/dal.ts
import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'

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
  if (!user) throw new Error('Unauthorized')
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
// app/posts/actions.ts
'use server'

import { requireUser } from '../lib/dal'

export interface ActionResult {
  ok: boolean
  message: string
}

export async function deletePost(postId: string): Promise<ActionResult> {
  const user = await requireUser()
  const post = await findPostForOwner(postId, user.id)
  if (!post) return { ok: false, message: 'Post not found.' }
  await deletePostById(post.id)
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

- Server-set session cookies must use `HttpOnly`, `Secure` (in production), `SameSite`, explicit expiry, and a scoped
  `Path`. Store minimal identifiers, not PII, in cookies; sign/encrypt with a maintained library.
- Implement session refresh and deletion server-side; verify the session again on privileged actions.
- CSRF/origin: Next.js compares `Origin` and `Host` for Server Actions and rejects mismatches. Configure
  `experimental.serverActions.allowedOrigins` only for legitimate proxy/CDN domains. Never disable the check.
- Login, logout, and password reset flows must use safe error messages that do not reveal whether an account exists.
  Rate-limit sensitive endpoints and expensive actions.

## Server Action hardening

- Server Actions are public POST endpoints; authenticate, authorize, validate, and constrain return values inside every
  action.
- Closed-over variables are encrypted into the action reference, but secrets must still not be placed in closures.
  Multi-instance self-hosting needs a shared `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`.
- Action body size defaults to 1MB; raise `experimental.serverActions.bodySizeLimit` only deliberately.
- Destructive actions (delete, role change, payment) warrant elevated session checks/re-authentication and loud failure
  when checks miss.
- `experimental` auth interrupts (`forbidden`/`unauthorized`) are 16.5 experimental features, not baseline guidance.

## Cache Components and auth

- Reading a session (cookies/headers/DAL) makes the subtree request-bound; isolate authenticated UI under `<Suspense>`
  so the static shell can prerender.
- Never cache per-user data in a shared cache. Use `'use cache: private'` where per-request sharing across cache scopes
  is genuinely needed.
- `draftMode()` is async and bypasses caching for authenticated preview flows; require authenticated server access and
  never expose it as a public toggle.
- Do not rely on layouts for authorization — layouts do not re-render on every navigation and do not prevent nested
  segments or parallel slots from rendering. Authorize in the DAL and at data mutation points.

## Proxy, CSP, and render side effects

- Proxy (`proxy.ts`) runs on the Node.js runtime before routes. Use it only for optimistic checks, redirects, rewrites,
  headers, or nonce-based CSP. It is not a full session/authorization layer; keep slow data access out and enforce real
  authorization near the data.
- Proxy does not transform `'use cache'` or `'use server'`, and `fetch` cache options do not cache responses there.
- CSP: build a nonce-based Content Security Policy with Proxy or compatible headers without breaking static
  optimization. Verify scripts/styles generated by Next.js receive the nonce and that the CSP is tested in production.
- React taint APIs (`experimental_taint*`) are experimental defense-in-depth, not a substitute for DTO filtering,
  `server-only`, and authorization.
- Never perform mutations or cookie writes during render. Use Server Actions or Route Handlers. Avoid passing server
  action references or sensitive server data through client props.

## Anti-patterns

- Trusting hidden form fields, client-supplied prices, roles, or owner IDs.
- Returning full database rows or session objects from actions/DAL functions.
- Reading `process.env` secrets in Client Components or exposing them through `NEXT_PUBLIC_`.
- Module-scope session/user state or shared caches containing user data.
- Treating Proxy as authorization, or doing slow fetches in Proxy.
- Disabling origin checks or using wildcard CORS on authenticated endpoints.
- Logging tokens, cookies, passwords, or PII.
- Relying on layouts to protect nested routes.

## Validation

- Test unauthenticated, unauthorized/IDOR, expired-session, and valid-session paths for every action, Route Handler, and
  protected page.
- Confirm `server-only` imports fail the build if imported from a Client Component.
- Inspect client payloads and network responses for secrets, PII, and raw records.
- Verify cookie flags (`HttpOnly`, `Secure`, `SameSite`, `Path`, expiry) in a production build.
- Test CSP in production; check nonce propagation and blocked-resource reporting.
- Confirm authenticated UI streams under Suspense and is never stored in a shared cache.

## Sources

- [Next.js authentication](https://nextjs.org/docs/app/guides/authentication) and
  [data security](https://nextjs.org/docs/app/guides/data-security) (accessed 2026-12-30).
- [Next.js Server Actions](https://nextjs.org/docs/app/guides/server-actions) and
  [Proxy](https://nextjs.org/docs/app/getting-started/proxy) (accessed 2026-12-30).
- [`cookies`](https://nextjs.org/docs/app/api-reference/functions/cookies),
  [`draftMode`](https://nextjs.org/docs/app/api-reference/functions/draft-mode), and
  [environment variables](https://nextjs.org/docs/app/guides/environment-variables) (accessed 2026-12-30).
- [Next.js Content Security Policy](https://nextjs.org/docs/app/guides/content-security-policy) (accessed 2026-12-30).
