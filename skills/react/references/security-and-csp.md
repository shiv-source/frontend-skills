# React Security, CSP, and Trusted Types

**Version:** React 19.3.1, React DOM 19.3.1, TypeScript 7.1.2 (strict); current browser CSP/Trusted Types APIs.

## Read this when

- Rendering untrusted HTML, configuring CSP nonces, using Trusted Types, or escaping SSR state.
- Reviewing secrets across RSC/Server Function boundaries, logging, or `server-only`/taint boundaries.

## XSS and sanitization

- Prefer rendering untrusted text as children (`{userText}`) or `dangerouslySetInnerHTML` only with a maintained
  sanitizer (for example DOMPurify) and a strict allowlist. Never build HTML strings from untrusted input.
- React escapes text children, but does not sanitize `dangerouslySetInnerHTML`, `href` URLs, or data passed to
  third-party scripts. Validate URL schemes and reject `javascript:`/`data:` unless explicitly safe.
- Trusted Types (`require-trusted-types-for 'script'`) restricts DOM XSS sinks: React 19.3 passes
  `TrustedHTML`/`TrustedScript`/`TrustedScriptURL` values through unchanged, so policies can validate sinks. Configure a
  policy and avoid `innerHTML`/`eval`/string `setTimeout` sinks in app code.

## CSP and nonce propagation

- Use a strict CSP (`script-src 'self' 'nonce-...' 'strict-dynamic'`, `object-src 'none'`, `base-uri 'self'`) and
  generate a fresh nonce per request in a server/Proxy layer; never embed a long-lived nonce in static HTML.
- Pass the request nonce to React-rendered `<script>`, `<style>`, and hoisted resource/preload APIs that accept `nonce`;
  framework adapters (for example Next.js) own their header/middleware integration; see the `nextjs` skill.
- Do not rely on `unsafe-inline` or `unsafe-eval`; avoid inline event handlers and string-evaluated code. Validate CSP
  in a production build with real response headers.

## SSR state escaping and RSC boundaries

When embedding serialized state into hand-built HTML, escape characters that break out of `<script>` context (`<`, `>`,
`&`, U+2028/U+2029) before interpolating into a script tag:

```ts
// lib/serializeForScript.ts
export function serializeForScript(value: unknown): string {
  // Escape characters that can terminate or alter an inline <script> context.
  return (JSON.stringify(value) ?? 'null')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}
```

- Never serialize tokens, secrets, or unfiltered PII into HTML, client props, RSC payloads, Redux preloaded state, or
  RTK Query caches; anything passed to a Client Component is public in the browser payload.
- Mark server-only modules with `import 'server-only'` (or framework-equivalent boundary) and keep secrets in server
  environment variables; never import server modules into client components.
- React's experimental taint APIs (`experimental_taintObjectReference`, `experimental_taintUniqueValue`) add defense in
  depth for accidental serialization; label them experimental and never rely on them as the only authorization/secret
  boundary.
- Server Functions are public POST entry points: authenticate/authorize before mutation, validate `unknown` input, and
  return safe DTO/error state. Client validation and hidden props are not security boundaries.

## Logging and error reporting

- Redact secrets/tokens/cookies/PII before logs, analytics, error trackers, or screenshots; never render raw server
  error messages/stacks in UI.
- `captureOwnerStack` and component stacks are development-only/diagnostic; strip component/owner stacks in production
  telemetry when they expose internal paths or sensitive data, and log route/digest/error name instead.

## Anti-patterns

- `dangerouslySetInnerHTML` with unsanitized input or an unsafe URL scheme; string-built handlers/scripts.
- Static/global CSP nonces, `unsafe-inline`/`unsafe-eval`, or CSP configured only in development.
- Embedding unescaped SSR state or secrets in HTML/props/cache/logs; trusting client checks or taint hints for auth.
- Relying on `experimental_taint*` as a substitute for authorization or secret isolation.

## Validation

- Test CSP headers and nonce propagation in a production build; assert Trusted Types policies reject unapproved sinks.
- Audit `dangerouslySetInnerHTML`, `href`, `src`, and server-only imports; verify RSC/client payloads contain no secrets
  or PII.
- Confirm SSR-serialized state escapes `<`, `>`, `&`, U+2028, and U+2029 and error logs redact sensitive fields.
- Run `tsc --noEmit` under strict mode and keep `eslint-plugin-react-hooks` clean; review auth on every Server Function.

## Sources

- [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3) and
  [React DOM common components](https://react.dev/reference/react-dom/components/common) (accessed 2026-12-30).
- [MDN: Trusted Types API](https://developer.mozilla.org/en-US/docs/Web/API/Trusted_Types_API) and
  [Content-Security-Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy) (accessed
  2026-12-30).
- [React Server Components](https://react.dev/reference/rsc/server-components) and
  [Server Functions](https://react.dev/reference/rsc/server-functions) (accessed 2026-12-30).
- [`server-only` on npm](https://www.npmjs.com/package/server-only) (accessed 2026-12-30).
