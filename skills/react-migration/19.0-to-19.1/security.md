# React 19.0 → 19.1 Security

**Version:** React 19.0.x → 19.1.x.

## Read this when

- Security-surface triage hits CSP, nonces, Trusted Types, untrusted HTML, SSR state serialization, or server/client
  data boundaries, or a `R19.1-11`/`R19.1-12`/`R19.1-13` trigger appears.

## Mandatory triage

Inventory these surfaces before applying the step:

- CSP headers and nonces
- Trusted Types
- Untrusted HTML or `dangerouslySetInnerHTML`
- SSR state serialization
- Server/client data boundaries

Configuration outside application code counts, including CDN, proxy, server, or framework settings. Unknown counts as
present; complete the relevant checks before the gate can pass.

## RSC and Server Functions hardening (R19.1-11)

The 19.0 patch window (19.0.1–19.0.6) and 19.1 patch window (19.1.2–19.1.7) add loop and cycle protections, Server
Functions/Server Components DoS mitigations, type hardening, and a webpack unbundled-path move. If Server Components or
Server Functions are present, confirm published framework support for the exact target patch and matching server/client
RSC runtimes. Exercise payload and error paths, reject mixed patch levels, and check that no dependency imports the old
private `react-server-dom-webpack/*.unbundled` path. If RSC is absent, record the row not applicable with that reason.

## Form-data fix and transport patches (R19.1-12, R19.1-13)

Server Functions `FormData` entries are fixed in 19.0.7 and 19.1.8; decoding performance and transport protocol improve
in 19.0.8/19.0.9 and 19.1.9/19.1.10. If Server Functions use `FormData`, confirm target 19.1.8+ and matching runtimes
and exercise payloads. Keep RSC/server packages, rendered HTML, and assets on the same verified target; confirm
framework support and test transport and error paths when RSC applies.

## HTML, Trusted Types, and data boundaries

This step documents no new Trusted Types behavior, but a present policy still requires checking that untrusted HTML
never reaches `dangerouslySetInnerHTML` and trusted values still pass through correctly. For server-rendered apps,
verify serialized state is minimal, escaped when hand-built, and free of secrets, tokens, or unfiltered user data.
Verify server and client data boundaries and that server renderer, client assets, and cached HTML cut over together; if
not, block the step.

## Sources

- [React 19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.1.10 release](https://github.com/react/react/releases/tag/v19.1.10) (accessed 2026-12-31).
- [React 19.0.9 release](https://github.com/react/react/releases/tag/v19.0.9) (accessed 2026-12-31).
