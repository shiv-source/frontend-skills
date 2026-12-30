# React Compiler and Rules-of-React Lint

**Version:** React 19.3.1, React Compiler 1.0.0 (`babel-plugin-react-compiler`), `eslint-plugin-react-hooks` 7.1.1,
TypeScript 7.1.2.

## Read this when

- Configuring React Compiler, choosing manual `useMemo`/`useCallback`/`React.memo`, or debugging skips.
- Setting up `eslint-plugin-react-hooks` flat config and fixing Rules-of-React violations.

## React Compiler 1.0

React Compiler is a build-time Babel plugin (`babel-plugin-react-compiler` 1.0.0). It inserts memoization automatically,
reducing the need for manual `useMemo`, `useCallback`, and `React.memo`. It is not part of the React runtime and is not
enabled by default.

- Correctness depends on pure components and the Rules of React. Fix rule violations instead of disabling diagnostics.
- Do not assume compilation: if a component is skipped (unsupported syntax, rule violation, or excluded source), it runs
  uncompiled and still must be correct.
- The compiler targets React 17, 18, or 19. Set `target: '19'` for current React 19 projects; verify the target against
  the installed React major.
- Next.js configures compiler support through its own framework option and remains an explicit opt-in; see the `nextjs`
  skill for framework setup. This reference owns compiler options and diagnostics.

### Configuration options

| Option            | Purpose                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------- |
| `target`          | React major runtime target (`'17'`, `'18'`, `'19'`)                                       |
| `compilationMode` | `'infer'` (default), `'annotation'` (`'use memo'`), `'syntax'`, or `'all'`                |
| `gating`          | External function that decides whether to use compiled code at runtime                    |
| `panicThreshold`  | Bail-out behavior: `'none'` (default; production), `'critical_errors'`, or `'all_errors'` |
| `logger`          | Callback receiving compile events, skips, errors, and timing                              |
| `sources`         | Include or exclude files from compilation                                                 |
| `dynamicGating`   | Gate compilation through an external module evaluated at build time                       |

```js
// babel.config.mjs
export default {
  plugins: [
    [
      'babel-plugin-react-compiler',
      {
        target: '19',
        compilationMode: 'infer',
        panicThreshold: 'none',
        logger: {
          logEvent(filename, event) {
            if (event.kind === 'CompileSkip' || event.kind === 'CompileError') {
              console.warn('[react-compiler]', filename, event)
            }
          },
        },
      },
    ],
  ],
}
```

Use `panicThreshold: 'none'` (default) in production. Stricter thresholds are temporary development debugging aids; gate
them to development (for example `panicThreshold: process.env.NODE_ENV === 'development' ? 'critical_errors' : 'none'`)
because build failures prevent shipping.

### Directives and incremental adoption

- `'use memo'` at the top of a function tells the compiler to compile it when `compilationMode` is `'annotation'`. Use
  annotation mode for gradual adoption in large codebases.
- `'use no memo'` opts a function out. Use it only as a temporary migration escape hatch with a tracked reason; remove
  it once the unsupported pattern is fixed.
- `gating` lets you roll out compiled bundles behind a runtime flag. The gating function must be stable and available in
  both build and runtime environments.
- `logger` is the primary way to find skipped or failed compilations; inspect `CompileSkip` and `CompileError` events
  instead of guessing which components compiled.

```tsx
export function MemberList({ members }: { members: readonly string[] }) {
  'use memo'
  return (
    <ul>
      {members.map((member) => (
        <li key={member}>{member}</li>
      ))}
    </ul>
  )
}
```

### Manual memoization policy

Only keep manual memoization when one of these is true:

1. You have measured a render problem that the compiler does not solve (for example an uncompiled component).
2. Referential stability is required by a non-React consumer (a charting library, observer, or memoized child outside
   React).
3. The compiler is known to skip the component and profiling confirms the cost.

Otherwise remove blanket `useMemo`/`useCallback` wrappers. `useMemo` for correctness inside a component is still
appropriate when an expensive value must not be recomputed for non-performance reasons.

