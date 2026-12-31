# React 19.2 → 19.3 Security

**Version:** React 19.2.x → 19.3.x.

## Read this when

- Security-surface triage hits CSP, nonces, Trusted Types, untrusted HTML, SSR state serialization, or server/client
  data boundaries, or a `R19.3-05`, `R19.3-06`, or `R19.3-12` trigger appears.

## Mandatory triage

Inventory these surfaces before applying the step:

- CSP headers and nonces
- Trusted Types
- Untrusted HTML or `dangerouslySetInnerHTML`
- SSR state serialization
- Server/client data boundaries

Configuration outside application code counts, including CDN, proxy, server, or framework settings. Unknown counts as
present; complete the relevant checks before the gate can pass.

## Trusted Types and HTML (R19.3-05)

React 19.3 passes `TrustedHTML`, `TrustedScript`, and `TrustedScriptURL` values through without string coercion, so a
page enforcing `Content-Security-Policy: require-trusted-types-for 'script'` can validate values created by its Trusted
Types policies. Affected surfaces are Trusted Types policies, `dangerouslySetInnerHTML`, HTML injection sinks, and
SSR/client data boundaries. Verify the policy creates trusted values, React receives and forwards them without coercion,
and raw or untrusted HTML never reaches an injection sink. Keep sanitization in the policy; this change does not make
untrusted HTML safe and does not justify adopting a new security feature during the step.

## CSP nonces and hydration (R19.3-06)

React 19.3 adds nonces to rendered import maps and fixes a false-positive hydration mismatch on `nonce` attributes.
Inventory nonce generation and propagation outside app code, verify script/style/import-map outputs and hydration
routes, and confirm server/client nonce consistency. Do not suppress legitimate hydration warnings; distinguish the
fixed false positive from a real mismatch.

## RSC, Server Functions, and cutover (R19.3-12)

If Server Components or Server Functions are present, confirm published framework support for exact target patch 19.3.1
and matching server/client RSC runtimes. The verified window includes hardening and transport protocol improvements;
test payloads, errors (including `Error.cause`/`AggregateError.errors` transport), and Server Function paths, and do not
deploy mixed server/client patch levels. Verify serialized SSR state is minimal, escaped when hand-built, and free of
secrets, tokens, or unfiltered user data. Server renderer, client assets, and cached HTML must cut over together; if
deployment cannot guarantee this, block the step.

## Sources

- [React 19.3 release post](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-31).
- [`dangerouslySetInnerHTML` reference](https://react.dev/reference/react-dom/components/common) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.3.1 release](https://github.com/react/react/releases/tag/v19.3.1) (accessed 2026-12-31).
