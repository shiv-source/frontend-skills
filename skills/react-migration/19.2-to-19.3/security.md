# React 19.2 → 19.3 Security

**Version:** React 19.2.x → 19.3.x.

## Read this when

- Security/advisory preflight or triage hits CSP, nonces, Trusted Types, untrusted HTML, SSR state, or data boundaries,
  or a `R19.3-05`, `R19.3-06`, or `R19.3-12` trigger appears.

## Advisory preflight

Before the step, inventory `react-server-dom-webpack`, `react-server-dom-parcel`, and `react-server-dom-turbopack` and
check React advisories. RSC packages below 19.0.4/19.1.5/19.2.4 are vulnerable: CVE-2025-55182 (RCE) is fixed in
19.0.1/19.1.2/19.2.1; CVE-2025-55183, CVE-2025-55184, CVE-2025-67779, and CVE-2026-23864 are fixed in 19.0.4, 19.1.5,
and 19.2.4 (earlier patches incomplete). Patch immediately, even same-minor; framework users apply the framework
advisory too.

## Mandatory triage

Inventory CSP headers/nonces, Trusted Types, untrusted HTML or `dangerouslySetInnerHTML`, SSR state serialization, and
server/client data boundaries. Config outside app code counts (CDN, proxy, server, framework); unknown counts as
present. Complete relevant checks before the gate.

## Trusted Types and HTML (R19.3-05)

React 19.3 passes `TrustedHTML`, `TrustedScript`, and `TrustedScriptURL` through without string coercion for Trusted
Types CSP pages. Verify policies create trusted values, React forwards them, and raw/untrusted HTML never reaches an
injection sink. Sanitization stays in the policy; this does not make untrusted HTML safe or justify adding a new policy
now.

## CSP nonces and hydration (R19.3-06)

React 19.3 adds nonces to rendered import maps, forwards `preloadModule` nonces, and fixes a false-positive hydration
mismatch on `nonce` attributes. Inventory nonce generation/propagation outside app code, verify script/style/import-map
outputs and hydration routes, and confirm server/client nonce consistency. Do not suppress legitimate warnings;
distinguish the fixed false positive from a real mismatch.

## RSC, Server Functions, and cutover (R19.3-12)

If RSC is present, confirm framework support for exact target 19.3.1 and matching server/client runtimes. The window
includes the advisories above, hardening/transport improvements, and `Error.cause`/`AggregateError.errors` transport;
test payloads, errors, and Server Function round-trips; never mix server/client patches. Verify serialized SSR state is
minimal/escaped and free of secrets, and that server renderer, client assets, pre-rendered HTML, CDN/edge, and
service-worker caches cut over together; block otherwise.

## Sources

- [React 19.3 release post](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-31).
- [Critical RSC vulnerability](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components)
  and
  [RSC DoS/source exposure](https://react.dev/blog/2025/12/11/denial-of-service-and-source-code-exposure-in-react-server-components)
  (accessed 2026-12-31).
- [React 19.3.1 release](https://github.com/react/react/releases/tag/v19.3.1) (accessed 2026-12-31).
