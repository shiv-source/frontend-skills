# React 18.3 → 19.0 Security

**Version:** React 18.3.x → 19.0.x.

## Read this when

- Security-surface triage hits CSP, nonces, Trusted Types, untrusted HTML, SSR state serialization, URL handling, or
  server/client data boundaries, or a `R19.0-10`/`R19.0-14`/`R19.0-15` trigger appears.

## Advisory preflight

Before the step, inventory `react-server-dom-webpack`, `react-server-dom-parcel`, and `react-server-dom-turbopack` and
check React advisories. CVE-2025-55182 (RCE) is fixed in 19.0.1/19.1.2/19.2.1; CVE-2025-55183, CVE-2025-55184,
CVE-2025-67779, and CVE-2026-23864 are fixed in 19.0.4, 19.1.5, and 19.2.4 (earlier patches were incomplete). Patch
immediately, even within the same minor; never treat a vulnerable start as a normal step. Framework users must also
apply the framework advisory version.

## Mandatory triage

Inventory CSP headers/nonces, Trusted Types, untrusted HTML or `dangerouslySetInnerHTML`, SSR state serialization, URL
handling, and server/client data boundaries. Config outside app code counts (CDN, proxy, server, framework); unknown
counts as present. Complete relevant checks before the gate.

## URLs, error info, and data boundaries (R19.0-10)

React DOM rejects `javascript:` URLs in `src`/`href`; remove or sanitize them before the gate. Empty `src`/`href` are
dropped except `<a href="">`; verify placeholders. `errorInfo.digest` is removed from `onRecoverableError`; stop relying
on it. Verify untrusted HTML never reaches `dangerouslySetInnerHTML`, Trusted Types policies still create trusted
values, hand-built SSR state is escaped/minimal, and no secrets or unfiltered user data enter client props, serialized
state, URLs, or logs.

## RSC and Server Functions patches (R19.0-14, R19.0-15)

The 19.0 patch window fixes RSC/Server Function advisories above, loop/cycle protections, DoS mitigations, and type
hardening (19.0.1–19.0.6), lost `FormData` entries (19.0.7), and RSC decoding/transport (19.0.8/19.0.9). If RSC is
present, confirm framework support for the exact target and matching server/client runtimes; test form-data, one Server
Function round-trip, payload, and error paths; never deploy mixed patches. If RSC is absent, record not applicable.

## Atomic cutover

Verify server renderer, client bundle, and pre-rendered or cached HTML cut over together. Version, purge, or bypass
prior-version HTML caches; block if cutover cannot be atomic.

## Sources

- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [Critical RSC vulnerability](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components)
  and
  [RSC DoS/source exposure](https://react.dev/blog/2025/12/11/denial-of-service-and-source-code-exposure-in-react-server-components)
  (accessed 2026-12-31).
- [React 19.0.9 release](https://github.com/react/react/releases/tag/v19.0.9) (accessed 2026-12-31).
