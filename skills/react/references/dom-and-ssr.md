# React DOM, Resources, and Standalone SSR

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Creating client roots (`createRoot`/`hydrateRoot`), portals, or `flushSync`.
- Choosing React DOM server/static rendering APIs, resource preloading, metadata hoisting, or standalone SSR/hydration.

## Client roots and hydration

- Use `createRoot(container)` for client-rendered roots and `hydrateRoot(container, element, options)` when the HTML was
  server-rendered.
- `hydrateRoot` requires the server HTML and initial client state to match. Per-request state must never live in module
  scope; derive it per request and pass it as props or context.
- Root options `onUncaughtError`, `onCaughtError`, and `onRecoverableError` report errors without swallowing React's
  recovery path. Use them for telemetry; fix the underlying mismatch instead of suppressing warnings.
- Do not read `window`, `document`, `localStorage`, or timezone/locale values during render. Read them in Effects, event
  handlers, or explicit client-only paths.

```tsx
import { hydrateRoot } from 'react-dom/client'
import { App } from './App'

const container = document.getElementById('root')
if (!container) throw new Error('Missing #root container')

hydrateRoot(container, <App />, {
  onRecoverableError(error) {
    console.error('Hydration recovery', error)
  },
})
```

## Portals and `flushSync`

- `createPortal(children, domNode)` renders outside the parent DOM hierarchy while preserving React context and event
  bubbling. Use it for modals, tooltips, and toasts; ensure the target node exists and clean it up on unmount.
- `flushSync` forces a synchronous DOM update inside its callback. It is an escape hatch for third-party widgets or
  measurement, not a default. It disables batching inside the callback and can hurt performance; never call it from
  render or lifecycle functions, and do not call it inside an Effect that may run during a render phase.

```tsx
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export function ToastPortal({ message }: { message: string }) {
  const [target, setTarget] = useState<HTMLElement | null>(null)
  useEffect(() => {
    setTarget(document.getElementById('toast-root'))
  }, [])
  if (!target) return null
  return createPortal(<div role="status">{message}</div>, target)
}
```

## Server and static rendering

- Prefer **Node Streams** in Node.js: `renderToPipeableStream` for streaming HTML and `prerenderToNodeStream` for static
  prerendering.
- Web Streams are available in Node.js too (`renderToReadableStream`, `prerender`, `resume`, `resumeAndPrerender`) since
  React 19.2, but prefer Node Streams in Node.
- `react-dom/server` exposes `renderToPipeableStream`, `renderToReadableStream`, `resume`, `resumeToPipeableStream`, and
  the limited `renderToString`/`renderToStaticMarkup`. `react-dom/static` exposes `prerender`, `prerenderToNodeStream`,
  `resumeAndPrerender`, and `resumeAndPrerenderToNodeStream`.
- `renderToString` and `renderToStaticMarkup` do not support Suspense streaming and are limited; do not use them as the
  default for applications.
- React 19.2 batches Suspense reveals during SSR for a short period to protect LCP and match client rendering. React
  19.3 fixes multiple hydration/dehydrated Suspense issues.
- Pass `onShellReady`/`onShellError`/`onError` callbacks and a `signal` to stream; abort on client disconnect.

```tsx
import { createServer } from 'node:http'
import { renderToPipeableStream } from 'react-dom/server'
import { App } from './App'

createServer((request, response) => {
  let didError = false
  const { pipe, abort } = renderToPipeableStream(<App />, {
    onShellReady() {
      response.statusCode = didError ? 500 : 200
      response.setHeader('Content-Type', 'text/html; charset=utf-8')
      pipe(response)
    },
    onShellError(error) {
      didError = true
      response.statusCode = 500
      response.end(`<!doctype html><p>Server error: ${error instanceof Error ? 'render failed' : 'unknown'}</p>`)
    },
    onError() {
      didError = true
    },
  })
  request.on('close', () => abort())
}).listen(3000)
```

Serializing hydration state in standalone SSR: serialize only the minimal safe state, escape `<` as `\u003c` in JSON
embedded in a `<script>` context, and never include secrets, tokens, or raw user records. Prefer framework-provided
serialization where a framework exists.

## `browser()` and browser-only render paths

