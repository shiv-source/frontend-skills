# Standalone SSR and Hydration

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Implementing standalone React DOM SSR/streaming, static prerendering, or hydration state transfer.
- Choosing Node Streams vs Web Streams APIs, handling abort/disconnect, or using `browser()` for browser-only paths.

## Server and static rendering APIs

- Prefer **Node Streams** in Node.js: `renderToPipeableStream` for streaming HTML and `prerenderToNodeStream` for static
  prerendering.
- Web Streams are available in Node.js too, but prefer Node Streams there: `renderToReadableStream` predates React 19.2;
  `prerender` and `prerenderToNodeStream` shipped in React 19.0; `resume` and `resumeAndPrerender` (and their Node
  variants) were added in React 19.2.
- `react-dom/server` exposes `renderToPipeableStream`, `renderToReadableStream`, `resume`, `resumeToPipeableStream`, and
  the limited `renderToString`/`renderToStaticMarkup`. `react-dom/static` exposes `prerender`, `prerenderToNodeStream`,
  `resumeAndPrerender`, and `resumeAndPrerenderToNodeStream`.
- `renderToString` and `renderToStaticMarkup` do not support Suspense streaming and are limited; do not use them as the
  default for applications.
- React 19.2 batches Suspense reveals during SSR for a short period to protect LCP and match client rendering. React
  19.3 fixes multiple hydration/dehydrated Suspense issues.
- `renderToPipeableStream` has no `signal` option: use the returned `{ pipe, abort }`. `signal` is supported only on
  `renderToReadableStream`, `resume`, and `prerender*` APIs.
- Pass `bootstrapScripts` (or `bootstrapModules`) so the server HTML loads the client entry that calls `hydrateRoot`; a
  streamed shell without it is never hydrated. Handle `onShellReady`/`onShellError`/`onError`, and abort on client
  disconnect with `response.on('close', () => { if (!response.writableEnded) abort() })` — the request's `close` event
  fires when the request body finishes, not when the response disconnects.

```tsx
// app/App.tsx
export function App() {
  return <div>hello</div>
}
```

```tsx
// server.tsx
import { createServer } from 'node:http'
import { renderToPipeableStream } from 'react-dom/server'
import { App } from './app/App'

createServer((_request, response) => {
  let didError = false
  const { pipe, abort } = renderToPipeableStream(<App />, {
    bootstrapScripts: ['/main.js'],
    identifierPrefix: 'app-',
    onShellReady() {
      if (response.destroyed || response.writableEnded) return
      response.statusCode = didError ? 500 : 200
      response.setHeader('Content-Type', 'text/html; charset=utf-8')
      pipe(response)
    },
    onShellError(error) {
      didError = true
      if (response.destroyed || response.writableEnded) return
      response.statusCode = 500
      response.end(`<!doctype html><p>Server error: ${error instanceof Error ? 'render failed' : 'unknown'}</p>`)
    },
    onError(error) {
      didError = true
      console.error(error)
    },
  })
  const timer = setTimeout(abort, 10_000)
  response.on('close', () => {
    clearTimeout(timer)
    if (!response.writableEnded) abort()
  })
}).listen(3000)
```

```tsx
// main.tsx
import { hydrateRoot } from 'react-dom/client'
import { App } from './app/App'

const container = document.getElementById('root')
if (!container) throw new Error('Missing #root container')

hydrateRoot(container, <App />, {
  identifierPrefix: 'app-',
  onRecoverableError(error) {
    console.error('Hydration recovery', error)
  },
})
```

## Hydration state and serialization

- `hydrateRoot` requires the server HTML and initial client state to match. Per-request state must never live in module
  scope; derive it per request and pass it as props or context. Keep `identifierPrefix` identical on the server renderer
  and `hydrateRoot` so `useId` IDs align.
- Serialize only the minimal safe state, escape `<` as `\u003c` in JSON embedded in a `<script>` context (for example
  `JSON.stringify(state).replace(/</g, '\\u003c')`), and never include secrets, tokens, or raw user records. Prefer
  framework-provided serialization where a framework exists.
- Report hydration mismatches through root error callbacks such as `onRecoverableError`; do not silence them with
  `suppressHydrationWarning` unless the difference is known and intentional.

## `browser()` and browser-only render paths

`browser(reason?)` from `react-dom` returns an opaque `Usable` that opts a component out of server rendering when read
with `use()`: it suspends on the server and proceeds on the client without suspending after hydration. Call
`use(browser())` from a Client Component (`'use client'` in RSC apps) inside a `<Suspense>` boundary with a server
fallback; without a boundary the server render fails. The optional `reason` (string or function) becomes `error.cause`
in the server renderer's `onBrowserBailout(error, errorInfo)` callback. Use this instead of `typeof window` branching
that causes hydration mismatches; calling `browser()` without `use()` has no effect.

```tsx
// components/local-time/LocalTime.tsx
'use client'

import { use } from 'react'
import { browser } from 'react-dom'

export function LocalTime() {
  use(browser('Local time depends on the browser timezone.'))
  const time = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(new Date())
  return <time>{time}</time>
}
```

```tsx
// app/page.tsx
import { Suspense } from 'react'
import { LocalTime } from '../components/local-time/LocalTime'

export default function HomePage() {
  return (
    <Suspense fallback={<time>--:--</time>}>
      <LocalTime />
    </Suspense>
  )
}
```

## Anti-patterns

- Using `renderToString` as the default SSR API for an app with Suspense or streaming needs.
- Omitting `bootstrapScripts`/`bootstrapModules` while expecting client hydration.
- Aborting a pipeable stream on `request` `close` instead of checking `!response.writableEnded` in `response` `close`.
- Calling `use(browser())` outside a `<Suspense>` boundary or from a Server Component without `'use client'`.
- Storing per-request state at module scope during SSR.
- Patching hydration mismatches after mount with `suppressHydrationWarning` instead of fixing the divergent value.

## Validation

- Test SSR output and hydration under `StrictMode`; assert no mismatch warnings appear and the client entry hydrates.
- Verify `onShellReady`/`onError`/`onShellError` behavior and that aborting a streaming render on disconnect cancels
  remaining work.
- Render a `browser()` component through SSR and confirm the Suspense fallback appears and `onBrowserBailout` receives
  the reason; confirm the client replaces the fallback without a recoverable error.
- Typecheck with `@types/node` for server examples and `@types/react-dom` 19.x; keep examples free of `any`.
- Confirm serialized state escapes `<` and contains no secrets.

## Sources

- [React DOM server APIs](https://react.dev/reference/react-dom/server),
  [renderToPipeableStream](https://react.dev/reference/react-dom/server/renderToPipeableStream), and
  [renderToReadableStream](https://react.dev/reference/react-dom/server/renderToReadableStream) (accessed 2026-12-30).
- [React DOM static APIs](https://react.dev/reference/react-dom/static) (accessed 2026-12-30).
- [browser](https://react.dev/reference/react-dom/browser) (accessed 2026-12-30).
- [React 19.2 release notes](https://react.dev/blog/2025/10/01/react-19-2) and
  [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-30).
- [React 19 release notes](https://react.dev/blog/2024/12/05/react-19) (accessed 2026-12-30).
