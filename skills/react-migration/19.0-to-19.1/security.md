# React 19.0 → 19.1 Security

**Version:** React 19.0.x → 19.1.x.

## Read this when

- Security-surface triage hits CSP, nonces, Trusted Types, untrusted HTML, SSR state serialization, or server/client
  data boundaries, or a `R19.1-11`/`R19.1-12`/`R19.1-13` trigger appears.

## Advisory preflight

Before the step, inventory `react-server-dom-webpack`, `react-server-dom-parcel`, and `react-server-dom-turbopack` and
check React advisories. CVE-2025-55182 (RCE) is fixed in 19.0.1/19.1.2/19.2.1; CVE-2025-55183, CVE-2025-55184,
CVE-2025-67779, and CVE-2026-23864 are fixed in 19.0.4, 19.1.5, and 19.2.4 (earlier patches were incomplete). Patch
immediately, even within the same minor; never treat a vulnerable start as a normal step. Framework users must also
apply the framework advisory version.

## Mandatory triage

Inventory CSP headers/nonces, Trusted Types, untrusted HTML or `dangerouslySetInnerHTML`, SSR state serialization, and
server/client data boundaries. Config outside app code counts (CDN, proxy, server, framework); unknown counts as
present. Complete relevant checks before the gate.

## RSC and Server Functions hardening (R19.1-11)

The 19.0 patch window (19.0.1–19.0.6) and 19.1 window (19.1.2–19.1.7) cover the advisories above, loop/cycle
protections, DoS mitigations, type hardening, and the webpack unbundled-path move. If RSC is present, confirm framework
support for the exact target and matching server/client runtimes; run one Server Function round-trip and exercise
payload/error paths; never use mixed patches or the old private `react-server-dom-webpack/*.unbundled` path. If RSC is
absent, record not applicable.

## Form-data fix and transport patches (R19.1-12, R19.1-13)

Server Functions `FormData` entries are fixed in 19.0.7 and 19.1.8; decoding/transport improve in 19.0.8/19.0.9 and
19.1.9/19.1.10. Confirm target 19.1.8+ and matching runtimes, exercise form-data/payloads, and keep RSC packages, HTML,
and assets on one verified target. If RSC is absent, record not applicable.

## HTML, Trusted Types, and data boundaries

If a Trusted Types policy is present, verify untrusted HTML never reaches `dangerouslySetInnerHTML` and trusted values
still pass through. For SSR, verify serialized state is minimal, escaped when hand-built, and free of secrets/tokens or
unfiltered user data. Verify server/client data boundaries and atomic cutover of server renderer, client assets, and
cached HTML; block if cutover is not atomic.

## Sources

- [React 19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0) (accessed 2026-12-31).
- [Critical RSC vulnerability](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components)
  and
  [RSC DoS/source exposure](https://react.dev/blog/2025/12/11/denial-of-service-and-source-code-exposure-in-react-server-components)
  (accessed 2026-12-31).
- [React 19.1.10 release](https://github.com/react/react/releases/tag/v19.1.10) (accessed 2026-12-31).