```tsx
// components/chart/Chart.tsx
import { useMemo } from 'react'
import { ChartCanvas } from '../chart-canvas/ChartCanvas'

interface Series {
  points: readonly number[]
}

export function Chart({ series }: { series: Series }) {
  // Justified: the charting library compares the points array by reference.
  const points = useMemo(() => [...series.points], [series.points])
  return <ChartCanvas points={points} />
}
```

```tsx
// components/chart-canvas/ChartCanvas.tsx
export function ChartCanvas({ points }: { points: readonly number[] }) {
  return <canvas data-points={points.length} />
}
```

## ESLint: `eslint-plugin-react-hooks` 7.1.1

Use the plugin's flat config. It includes Rules of Hooks plus compiler-powered Rules of React rules such as `purity`,
`immutability`, `refs`, `set-state-in-effect`, `preserve-manual-memoization`, and `no-deriving-state-in-effects`. Fix
reports rather than disabling rules; a lint failure usually indicates a real render-purity or cleanup bug.

```js
// eslint.config.mjs
import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

export default defineConfig(js.configs.recommended, tseslint.configs.recommended, reactHooks.configs.flat.recommended, {
  rules: {
    'react-hooks/exhaustive-deps': 'error',
  },
})
```

- Install `typescript-eslint` alongside ESLint so TypeScript/TSX files parse with the TypeScript-aware parser; ESLint's
  default parser cannot parse TS/TSX. Check `typescript-eslint`'s peer ranges against the installed TypeScript and
  ESLint majors before upgrading — published peer ranges can lag the newest majors.
- `typescript-eslint` 8.79.0 declares `typescript: >=4.8.4 <6.1.0` and throws under TypeScript 7.1.2. On a TS 7.1.2
  project, run lint with TypeScript 6.0.3 (or a TS 7-compatible parser once published) while app typechecking stays on
  7.1.2. Verified: ESLint 10.17.0, `@eslint/js` 10.0.1, `eslint-plugin-react-hooks` 7.1.1, `typescript-eslint` 8.79.0,
  TypeScript 6.0.3. Keep `eslint-plugin-react-hooks` current (7.1.1) so rule names and configs match React docs.
- Do not run tests or type checks with lint rules disabled to make examples pass. If a third-party API triggers a false
  positive, add a narrow suppression with a comment explaining the invariant.
- `recommended-latest` tracks the newest rules; `recommended` is the stable preset. Prefer `configs.flat.recommended`
  unless the project intentionally opts into the latest rule set.

## Validation

- Run `npx tsc --noEmit` and `npx eslint .`; both must pass without adding suppressions.
- Inspect compiler `logger` output in a build; record skipped components and why they are acceptable.
- Test compiled behavior (render output, effects, memoized props) in development and production builds.
- Compare bundle output and behavior before and after option changes; never assume a performance win.

## Antipatterns

- Assuming the compiler is enabled because React 19 is installed.
- Adding `useMemo`/`useCallback` everywhere when the compiler already memoizes.
- Adding `'use no memo'` or disabling `react-hooks` rules to silence a real Rules-of-React violation.
- Relying on compiler memoization for correctness; mutation and referential requirements still matter.
- Configuring `target` for a React major that differs from the installed runtime.

## Sources

- [React Compiler](https://react.dev/learn/react-compiler) and
  [React Compiler configuration](https://react.dev/reference/react-compiler/configuration) (accessed 2026-12-30).
- [React Compiler panicThreshold](https://react.dev/reference/react-compiler/panicThreshold) (accessed 2026-12-30).
- [ESLint plugin react-hooks](https://react.dev/reference/eslint-plugin-react-hooks) and
  [eslint-plugin-react-hooks on npm](https://www.npmjs.com/package/eslint-plugin-react-hooks) (accessed 2026-12-30).
- [babel-plugin-react-compiler on npm](https://www.npmjs.com/package/babel-plugin-react-compiler) (accessed 2026-12-30).
- [React 19.2 release notes](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-30).
