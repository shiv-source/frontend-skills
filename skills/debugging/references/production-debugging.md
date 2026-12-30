# Production Debugging

**Version:** Current browser/framework production debugging; React 19.3, Next.js 16.5.3, Redux Toolkit 2.17.0.

## Read this when

- Diagnosing issues that appear only in production builds, caching/CDN, or real user environments.
- Setting up source maps, structured logging, error reporting, or redaction.

## Source maps and stack traces

- Next.js 16.5: `productionBrowserSourceMaps: true` emits maps served publicly (use only if public source is
  acceptable); `experimental.serverSourceMaps: true` emits server maps; `enablePrerenderSourceMaps` (top-level, default
  `true`) consumes prerender maps but does not generate them; `next build --debug-prerender` generates server
  maps/stacks (never deploy); `turbopack.debugIds: true` adds release-matching IDs. Map minified stacks, check CDN
  behavior, and correlate release/deployment IDs.

## Structured logging and error reporting

- Emit structured JSON with an allowlisted envelope (`level`, `event`, `timestamp`, route/release/requestId/status,
  serialized `error`) and one nested `fields` object—never spread untrusted fields onto the envelope. Recursively redact
  secrets/PII before logs/analytics/error reports leave the app.
- Capture client errors via boundaries/root callbacks/RUM and server errors via framework hooks (Next.js
  `onRequestError`/instrumentation); correlate client error digests with server logs.
- Gate Redux DevTools off in production (`devTools: process.env.NODE_ENV !== 'production'`) or sanitize action/state;
  `createApiActionSanitizer` only labels action types. Never paste secrets/raw data into issues, chat, or AI prompts.

```ts
// lib/log.ts
type LogLevel = 'info' | 'warn' | 'error'

interface SerializedError {
  name: string
  message: string
  digest?: string
}

interface LogContext {
  route?: string
  release?: string
  requestId?: string
  status?: number
  error?: unknown
  now?: Date
}

interface LogEvent extends Omit<LogContext, 'error' | 'now'> {
  level: LogLevel
  event: string
  timestamp: string
  error?: SerializedError
  fields: Record<string, unknown>
}

const SENSITIVE_KEY =
  /token|secret|password|cookie|authorization|session|api[-_]?key|email|phone|address|ssn|\bname\b|\bip\b/i

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function redact(value: unknown, key?: string): unknown {
  // Recurse and redact sensitive key names.
  if (key !== undefined && SENSITIVE_KEY.test(key)) return '[redacted]'
  if (Array.isArray(value)) return value.map((item) => redact(item))
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([nestedKey, nestedValue]) => [nestedKey, redact(nestedValue, nestedKey)]),
    )
  }
  return value
}

export function serializeError(error: unknown): SerializedError {
  if (error instanceof Error) {
    const digest = 'digest' in error && typeof error.digest === 'string' ? error.digest : undefined
    return digest ? { name: error.name, message: error.message, digest } : { name: error.name, message: error.message }
  }
  return { name: 'UnknownError', message: typeof error === 'string' ? error : 'Unexpected error' }
}

export function createLogEvent(
  level: LogLevel,
  event: string,
  fields: Record<string, unknown>,
  context: LogContext = {},
): LogEvent {
  const { error, now, ...meta } = context
  const safeFields = redact(fields)
  return {
    level,
    event,
    timestamp: (now ?? new Date()).toISOString(),
    ...meta,
    ...(error !== undefined ? { error: serializeError(error) } : {}),
    fields: isRecord(safeFields) ? safeFields : { value: safeFields },
  }
}
```

```ts test
// lib/log.test.ts
import { expect, test } from 'vitest'
import { createLogEvent, redact, serializeError } from './log'

test('recursively redacts secrets and PII in fields', () => {
  expect(
    redact({
      email: 'ada@example.com',
      apiKey: 'secret-key',
      token: 'abc',
      cookie: 'session=1',
      nested: { phone: '555-0100', name: 'Ada', safe: 'visible' },
    }),
  ).toEqual({
    email: '[redacted]',
    apiKey: '[redacted]',
    token: '[redacted]',
    cookie: '[redacted]',
    nested: { phone: '[redacted]', name: '[redacted]', safe: 'visible' },
  })
})

test('keeps the log envelope protected from field overrides', () => {
  const payload = createLogEvent('info', 'request.completed', {
    level: 'error',
    event: 'spoofed',
    timestamp: '1999-01-01',
    email: 'ada@example.com',
  })
  expect(payload.level).toBe('info')
  expect(payload.event).toBe('request.completed')
  expect(payload.timestamp).not.toBe('1999-01-01')
  expect(payload.fields).toMatchObject({ email: '[redacted]' })
})

test('serializes errors explicitly without stacks', () => {
  const error = Object.assign(new Error('boom'), { digest: 'abc123' })
  expect(serializeError(error)).toEqual({ name: 'Error', message: 'boom', digest: 'abc123' })
  expect(createLogEvent('error', 'request.failed', {}, { error })).toMatchObject({
    level: 'error',
    error: { name: 'Error', message: 'boom', digest: 'abc123' },
  })
})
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
- Add a regression test (integration/E2E) covering the failure path; include production build mode in CI when
  production-specific, and verify against real proxy/CDN/cache behavior.

## Real-device capture and incident hardening

- Capture real-device/network evidence (OS/browser/build, network, sanitized HAR/trace/screenshot) in a clean profile
  matching production proxy/CDN/cache and release IDs. DevTools extensions/MCP helpers (`next-devtools-mcp`,
  `agent-browser`) run third-party code and can read page data—pin official tools, use least-privilege tokens, and never
  point them at production sessions with secrets. Preserve sanitized incident evidence/timeline, contain with kill
  switches/rollback, and add a regression test/alert.

## Anti-patterns

- Debugging only in dev/with caches disabled; serving public source maps or deploying `--debug-prerender`.
- Logging raw bodies/headers/cookies/tokens, spreading fields onto the envelope, or serializing raw stacks.
- Shipping DevTools enabled/sharing unsanitized traces; reproducing with real PII; production fixes without
  verification.

## Validation

- Confirm the issue reproduces in production mode and is fixed there, not only in dev.
- Verify structured logs contain correlation fields and redacted secrets/PII with protected envelopes; run the redaction
  unit test; check the error monitor receives explicit error `name`/`message`/`digest` without stacks.
- Confirm production builds disable Redux DevTools or apply custom sanitizers before sharing traces.
- Confirm source-map access, release/debug-ID mapping, no `--debug-prerender` deploy, regression test passes, and
  logs/metrics are clean after deployment; use pinned official DevTools/MCP tools in a clean profile.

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
