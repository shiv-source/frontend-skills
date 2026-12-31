# React 19.2 → 19.3 Tooling and Types

**Version:** React 19.2.x → 19.3.x.

## Read this when

- A package resolution, lockfile, workspace, type-package, compiler, lint, test, or build diagnostic appears while
  preparing or verifying the 19.2 → 19.3 hop.

## Package and type resolution

- Confirm every affected workspace resolves `react` and `react-dom` at the selected target patch and the lockfile
  matches `package.json`. Stop on a second copy, a workspace left on another minor, or a non-target copy.
- Do not use overrides, forced resolutions, or peer overrides to make the graph appear correct.
- Type packages follow published compatibility with the target runtime, not matching runtime patch numbers. Verify
  `@types/react` and `@types/react-dom` install and typecheck with the project's TypeScript configuration; do not force
  old types to match a runtime patch.
- Scope the dependency change to one workspace or to every workspace that shares the React copy. Keep package-manager
  workspace resolution aligned.

## Tooling constraints

- The verified React 19.3 inventory has no dedicated tooling-owned change ID, but the tooling boundary still applies.
  Existing compiler, ESLint, test, and build tools must install, parse, and build against the target before the runtime
  hop proceeds.
- Change companion tooling during the hop only when the existing tool cannot install, parse, or build against target and
  the change is required to pass. Move a required upgrade that brings unrelated diagnostics to a separate prerequisite
  task.
- React Compiler upgrades, optional lint-rule adoption, package-manager changes, and build modernization stay out of the
  runtime hop. Use a compatibility preset only when required, not as a permanent diagnostic suppress.
- Track new diagnostics with their owner; do not hide them with lint disables, snapshot rewrites, skipped tests, or
  loosened strict TypeScript. Diagnose failures from command output and re-run the full verification floor after a
  required tooling change.

## Sources

- [React 19.3 release post](https://react.dev/blog/2026/09/09/react-19-3) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [`useActionState` reference](https://react.dev/reference/react/useActionState) (accessed 2026-12-31).
