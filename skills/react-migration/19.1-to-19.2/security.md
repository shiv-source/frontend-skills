# React 19.1 → 19.2 Security

**Version:** React 19.1.x → 19.2.x.

## Read this when

- Security-surface triage hits CSP, nonces, Trusted Types, untrusted HTML, SSR state serialization, or server/client
  data boundaries, or a `R19.2-02`, `R19.2-10`, `R19.2-11`, or `R19.2-12` trigger appears.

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

## CSP and style nonces (R19.2-02)

React 19.2 allows `nonce` on hoistable styles and warns when a `precedence` style has a `nonce` prop without the
matching renderer option. Inventory style hoisting and CSP nonce propagation outside app code; pass the matching style
nonce through the server renderer; verify emitted style tags carry it. Do not suppress the warning or widen `style-src`.

## RSC and Server Functions hardening (R19.2-10, R19.2-11, R19.2-12)

The 19.2 patch window covers the advisories above, loop/cycle protections, DoS mitigations, type hardening, a `FormData`
regression fix, decoding performance, and transport protocol improvements. If RSC is present, confirm framework support
for the exact target and matching server/client runtimes; run one Server Function round-trip and exercise form-data,
payload, error, transport paths; never deploy mixed patches. If RSC is absent, record not applicable.

## HTML, Trusted Types, and data boundaries

If a Trusted Types policy is present, verify raw untrusted HTML never reaches `dangerouslySetInnerHTML` and policies
still create trusted values. For SSR, verify serialized state is minimal, escaped when hand-built, and free of
secrets/tokens or unfiltered user data. Verify server/client data boundaries and atomic cutover of server renderer,
client assets, and cached HTML; block if cutover is not atomic.

## Sources

- [React 19.2 release post](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-31).
- [Critical RSC vulnerability](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components)
  and
  [RSC DoS/source exposure](https://react.dev/blog/2025/12/11/denial-of-service-and-source-code-exposure-in-react-server-components)
  (accessed 2026-12-31).
- [React 19.2.9 release](https://github.com/react/react/releases/tag/v19.2.9) (accessed 2026-12-31).
