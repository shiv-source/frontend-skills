# React 18.3 → 19.0 Tooling and Types

**Version:** React 18.3.x → 19.0.x.

## Read this when

- A JSX transform, TypeScript, package resolution, lockfile, workspace, compiler, lint, test, or build diagnostic
  appears during `R19.0-08` or `R19.0-09`.

## Package and type resolution

- Confirm every affected workspace resolves `react` and `react-dom` at the selected target patch and the lockfile
  matches `package.json`. Stop on a second copy, a workspace left on another major/minor, or a non-target copy.
- Do not use overrides, forced resolutions, peer overrides, `--force`, or `--legacy-peer-deps` to make the graph appear
  correct. Audit third-party React peer dependencies and internals users; stop if a library lacks target support.
- Type packages use the matching React minor line (`19.0.x`), not the runtime patch number: latest compatible
  `@types/react`/`@types/react-dom`, peer dependency alignment, and minimum TypeScript support (19.0 needs TS 5.1).
  Upgrade TypeScript as a prerequisite if needed; never use types from a later minor.
- React 19 requires the modern JSX transform. If the bundle contains an outdated transform, React warns: “Your app (or
  one of its dependencies) is using an outdated JSX transform. Update to the modern JSX transform…” Update the compiler
  or Babel configuration to the automatic runtime and verify build/typecheck before proceeding.
- Official codemods (review every diff from a clean tree): `npx codemod@latest react/19/migration-recipe` (no TS
  changes; includes `useFormState` → `useActionState`) and `npx types-react-codemod@latest preset-19 ./path-to-app`.
- `R19.0-09`: removed deprecated type aliases, ref callbacks may return only cleanup functions, `useRef` requires an
  argument, `MutableRefObject` → `RefObject`, `ReactElement` props default unknown, scoped `React.JSX`, and `useReducer`
  changes. Apply codemods/narrow fixes; pass strict `tsc --noEmit` without `any`/suppressions.

## Tooling constraints

- Existing compiler, ESLint, test, and build tools must install, parse, and build against the target. Change companion
  tooling during the step only when the existing tool cannot do so and the change is required to pass.
- Move required tool upgrades that bring unrelated diagnostics to a separate prerequisite. React Compiler upgrades,
  optional lint-rule adoption, package-manager changes, and build modernization stay out of the runtime step.
- Do not suppress new diagnostics with lint disables, snapshot rewrites, skipped tests, or loosened strict TypeScript.
  Diagnose failures from command output and re-run the full verification floor after a required tooling change.

## Sources

- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
