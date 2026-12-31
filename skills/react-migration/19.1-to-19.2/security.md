# React 19.1 → 19.2 Security

**Version:** React 19.1.x → 19.2.x.

## Read this when

- Security-surface triage hits CSP, nonces, Trusted Types, untrusted HTML, SSR state serialization, or server/client
  data boundaries, or a `R19.2-02`, `R19.2-10`, `R19.2-11`, or `R19.2-12` trigger appears.

## Mandatory triage

Inventory these surfaces before applying the step:

- CSP headers and nonces
- Trusted Types
- Untrusted HTML or `dangerouslySetInnerHTML`
- SSR state serialization
- Server/client data boundaries

Configuration outside application code counts, including CDN, proxy, server, or framework settings. Unknown counts as
present; complete the relevant checks before the gate can pass.

## CSP and style nonces (R19.2-02)

React 19.2 allows `nonce` on hoistable styles and warns when a style with `precedence` has a `nonce` prop without the
matching renderer option. The warning begins “React encountered a style tag with `precedence`” and directs you to pass
the same style nonce value as a render option. Inventory style hoisting and CSP nonce propagation outside app code, pass
the matching style nonce through the server renderer, and verify emitted style tags carry it. Do not suppress the
warning or widen `style-src`.

## RSC and Server Functions hardening (R19.2-10, R19.2-11, R19.2-12)

The 19.2 patch window adds loop and cycle protections, Server Functions/Server Components DoS mitigations, type
hardening, a `FormData` regression fix, decoding performance work, and transport protocol improvements. If Server
Components or Server Functions are present, confirm published framework support for the exact target patch and matching
server/client RSC runtimes. Exercise form-data payloads, Server Function errors, and transport paths; do not deploy
mixed patch levels or let a framework peer range authorize the step. If RSC is absent, record the row not applicable
with that reason.

## HTML, Trusted Types, and data boundaries

This step documents no new Trusted Types behavior, but a present Trusted Types policy still requires checking that raw
untrusted HTML never reaches `dangerouslySetInnerHTML` and that policies still create trusted values. For
server-rendered apps, verify serialized state is minimal, escaped when hand-built, and free of secrets, tokens, or
unfiltered user data. Verify server/client data boundaries and that server renderer, client assets, and cached HTML cut
over together; if not, block the step.

## Sources

- [React 19.2 release post](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.2.9 release](https://github.com/react/react/releases/tag/v19.2.9) (accessed 2026-12-31).
- [`renderToPipeableStream` reference](https://react.dev/reference/react-dom/server/renderToPipeableStream) (accessed
  2026-12-31).
