# Testing and Tooling

**Version:** Next.js 16.5.3 (App Router), Vitest 5.1.x, Playwright 1.66.x, TypeScript 7.1.2 (strict).

## Read this when

- Setting up Vitest/Testing Library, Playwright, or `@next/playwright` `instant()` tests.
- Configuring typed routes, TypeScript 7 build checking, React Compiler, bundle analysis, or `useReportWebVitals`.

## Unit and component tests

- Use Vitest (or Jest) with `@testing-library/react` and `user-event` for Client Components and hooks. For async Server
  Components, test at the boundaries the framework supports; do not mock away RSC/network behavior you claim to verify.
- Run component tests under `StrictMode` to surface Effect cleanup bugs.
- Mock server modules/actions at module boundaries and restore mocks after each test.
- Next.js's Vitest guide covers the supported setup; keep `next/router` out of App Router tests and use
  `next/navigation` mocks where router hooks are needed.
- Test Client Components/forms that call Server Actions by mocking the action module boundary; test the real Server
  Action/RSC/cache boundary in Playwright or integration tests instead of mocking away the behavior under test.

```tsx
// components/counter/Counter.tsx
'use client'

import { useState } from 'react'

export function Counter() {
  const [count, setCount] = useState(0)
  return (
    <div>
      <p>Count: {count}</p>
      <button type="button" onClick={() => setCount((value) => value + 1)}>
        Increment
      </button>
    </div>
  )
}
```

```tsx
// components/counter/Counter.test.tsx
import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { Counter } from './Counter'

test('increments the counter', async () => {
  const user = userEvent.setup()
  render(<Counter />)
  await user.click(screen.getByRole('button', { name: /increment/i }))
  // Assert rendered text directly; getByText already fails when the node is absent.
  expect(screen.getByText('Count: 1').textContent).toBe('Count: 1')
})
```

## End-to-end and instant navigation tests

- Use Playwright for real browser flows: routing, Server Actions, auth redirects, streaming, cache invalidation, and
  hydration.
- With Cache Components, `@next/playwright`'s `instant()` helper (experimental) pauses dynamic streaming to assert what
  is visible immediately after a load or client navigation. It works in `next dev` and, with
  `experimental.exposeTestingApiInProductionBuild` enabled, in `next build`/`next start`.
- Wait for the destination URL before asserting destination UI. Use `getByRole`, which excludes hidden
  `<Activity>`-preserved pages by default.
- Prefetching is disabled in development; judge prefetch behavior in a production build with `instant()` or the
  Navigation Inspector.

```ts
// tests/dashboard.test.ts
import { expect, test } from '@playwright/test'
import { instant } from '@next/playwright'

test('shows the dashboard shell immediately', async ({ page, baseURL }) => {
  await page.goto('/')
  await instant(
    page,
    async () => {
      await page.getByRole('link', { name: 'Dashboard' }).click()
      await page.waitForURL((url) => url.pathname === '/dashboard')
      await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
    },
    { baseURL },
  )
  await expect(page.getByText('Recent activity')).toBeVisible()
})
```

## TypeScript and typed routes

- Next.js uses the project-local `tsc` CLI by default for `next build` (TypeScript 7 supported). Setting
  `experimental.useTypeScriptCli: false` selects the JavaScript compiler API; verify both paths when changing tooling.
- Enable `typedRoutes: true` in `next.config.ts` for typed `Link` and router navigation; use `Route` casts (for example
  `const href = '/dashboard' as Route` with `import type { Route } from 'next'`) for non-literal hrefs only when
  necessary, including redirect targets. `next-env.d.ts` is managed/gitignored by Next.js — do not edit or commit it by
  hand; regenerate route types with `next typegen && npx tsc --noEmit` in CI.
- Use generated route helpers (`PageProps`, `LayoutProps`, `RouteContext`) after `next typegen`/`next dev`/
  `next build`. `typescript.tsconfigPath` selects an alternate tsconfig for build/editor parity.
- Keep the Next.js TypeScript plugin configured in `tsconfig.json` (`plugins: [{ name: 'next' }]`).

```json
{
  "compilerOptions": {
    "strict": true,
    "plugins": [{ "name": "next" }]
  }
}
```

