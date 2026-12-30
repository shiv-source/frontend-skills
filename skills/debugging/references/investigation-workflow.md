# Investigation Workflow

**Version:** Cross-framework debugging method; current browser/framework diagnostic baselines.

## Read this when

- Starting any bug investigation, reproducing an intermittent issue, or deciding what to change next.
- Deciding whether a fix is verified and how to prevent recurrence.

## Evidence-first loop

1. **State expected vs actual behavior** in one sentence. Capture exact error text, stack trace, URL/route, build mode
   (dev/prod), browser/OS, and environment.
2. **Reproduce reliably.** Find the smallest route, component, action, or request that fails. Note whether it happens on
   initial load, hydration, build, client navigation, interaction, or only after cache reuse.
3. **Collect evidence before editing.** Console/network traces, source maps, React DevTools, Next.js DevTools/MCP, Redux
   DevTools, performance traces, heap snapshots. Save artifacts before changing code.
4. **Isolate the boundary.** Determine whether the failure belongs to server render, client hydration, event handling,
   data fetching, a cache layer, state management, styling, or a third-party script. Check which layer owns the expected
   behavior (see owning skill).
5. **Form one falsifiable hypothesis** and change one variable at a time. Avoid shotgun edits that make causality
   unknowable.
6. **Fix the owning layer.** Do not silence a warning, disable a check, or mask a hydration mismatch with
   `suppressHydrationWarning` without understanding the cause.
7. **Verify with a regression test and a production build.** Re-run the original reproduction, check for new
   warnings/errors, and confirm no checks were disabled.

```mermaid
flowchart TD
  A[State expected vs actual] --> B[Reproduce deterministically]
  B --> C[Collect evidence]
  C --> D[Isolate failing boundary]
  D --> E[One falsifiable hypothesis]
  E --> F[Change one variable in owning layer]
  F --> G[Re-run reproduction and regression test]
  G -->|still fails| C
  G -->|passes| H[Verify production build and no new warnings]
```

## Reproduction checklist

- What is the smallest URL/component/action/request that reproduces it?
- Does it happen in development with Strict Mode (expected double Effects) or only production?
- Does it depend on device/browser/network throttling, locale/timezone, auth/session, or cached data?
- Is it deterministic, timing-dependent, or data-dependent? Capture the exact input/data shape (sanitized).
- If intermittent, lower noise: disable unrelated extensions, use a clean browser profile, throttle/record traces, and
  log structured context without side effects that change timing.

## Boundary isolation

Use binary search and evidence, not guesses:

- SSR vs client: compare server-rendered HTML with first client render; follow the end-to-end hydration debugging
  workflow in the React debugging reference (dev JSX diff, first divergent node, App Router overlay/`get_errors`, then
  fixes and Strict Mode/production verification).
- Server vs client boundary (Next.js): check `'use client'`/`'use server'`, serializable props, server-only imports, and
  RSC payload errors.
- Data vs render: inspect network responses/cache state separately from component rendering; mock at the network
  boundary to see if the failure persists.
- State vs component: compare Redux/RTK Query action log and cache state with component props/hooks.
- CSS vs JavaScript: toggle styles/layers in DevTools to see whether layout/style issues come from generated CSS.
- Third party vs app code: disable/defer third-party scripts or use a clean profile to confirm.

## Hypotheses and changes

- Write the hypothesis as a prediction ("if X is the cause, then disabling Y will make the error disappear in one run").
  Test it with the smallest change possible.
- Change one variable at a time; keep a log of what was tried and the observed result.
- Prefer temporary diagnostic instrumentation (breakpoint, Performance mark, structured log) over permanent code
  changes; remove instrumentation before committing.
- Do not `console.log` inside render on a hot path in a way that alters timing; use breakpoints/DevTools/ performance
  traces.

## Fix verification and regression tests

- Add a test that fails before the fix and passes after: unit test for logic/reducer/selector, component test for
  rendered behavior, or end-to-end test for navigation/hydration/cache flows.
- Re-run the original reproduction exactly (same route/data/build mode) and confirm expected behavior.
- Re-check console for warnings/errors and verify Strict Mode, lint, type checks, serialization checks, and hydration
  warnings remain enabled.
- Verify production build/caching when the bug involved production-only behavior.
- Document root cause, evidence, fix, and test in the commit/issue; redact secrets/PII.

## Bisect, flags, experiment log, and flake triage

- For regressions with a known-good commit, use `git bisect start`, mark `git bisect good/bad`, and automate with
  `git bisect run <script>` (script exits 0 = good, 1 = bad, 125 = skip; avoid scripts that depend on external network
  or dirty state). Record the first bad commit and the exact command.
- Prefer feature flags/kill switches to isolate suspected code paths without rebuilding; log flag state with the
  experiment. Maintain a short experiment log (hypothesis, change, timestamp, observed result) and an incident timeline
  (when detected, actions, deploy IDs) for production issues.
- For flaky tests: reproduce repeatedly (`vitest --repeat`/loop with seed, or Playwright `--repeat-each`), isolate
  shared state/timers/network/animations, use fake timers or deterministic waits, and fix the race instead of adding
  sleeps. Quarantine only with an owner and ticket.
- Evidence artifacts: sanitized trace/HAR, heap snapshots, Redux export, source-mapped stack, request IDs, commit/deploy
  range, and before/after reproduction logs. Redact secrets/PII before sharing.

Regression tests should fail before the fix and pass after:

```ts
// tests/regression.test.ts
import { expect, test } from 'vitest'

export function normalizeQuery(value: string): string {
  return value.trim().toLowerCase()
}

test('regression: query normalization preserves trimmed lowercase input', () => {
  expect(normalizeQuery('  MuG ')).toBe('mug')
})
```

```ts
// tests/navigation.test.ts
import { expect, test } from '@playwright/test'
import { instant } from '@next/playwright'

test('regression: dashboard link keeps instant shell', async ({ page, baseURL }) => {
  await page.goto('/')
  await instant(
    page,
    async () => {
      await page.getByRole('link', { name: 'Dashboard' }).click()
      await page.waitForURL((url) => url.pathname === '/dashboard')
    },
    { baseURL },
  )
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
})
```

## Anti-patterns

- Shotgun edits without a reproduction or hypothesis.
- Treating warnings as noise and suppressing them (`@ts-ignore`, disabled lint, `suppressHydrationWarning`).
- Disabling Strict Mode, serializability checks, or error boundaries to hide symptoms.
- Concluding "it only happens in dev" without checking Strict Mode causes and production builds.
- Changing multiple variables at once and attributing the result to one.
- Declaring a fix complete without re-running the original scenario and a test.
- Logging secrets, cookies, tokens, or PII while investigating.

## Validation

- The reproduction is scripted or recorded before/after the fix.
- The regression test fails on the old code and passes on the new code.
- Original scenario, production build, and console warnings are re-checked.
- Investigation notes include evidence, root cause, and the one-variable rationale.

## Sources

- [Chrome DevTools debugging JavaScript](https://developer.chrome.com/docs/devtools/javascript) (accessed 2026-12-30).
- [React Developer Tools](https://react.dev/learn/react-developer-tools) (accessed 2026-12-30).
- [Next.js debugging and DevTools guides](https://nextjs.org/docs/app/guides/debugging) (accessed 2026-12-30).
- [Redux DevTools releases](https://github.com/reduxjs/redux-devtools/releases) (accessed 2026-12-30).