`browser()` from `react-dom` returns a `Usable` that opts a component out of server rendering when read with `use()`: it
suspends on the server and proceeds on the client without suspending after hydration. Use it instead of `typeof window`
branching that causes hydration mismatches.

```tsx
import { use } from 'react'
import { browser } from 'react-dom'

export function LocalTime() {
  use(browser())
  const time = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(new Date())
  return <time>{time}</time>
}
```

## Metadata hoisting and resource APIs

React 19 hoists supported document metadata and resource elements rendered by components (`<title>`, `<meta>`, `<link>`,
`<script>`, and `<style>` where supported) into the document head, deduplicating where documented. Do not mutate
`document.head` in render; render metadata elements or use framework metadata APIs.

Resource preloading functions from `react-dom` let components declare critical resources and integrate with SSR and
strict CSP:

| API                                               | Use                                                                           |
| ------------------------------------------------- | ----------------------------------------------------------------------------- |
| `preconnect(href, options)`                       | Warm a connection to an origin                                                |
| `prefetchDNS(href)`                               | Resolve a DNS name early                                                      |
| `preload(href, { as, ... })`                      | Load a resource (image, font, style, script, fetch) with priority/crossOrigin |
| `preinit(href, { as: 'script' \| 'style', ... })` | Load and execute/insert a script or stylesheet immediately                    |
| `preloadModule(href, { as, ... })`                | Preload an ES module                                                          |
| `preinitModule(href, { ... })`                    | Load and initialize an ES module                                              |

Place calls in the component that needs the resource, not in module scope; React deduplicates identical calls and emits
them in SSR output. Do not duplicate framework asset pipelines such as Next.js `next/font`/`next/script`; those belong
to the `nextjs` skill.

```tsx
import { preconnect, preload } from 'react-dom'

export function CriticalFonts() {
  preconnect('https://cdn.example.com', { crossOrigin: 'anonymous' })
  preload('/fonts/inter-variable.woff2', {
    as: 'font',
    type: 'font/woff2',
    crossOrigin: 'anonymous',
    fetchPriority: 'high',
  })
  return null
}
```

## Security and CSP integration

- Never pass unsanitized user input to `dangerouslySetInnerHTML`. Prefer text rendering or a maintained sanitizer. React
  19.3 passes `TrustedHTML`/`TrustedScript`/`TrustedScriptURL` values through unchanged so browser Trusted Types
  policies can validate sinks; use Trusted Types under `require-trusted-types-for 'script'` when the app enables it.
- Provide `nonce` values for scripts and styles under strict CSP, including hoisted resources and preload APIs that
  accept `nonce`.
- Do not put secrets or unfiltered personal data in client props, serialized SSR state, or error logs.

## Anti-patterns

- Calling `createRoot` twice on the same container or hydrating mismatched server HTML.
- Using `renderToString` as the default SSR API for an app with Suspense or streaming needs.
- Reading browser globals during render and patching the mismatch after mount with `suppressHydrationWarning`.
- Using `flushSync` to fix ordering bugs instead of restructuring state updates.
- Creating a per-request store or cache at module scope during SSR.
- Calling preload APIs at module scope or for every resource on the page.

## Validation

- Test SSR output and hydration under `StrictMode`; assert no mismatch warnings appear.
- Verify `onShellReady`/`onError` behavior and that aborting a request cancels streaming work.
- Check metadata elements and preload links appear once in the rendered head.
- Typecheck with `@types/node` for server examples and `@types/react-dom` 19.x; no `any`.
- Confirm CSP/Trusted Types behavior in a production build with the app's headers.

## Sources

- [React DOM client APIs](https://react.dev/reference/react-dom/client) and
  [React DOM server APIs](https://react.dev/reference/react-dom/server) (accessed 2026-12-30).
- [createPortal](https://react.dev/reference/react-dom/createPortal),
  [flushSync](https://react.dev/reference/react-dom/flushSync), and
  [browser](https://react.dev/reference/react-dom/browser) (accessed 2026-12-30).
- [Resource preloading APIs](https://react.dev/reference/react-dom/preload) (accessed 2026-12-30).
- [React 19.2 release notes](https://react.dev/blog/2025/10/01/react-19-2) and
  [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-30).
