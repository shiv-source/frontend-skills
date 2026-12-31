# React 18.3 → 19.0 Coverage

**Version:** React 18.3.x → 19.0.x.

## Read this when

- You are deciding scope for the step, auditing that every notable 19.0 change is classified, or closing out the step
  with one disposition per change ID.

## Change ownership and disposition

At closeout assign every row one disposition: not applicable with a reason, required and done, verified, or deliberately
deferred. This list records the canonical owner and step treatment; it does not restate fix instructions.

- **R19.0-01** (deprecations-and-removals): Required when legacy React APIs, removed `react-is` helpers, or UMD builds
  are present.
- **R19.0-02** (deprecations-and-removals): Required when legacy React DOM client or server APIs are present.
- **R19.0-03** (deprecations-and-removals): Review new deprecation warnings; hand off non-blocking migrations.
- **R19.0-04** (runtime-compatibility): Verify render-error reporting and root callbacks.
- **R19.0-05** (runtime-compatibility): Verify ref callback cleanup and TS return rules.
- **R19.0-06** (runtime-compatibility): Verify StrictMode double render/ref behavior.
- **R19.0-07** (runtime-compatibility): Verify Suspense pre-warming, hydration diffs, extension tolerance.
- **R19.0-08** (tooling-and-types): Required modern JSX transform check.
- **R19.0-09** (tooling-and-types): Required TypeScript breaking-change fixes.
- **R19.0-10** (security): Required URL/error-info/SSR/data-boundary security checks.
- **R19.0-11** (checklist): Required 18.3.1 warning and `act` baseline preflight.
- **R19.0-12** (new-features): Deferred React/RSC feature adoption; do not adopt.
- **R19.0-13** (new-features): Deferred React DOM/static feature adoption; do not adopt.
- **R19.0-14** (security): Required when Server Components/Server Functions are present.
- **R19.0-15** (security): Required when Server Functions use FormData or RSC transport applies.

## Deferred features

R19.0-12 covers Actions/async transitions, form `action`/`formAction`, `requestFormReset`, `useActionState`,
`useOptimistic`, `useFormStatus`, `use`, `useDeferredValue` initialValue, Context provider shorthand, ref-as-prop
adoption, and RSC/Server Functions. R19.0-13 covers document metadata, stylesheet precedence, async scripts, resource
preloading APIs, custom elements, and static prerender APIs. Recognize these only to defer them; adoption guidance
belongs to the `react` skill after the step.

## Explicit non-goals

Do not include React 18.2 or earlier, React 19.0 → 19.1 or later, framework upgrades, React Native/Expo/non-DOM
renderers, feature adoption, optional compiler or lint-rule adoption, unrelated bug fixes, build/package-manager
modernization, or consumer tracking files in this step.

## Sources

- [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [React 19.0.9 release](https://github.com/react/react/releases/tag/v19.0.9) (accessed 2026-12-31).
