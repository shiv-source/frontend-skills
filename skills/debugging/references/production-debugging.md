# Production Debugging

**Version:** Current browser/framework production debugging; React 19.3, Next.js 16.5.3, Redux Toolkit 2.17.0.

## Read this when

- Diagnosing issues that appear only in production builds, caching/CDN, or real user environments.
- Setting up source maps, structured logging, error reporting, or redaction.

## Source maps and stack traces

- Generate production source maps where error tracking needs readable stacks; map minified client and server stacks back
  to source before diagnosing.
- Do not serve source maps publicly if they reveal source code/secrets; upload them to your error monitor or serve them
  behind authentication. Check `productionBrowserSourceMaps`/server source-map settings and CDN behavior.
- Correlate minified stacks with release/deployment identifiers so the right source maps apply (Next.js
  `deploymentId`/build ID, bundler release tags).

## Structured logging and error reporting

- Log structured events (JSON) with route, release/deployment ID, request ID, component/stack context, and error
  digest/code; avoid free-form strings that are hard to aggregate.
- Redact tokens, cookies, passwords, authorization headers, raw request bodies, and PII before logs/analytics/error
  reports leave the app. Treat logs, analytics, and error reports as data egress.
- Capture client errors via error boundaries/root error callbacks/RUM and server errors via framework hooks (for example
  Next.js `onRequestError`/instrumentation); correlate client `error.digest` references with server logs.
- Redux DevTools: `configureStore` enables it by default; set `devTools: process.env.NODE_ENV !== 'production'` so
  production builds do not expose state or actions (tokens, PII). If production inspection is required, configure custom
  `devTools.actionSanitizer`/`stateSanitizer` hooks to strip sensitive payloads and cache data before recording or
  sharing traces; `createApiActionSanitizer(api)` only labels action types and does not redact.
- Do not paste secrets or raw user data into issues, chat, or AI prompts; use sanitized fixtures.

```ts
type LogFields = Record<string, string | number | boolean | null | undefined>

const SENSITIVE_KEYS = /token|secret|password|cookie|authorization|session/i

function redact(fields: LogFields): LogFields {
  const safe: LogFields = {}
  for (const [key, value] of Object.entries(fields)) {
    safe[key] = SENSITIVE_KEYS.test(key) ? '[redacted]' : value
  }
  return safe
}

export function logEvent(level: 'info' | 'warn' | 'error', event: string, fields: LogFields): void {
  const payload = JSON.stringify({ level, event, ts: new Date().toISOString(), ...redact(fields) })
  if (level === 'error') console.error(payload)
  else console.info(payload)
}
```

## Reproducing production issues

- Run the actual production build (`next build && next start`) with caches enabled, real headers/reverse proxy/CDN
  behavior, and minified assets.
- Reproduce with sanitized real data shapes; if auth/session-specific, create a minimal test account/fixture that
  matches the failing state.
- Compare dev vs production: Strict Mode double Effects, caching (Cache Components/fetch/RTK Query), compression, code
  splitting, third-party script timing, environment variable differences.
- For browser-only/real-device issues, capture browser/OS/version, network conditions, and whether the issue occurs on
  bfcache restore or cold load.

## Fix verification

- Re-run the original production scenario and confirm expected behavior; check logs for new errors/warnings and
  redaction correctness.
- Add a regression test (integration/E2E) covering the failure path where feasible; include production build mode in CI
  when the bug is production-specific.
- Verify the fix works with the real proxy/CDN/cache behavior and doesn't just work in dev.

## Anti-patterns

- Debugging production issues only in `next dev` or with caching disabled.
- Serving source maps publicly when they expose source or secrets.
- Logging full request/response bodies, authorization headers, cookies, or tokens.
- Shipping production builds with Redux DevTools enabled by default or sharing unsanitized traces.
- Reproducing with real user PII instead of sanitized fixtures.
- Declaring a fix without verifying in a production build and against the real infrastructure behavior.
- Ignoring release correlation; changing code without confirming deployed version.

## Validation

- Confirm the issue reproduces in production mode and is fixed there, not only in dev.
- Verify structured logs contain correlation fields and redacted sensitive keys; check error monitor receives expected
  errors with mapped stacks.
- Confirm production builds disable Redux DevTools (`devTools: process.env.NODE_ENV !== 'production'`) or apply custom
  sanitizers to payload/meta/state before sharing traces.
- Confirm source map access is restricted/appropriate and release IDs map stacks correctly.
- Run the regression test/scenario and verify no new errors or warnings.
- Review logs/metrics for the fixed path after deployment where possible.

## Sources

- [Next.js instrumentation](https://nextjs.org/docs/app/guides/instrumentation) and
  [production checklist](https://nextjs.org/docs/app/guides/production-checklist) (accessed 2026-12-30).
- [Chrome DevTools source maps](https://developer.chrome.com/docs/devtools/javascript/source-maps) (accessed
  2026-12-30).
- [React error boundaries and root error callbacks](https://react.dev/reference/react-dom/client/createRoot) (accessed
  2026-12-30).
- [Next.js data security](https://nextjs.org/docs/app/guides/data-security) (accessed 2026-12-30).
- [`configureStore`](https://redux.js.org/toolkit/api/configureStore) and
  [`createApiActionSanitizer`](https://redux.js.org/toolkit/rtk-query/api/createApiActionSanitizer) (accessed
  2026-12-30).
