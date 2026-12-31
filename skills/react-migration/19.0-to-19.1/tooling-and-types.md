# React 19.0 → 19.1 Tooling and Types

**Version:** React 19.0.x → 19.1.x.

## Read this when

- A package resolution, lockfile, workspace, type-package, compiler, lint, test, or build diagnostic appears during
  `R19.1-08`.

## Package and type resolution

- Confirm every affected workspace resolves `react` and `react-dom` at the selected target patch and the lockfile
  matches `package.json`. Stop on a second copy, a workspace left on another minor, or a non-target copy.
- Do not use overrides, forced resolutions, peer overrides, `--force`, or `--legacy-peer-deps` to make the graph appear
  correct. Audit third-party React peer dependencies and internals users; stop if a library lacks target support.
- Type packages use the matching React minor line (`19.1.x`), not the runtime patch number: latest compatible
  `@types/react`/`@types/react-dom`, peer dependency alignment, and minimum TypeScript support (19.1 needs TS 5.2).
  Upgrade TypeScript as a prerequisite if needed; never use types from a later minor.
- `R19.1-08`: `use-sync-external-store` adds an `exports` field for entrypoints. Verify packages that import it install,
  resolve their deep entrypoints, typecheck, and build against target; adjust import or resolution only when required by
  the documented exports field, not as general dependency modernization.

## Tooling constraints

- Existing compiler, ESLint, test, and build tools must install, parse, and build against the target. Change companion
  tooling during the step only when the existing tool cannot do so and the change is required to pass.
- A required tool upgrade that brings unrelated diagnostics is a separate prerequisite task. React Compiler upgrades,
  optional lint-rule adoption, package-manager changes, and build modernization stay out of the runtime step.
- Track new diagnostics with their owner; do not hide them with lint disables, snapshot rewrites, skipped tests, or
  loosened strict TypeScript. Diagnose failures from command output and re-run the full verification floor after a
  required tooling change.
- For RSC packages, the 19.1 patch line moves `react-server-dom-webpack/*.unbundled` to a private package; check
  resolution only when the project uses RSC and stop if a dependency depends on the old private path instead of adopting
  unrelated bundler changes.

## Sources

- [React 19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.1.10 release](https://github.com/react/react/releases/tag/v19.1.10) (accessed 2026-12-31).
