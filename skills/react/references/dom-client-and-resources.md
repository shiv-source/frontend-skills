# React DOM Client and Resources

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict).

## Read this when

- Creating client roots (`createRoot`/`hydrateRoot`), portals, or using `flushSync`.
- Hoisting document metadata, preloading resources, or integrating CSP and Trusted Types with React DOM.

## Client roots and error callbacks

- Use `createRoot(container)` for client-rendered roots and `hydrateRoot(container, element, options)` when the HTML was
  server-rendered. Hydration requires matching server HTML and initial client state; see the SSR reference for state
  transfer.
- Root options `onUncaughtError`, `onCaughtError`, and `onRecoverableError` report errors without swallowing React's
  recovery path. Use them for telemetry; fix the underlying mismatch instead of suppressing warnings.
- Do not read `window`, `document`, `localStorage`, or timezone/locale values during render. Read them in Effects, event
  handlers, or explicit client-only paths.

```tsx
// main.tsx
import { hydrateRoot } from 'react-dom/client'

function App() {
  return <main>Hello</main>
}

const container = document.getElementById('root')
if (!container) throw new Error('Missing #root container')

hydrateRoot(container, <App />, {
  onUncaughtError(error) {
    console.error('Uncaught root error', error)
  },
  onCaughtError(error) {
    console.error('Caught boundary error', error)
  },
  onRecoverableError(error) {
    console.error('Hydration recovery', error)
  },
})
```

## Portals and `flushSync`

- `createPortal(children, domNode)` renders outside the parent DOM hierarchy while preserving React context and event
  bubbling. Use it for modals, tooltips, and toasts; ensure the target node exists and clean it up on unmount.
- Pass the portal target as a prop or obtain it through a callback ref or client-only boundary. Do not set state from a
  `useEffect` just to look up the target node; the skill's `react-hooks/set-state-in-effect` rule flags synchronous
  state updates in Effects and the extra render is unnecessary.
- `flushSync` forces a synchronous DOM update inside its callback. It is an escape hatch for third-party widgets or
  measurement, not a default. It disables batching inside the callback and can hurt performance. Never call it during
  render, in class lifecycle methods, or inside `useEffect`/`useLayoutEffect` — React warns and no-ops there because it
  cannot flush during a render. It is safe in event handlers and browser API callbacks (for example `beforeprint`); a
  microtask (`queueMicrotask`) is a discouraged escape hatch with an extra performance warning.

```tsx
// components/toast-portal/ToastPortal.tsx
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

export function ToastPortal({ target, children }: { target: HTMLElement | null; children: ReactNode }) {
  if (!target) return null
  return createPortal(<div role="status">{children}</div>, target)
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

Place calls in component render, Effects, or event handlers, not in module scope: in browser-only code module scope can
run, but during SSR and Server Components calls outside rendering are ignored and emit nothing. React deduplicates
identical calls and emits them in SSR output. Do not duplicate framework asset pipelines such as Next.js
`next/font`/`next/script`; those belong to the `nextjs` skill.

```tsx
// components/critical-fonts/CriticalFonts.tsx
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

## Security, CSP, and Trusted Types

- Never pass unsanitized user input to `dangerouslySetInnerHTML`. Prefer text rendering or a maintained sanitizer. React
  19.3 passes `TrustedHTML`/`TrustedScript`/`TrustedScriptURL` values through unchanged so browser Trusted Types
  policies can validate sinks; use Trusted Types under `require-trusted-types-for 'script'` when the app enables it.
- Provide `nonce` values for scripts and styles under strict CSP, including hoisted resources and preload APIs that
  accept `nonce`.
- Do not put secrets or unfiltered personal data in client props, serialized SSR state, URLs, or error logs.

## Anti-patterns

- Calling `createRoot` twice on the same container or hydrating mismatched server HTML.
- Using `flushSync` in render, Effects, or class lifecycles, or as a default fix for ordering bugs.
- Setting state in an Effect to locate a portal target.
- Calling preload APIs outside component rendering in SSR/Server Components (ignored) or for every resource on the page.
- Mutating `document.head` during render instead of rendering metadata elements.
- Passing unsanitized HTML to `dangerouslySetInnerHTML`.

## Validation

- Test root error callbacks and hydration under `StrictMode`; assert no mismatch warnings appear.
- Verify portals handle a missing target and clean up without leaking listeners.
- Check metadata elements and preload links appear once in the rendered head.
- Typecheck with `@types/react-dom` 19.x and no `any`; confirm CSP/Trusted Types behavior in a production build with the
  app's headers.

## Sources

- [React DOM client APIs](https://react.dev/reference/react-dom/client),
  [createRoot](https://react.dev/reference/react-dom/client/createRoot), and
  [hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot) (accessed 2026-12-30).
- [createPortal](https://react.dev/reference/react-dom/createPortal) and
  [flushSync](https://react.dev/reference/react-dom/flushSync) (accessed 2026-12-30).
- [Resource preloading APIs](https://react.dev/reference/react-dom/preload) (accessed 2026-12-30).
- [React 19.2 release notes](https://react.dev/blog/2025/10/01/react-19-2) and
  [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-30).
