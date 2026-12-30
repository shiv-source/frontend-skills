# Production Debugging

**Version:** Current browser/framework production debugging; React 19.3, Next.js 16.5.3, Redux Toolkit 2.17.0.

## Read this when

- Diagnosing issues that appear only in production builds, caching/CDN, or real user environments.
- Setting up source maps, structured logging, error reporting, or redaction.

## Source maps and stack traces

- Next.js 16.5 flags: `productionBrowserSourceMaps: true` emits browser maps beside JS and Next.js serves them
  publicly—use only when public source is acceptable, else upload maps to your error monitor or restrict access.
  `experimental.serverSourceMaps: true` emits server maps; `enablePrerenderSourceMaps` (top-level, default `true`)
  consumes existing maps during prerender but does not generate them; `next build --debug-prerender` generates server
  maps and detailed prerender stacks but must never be deployed. `turbopack.debugIds: true` adds release-matching IDs.
- Map minified client/server stacks back to source before diagnosing; check CDN behavior and correlate with
  release/deployment IDs (`deploymentId`, build ID, debug IDs).

## Structured logging and error reporting

- Log structured events (JSON) with an allowlisted envelope (`level`, `event`, `timestamp`, optional `route`, `release`,
  `requestId`, `status`, serialized `error`) and a single nested `fields` object; never spread untrusted fields onto the
  envelope. Redact secrets and PII recursively before logs/analytics/error reports leave the app; treat logs, analytics,
  and error reports as data egress.
- Capture client errors via error boundaries/root error callbacks/RUM and server errors via framework hooks (for example
  Next.js `onRequestError`/instrumentation); correlate client `error.digest` references with server logs.
- Redux DevTools: set `devTools: process.env.NODE_ENV !== 'production'` so production builds do not expose state/actions
  (tokens, PII). For production inspection, configure custom `devTools.actionSanitizer`/`stateSanitizer` hooks to strip
  sensitive payloads and cache data; `createApiActionSanitizer(api)` only labels action types and does not redact.
- Do not paste secrets or raw user data into issues, chat, or AI prompts; use sanitized fixtures.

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

## Anti-patterns

- Debugging production issues only in `next dev` or with caching disabled/Disable cache.
- Serving source maps publicly when they expose source/secrets, or deploying `--debug-prerender` builds.
- Logging full request/response bodies, headers, cookies, or tokens; spreading untrusted fields onto the log envelope or
  serializing raw stacks.
- Shipping production builds with Redux DevTools enabled or sharing unsanitized traces.
- Reproducing with real user PII; declaring a fix without production verification or release correlation.

## Validation

- Confirm the issue reproduces in production mode and is fixed there, not only in dev.
- Verify structured logs contain correlation fields and redacted secrets/PII with protected envelopes; run the redaction
  unit test; check the error monitor receives explicit error `name`/`message`/`digest` without stacks.
- Confirm production builds disable Redux DevTools or apply custom sanitizers before sharing traces.
- Confirm source map access is restricted/appropriate, release IDs/debug IDs map stacks, and `--debug-prerender` builds
  are not deployed.
- Run the regression test/scenario and verify no new errors or warnings; review logs/metrics after deployment.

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