## React Compiler and bundle tooling

- React Compiler is opt-in via `reactCompiler: true`; the Rust compiler path remains experimental. Detect the flag and
  consider compile-time cost before enabling.
- `next build --analyze` generates bundle analysis data during a production Turbopack build; `next analyze` analyzes
  bundle output without producing an artifact and supports snapshots/export (`next analyze export --snapshot`). Use them
  to find heavy client bundles and route-level regressions.
- Request Insights (`experimental.requestInsights`) and the dev overlay/MCP tools show where slow dev requests spend
  time; use `next-devtools-mcp` for agent-assisted diagnostics (labeled experimental tooling).
- Prefer version-matched docs bundled in `node_modules/next/dist/docs/` (Next.js 16.3+ writes an `AGENTS.md` block
  pointing agents there).

## Web Vitals handoff

`useReportWebVitals` from `next/web-vitals` reports LCP, INP, CLS, FCP, and TTFB to an analytics callback. Keep the
callback reference stable to avoid duplicate reports. Forward metrics to your RUM/analytics provider; thresholds,
field-first diagnosis, and budgets belong to the `web-performance` skill. `useReportWebVitals` is a Client Component
hook.

```tsx
// components/web-vitals-reporter/WebVitalsReporter.tsx
'use client'

import { useReportWebVitals } from 'next/web-vitals'

const report: Parameters<typeof useReportWebVitals>[0] = (metric) => {
  const body = JSON.stringify({
    name: metric.name,
    value: metric.value,
    id: metric.id,
    rating: metric.rating,
    navigationType: metric.navigationType,
  })
  // Prefer sendBeacon on unload; fall back to fetch keepalive.
  if (
    typeof navigator.sendBeacon === 'function' &&
    navigator.sendBeacon('/api/vitals', new Blob([body], { type: 'application/json' }))
  ) {
    return
  }
  void fetch('/api/vitals', {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body,
  })
}

export function WebVitalsReporter() {
  useReportWebVitals(report)
  return null
}
```

## Anti-patterns

- Importing `next/router` in App Router tests; use `next/navigation` hooks.
- Testing only mocked Server Components without verifying the real fetch/cache/action boundary.
- Using arbitrary `waitForTimeout` sleeps instead of locator waits and `instant()`.
- Editing `next-env.d.ts` or hand-writing `PageProps`/`RouteContext` duplicates.
- Judging prefetching or instant navigation from `next dev` clicks.
- Claiming performance wins from bundle analyzer output without runtime measurement.
- Using `experimental.useTypeScriptCli: false` or disabling `ignoreBuildErrors` to hide type failures.

## Validation

- Run `npm test` for unit/component tests and `npx playwright test` for E2E; run both against a production build where
  behavior differs (prefetch, prefetching, streaming).
- Run `next typegen`, `npx tsc --noEmit`, and `next build` with the intended TypeScript path.
- Use `next build --analyze`/`next analyze` to inspect bundle changes before merging.
- Confirm `instant()` assertions target the immediate UI and dynamic content is asserted after it returns.
- Verify `useReportWebVitals` reports once per metric and forwards to the real analytics endpoint.

## Sources

- [Next.js Vitest guide](https://nextjs.org/docs/app/guides/testing/vitest),
  [Playwright guide](https://nextjs.org/docs/app/guides/testing/playwright), and
  [testing overview](https://nextjs.org/docs/app/guides/testing) (accessed 2026-12-30).
- [Next.js TypeScript configuration](https://nextjs.org/docs/app/api-reference/config/typescript) and
  [`typedRoutes`](https://nextjs.org/docs/app/api-reference/config/next-config-js/typedRoutes) (accessed 2026-12-30).
- [Next.js CLI](https://nextjs.org/docs/app/api-reference/cli/next) and
  [`reactCompiler`](https://nextjs.org/docs/app/api-reference/config/next-config-js/reactCompiler) (accessed
  2026-12-30).
- [`useReportWebVitals`](https://nextjs.org/docs/app/api-reference/functions/use-report-web-vitals) and
  [Next.js 16.5 release notes](https://nextjs.org/blog/next-16-5) (accessed 2026-12-30).
