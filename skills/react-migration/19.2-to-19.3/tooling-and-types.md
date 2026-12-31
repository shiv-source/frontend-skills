# React 19.2 → 19.3 Tooling and Types

**Version:** React 19.2.x → 19.3.x.

## Read this when

- A package resolution, lockfile, workspace, type-package, compiler, lint, test, or build diagnostic appears while
  preparing or verifying the 19.2 → 19.3 step.

## Package and type resolution

- Confirm every affected workspace resolves `react` and `react-dom` at the selected target patch and the lockfile
  matches `package.json`. Stop on a second copy, a workspace left on another minor, or a non-target copy.
- Do not use overrides, forced resolutions, peer overrides, `--force`, or `--legacy-peer-deps` to make the graph appear
  correct. Audit third-party React peer dependencies and internals users; stop if a library lacks target support.
- Type packages use the matching React minor line (`19.3.x`), not the runtime patch number: latest compatible
  `@types/react`/`@types/react-dom`, peer dependency alignment, and minimum TypeScript support (19.3 needs TS 5.6).
  Upgrade TypeScript as a prerequisite if needed; never use types from a later minor.
- Scope the dependency change to one workspace or to every workspace that shares the React copy. Keep package-manager
  workspace resolution aligned.

## Tooling constraints

- The verified React 19.3 inventory has no dedicated tooling-owned change ID, but the tooling boundary still applies.
  Existing compiler, ESLint, test, and build tools must install, parse, and build against the target before the runtime
  step proceeds.
- Change companion tooling during the step only when the existing tool cannot install, parse, or build against target
  and the change is required to pass. Move a required upgrade that brings unrelated diagnostics to a separate
  prerequisite task.
- React Compiler upgrades, optional lint-rule adoption, package-manager changes, and build modernization stay out of the
  runtime step. Use a compatibility preset only when required, not as a permanent diagnostic suppress.
- Track new diagnostics with their owner; do not hide them with lint disables, snapshot rewrites, skipped tests, or
  loosened strict TypeScript. Diagnose failures from command output and re-run the full verification floor after a
  required tooling change.

## Sources

- [React 19.3 release post](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
