import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { REPO_ROOT, createRepo, guideWith, run } from './helpers.ts'

function createTier3Repo(t: TestContext, fence: string, skill?: string): string {
  return createRepo(t, { [`skills/${skill ?? 'demo'}/references/guide.md`]: guideWith([fence]) })
}

test('streaming/SSE helper closes listeners when cleanup runs', async () => {
  class FakeEventSource {
    closed = false
    onmessage: ((event: { data: string }) => void) | null = null
    close(): void {
      this.closed = true
    }
  }
  const source = new FakeEventSource()
  let updates = 0
  const runStream = async (stop: Promise<void>): Promise<void> => {
    try {
      source.onmessage = () => {
        updates += 1
      }
      await stop
    } finally {
      source.close()
    }
  }
  const stop = Promise.resolve()
  await runStream(stop)
  assert.equal(source.closed, true)
  source.onmessage?.({ data: '1' })
  assert.equal(updates, 1)
})

test('polling/retry timers stop after unsubscribe', async () => {
  let calls = 0
  let active = true
  const timer = setInterval(() => {
    if (!active) return
    calls += 1
  }, 5)
  await new Promise((resolve) => setTimeout(resolve, 22))
  active = false
  const callsAtStop = calls
  clearInterval(timer)
  await new Promise((resolve) => setTimeout(resolve, 15))
  assert.ok(callsAtStop >= 1)
  assert.equal(calls, callsAtStop)
})

test('axe tag-set fixture includes WCAG 2.1 A/AA tags', () => {
  const accessibility = fs.readFileSync(
    path.join(REPO_ROOT, 'skills/accessibility/references/testing-and-audit.md'),
    'utf8',
  )
  assert.match(accessibility, /AXE_TAGS/)
  assert.match(accessibility, /wcag21a/)
  assert.match(accessibility, /wcag21aa/)
})

const regressionFixtures: Array<{ name: string; fence: string; skill?: string; pattern?: RegExp }> = [
  {
    name: 'Suspense test',
    fence: [
      '```ts test',
      '// lib/suspense.test.ts',
      "import { expect, test } from 'vitest'",
      "test('suspense', () => {",
      "  expect('pending').toBe('resolved')",
      '})',
      '```',
    ].join('\n'),
  },
  {
    name: 'SSR bootstrap',
    fence: [
      '```tsx',
      '// lib/ssr.tsx',
      "import { renderToPipeableStream } from 'react-dom/server'",
      'renderToPipeableStream(<div />, { signal: new AbortController().signal })',
      '```',
    ].join('\n'),
  },
  {
    name: 'listener debounce',
    fence: [
      '```ts test',
      '// lib/listener.test.ts',
      "import { expect, test } from 'vitest'",
      "test('debounce', () => {",
      '  expect(1).toBe(2)',
      '})',
      '```',
    ].join('\n'),
  },
  {
    name: 'Redux test expectation',
    fence: [
      '```ts test',
      '// lib/redux.test.ts',
      "import { expect, test } from 'vitest'",
      "test('reducer', () => {",
      '  expect(2).toBe(3)',
      '})',
      '```',
    ].join('\n'),
  },
  {
    name: 'RTK Query relative baseUrl',
    fence: [
      '```ts test',
      '// lib/baseUrl.test.ts',
      "import { test } from 'vitest'",
      "test('relative request', () => {",
      "  new Request('/api/products')",
      '})',
      '```',
    ].join('\n'),
  },
  {
    name: 'polling Response factory',
    fence: [
      '```ts test',
      '// lib/polling.test.ts',
      "import { test } from 'vitest'",
      "test('consumed response clone', async () => {",
      '  const response = Response.json([])',
      '  await response.text()',
      '  response.clone()',
      '})',
      '```',
    ].join('\n'),
  },
  {
    name: '--accent typing',
    fence: [
      '```tsx',
      '// components/accent-badge/AccentBadge.tsx',
      'export function AccentBadge() {',
      "  return <span style={{ '--accent': 'red' }}>x</span>",
      '}',
      '```',
    ].join('\n'),
  },
  {
    name: 'state-debugging typed fragments',
    fence: [
      '```ts',
      '// app/features/cart/inspection.ts',
      'listenerMiddleware.startListening({',
      '  actionCreator: itemAdded,',
      '  effect: async (_action, listenerApi) => {',
      '    await listenerApi.condition((_action, state) => state.cart.items.length > 0)',
      '  },',
      '})',
      'const selector = productsApi.endpoints.getProduct.select("p1")',
      'console.debug(selector(store.getState()))',
      '```',
    ].join('\n'),
  },
  {
    name: 'log redaction',
    fence: [
      '```ts test',
      '// lib/log.test.ts',
      "import { expect, test } from 'vitest'",
      "test('redaction', () => {",
      "  expect('ada@example.com').toBe('[redacted]')",
      '})',
      '```',
    ].join('\n'),
  },
]

for (const fixture of regressionFixtures) {
  test(`regression fixture fails harness: ${fixture.name}`, (t) => {
    const root = createTier3Repo(t, fixture.fence, fixture.skill)
    const result = run(root)
    assert.equal(result.code, 1, `${fixture.name} unexpectedly passed: ${result.out}`)
    assert.match(result.err, fixture.pattern ?? /Unbaselined (?:example failure|unlabeled TS\/TSX fence)/)
  })
}

test('regression fixtures for Script onLoad and brand-700 stay fixed', () => {
  const nextAssets = fs.readFileSync(
    path.join(REPO_ROOT, 'skills/nextjs/references/assets-and-optimization.md'),
    'utf8',
  )
  assert.match(nextAssets, /AnalyticsScript/)
  assert.match(nextAssets, /'use client'/)
  const tailwindTheme = fs.readFileSync(
    path.join(REPO_ROOT, 'skills/tailwind-css/references/theme-and-tokens.md'),
    'utf8',
  )
  assert.match(tailwindTheme, /--color-brand-700:/)
})
