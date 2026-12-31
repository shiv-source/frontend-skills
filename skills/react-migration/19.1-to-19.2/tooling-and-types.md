# React 19.1 → 19.2 Tooling and Types

**Version:** React 19.1.x → 19.2.x.

## Read this when

- A package resolution, lockfile, workspace, type-package, compiler, lint, test, or build diagnostic appears during
  `R19.2-05`.

## Package and type resolution

- Confirm every affected workspace resolves `react` and `react-dom` at the selected target patch and the lockfile
  matches `package.json`. Stop on a second copy, a workspace left on another minor, or a non-target copy.
- Do not use overrides, forced resolutions, peer overrides, `--force`, or `--legacy-peer-deps` to make the graph appear
  correct. Audit third-party React peer dependencies and internals users; stop if a library lacks target support.
- Type packages use the matching React minor line (`19.2.x`), not the runtime patch number: latest compatible
  `@types/react`/`@types/react-dom`, peer dependency alignment, and minimum TypeScript support (19.2 needs TS 5.6).
  Upgrade TypeScript as a prerequisite if needed; never use types from a later minor.
- Scope the dependency change to one workspace or to every workspace that shares the React copy. Keep pnpm/npm/yarn
  workspace resolution aligned.

## Tooling constraints

- Existing compiler, ESLint, test, and build tools must install, parse, and build against the target. Change companion
  tooling during the step only when the existing tool cannot do so and the change is required to pass.
- A required tool upgrade that brings unrelated diagnostics is a separate prerequisite task. React Compiler upgrades,
  optional lint-rule adoption, package-manager changes, and build modernization stay out of the runtime step.
- `R19.2-05`: `eslint-plugin-react-hooks` v6 makes flat config the `recommended` default and adds opt-in compiler rules;
  `recommended-legacy` remains for legacy configs. Use a legacy preset only when required for compatibility, not as a
  permanent diagnostic suppress. Keep new compiler/lint rule adoption separate. For RSC packages, 19.2.2 moves
  `react-server-dom-webpack/*.unbundled` to private `react-server-dom-unbundled`; check resolution only when the project
  uses RSC and stop if a dependency relies on the old private path instead of adopting bundler changes.
- Track new diagnostics with their owner; do not hide them with lint disables, snapshot rewrites, skipped tests, or
  loosened strict TypeScript. Diagnose failures from command output and re-run the full verification floor after a
  required tooling change.

## Sources

- [React 19.2 release post](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [eslint-plugin-react-hooks package](https://www.npmjs.com/package/eslint-plugin-react-hooks) (accessed 2026-12-31).
