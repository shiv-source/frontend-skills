# React 18.3 → 19.0 Security

**Version:** React 18.3.x → 19.0.x.

## Read this when

- Security-surface triage hits CSP, nonces, Trusted Types, untrusted HTML, SSR state serialization, URL handling, or
  server/client data boundaries, or a `R19.0-10`/`R19.0-14`/`R19.0-15` trigger appears.

## Mandatory triage

Inventory these surfaces before applying the step:

- CSP headers and nonces
- Trusted Types
- Untrusted HTML or `dangerouslySetInnerHTML`
- SSR state serialization
- URL handling
- Server/client data boundaries

Configuration outside application code counts, including CDN, proxy, server, or framework settings. Unknown counts as
present; complete the relevant checks before the gate can pass.

## URLs, error info, and data boundaries (R19.0-10)

React DOM now errors for `javascript:` URLs in `src` and `href`; remove or sanitize any such values before the build and
runtime gate. React DOM also drops empty `src` and `href` values except `<a href="">`; verify placeholder handling does
not depend on setting empty attributes. `errorInfo.digest` is removed from `onRecoverableError`; stop relying on it for
error correlation. Verify untrusted HTML never reaches `dangerouslySetInnerHTML`, Trusted Types policies (if present)
still create trusted values, hand-built SSR state is escaped and minimal, and no secrets, tokens, or unfiltered user
data enter client props, serialized state, URLs, or logs. Configuration outside app code counts; unknown surfaces count
as present.

## RSC and Server Functions patches (R19.0-14, R19.0-15)

The 19.0 patch window adds loop and cycle protections, Server Functions/Server Components DoS mitigations, and type
hardening (19.0.1–19.0.6), fixes lost Server Function `FormData` entries (19.0.7), and improves RSC decoding performance
and transport protocol (19.0.8/19.0.9). If Server Components or Server Functions are present, confirm framework support
for the exact target patch and matching server/client RSC runtimes. Exercise form-data payloads, errors, and transport
paths; do not deploy mixed patch levels or import old private unbundled paths. If RSC is absent, record those rows not
applicable with that reason.

## Atomic cutover

Verify server renderer, client bundle, and pre-rendered or cached HTML cut over together. Caches holding prior-version
HTML must be versioned, purged, or bypassed during cutover; if deployment cannot guarantee atomic cutover, block the
step.

## Sources

- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.0.9 release](https://github.com/react/react/releases/tag/v19.0.9) (accessed 2026-12-31).
