import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRepo, guideWith, run } from './helpers.ts'

test('verify-examples resolves Next.js generated route types', (t) => {
  const root = createRepo(t, {
    'skills/nextjs/references/routing.md': guideWith([
      [
        '```tsx',
        '// app/layout.tsx',
        "import type { ReactNode } from 'react'",
        'export default function RootLayout({ children }: { children: ReactNode }) {',
        '  return (',
        '    <html lang="en">',
        '      <body>{children}</body>',
        '    </html>',
        '  )',
        '}',
        '```',
      ].join('\n'),
      [
        '```tsx',
        '// app/posts/[slug]/page.tsx',
        "export default async function PostPage({ params }: PageProps<'/posts/[slug]'>) {",
        '  const { slug } = await params',
        '  return <article>{slug}</article>',
        '}',
        '```',
      ].join('\n'),
    ]),
  })
  const result = run(root)
  assert.equal(result.code, 0, `${result.err}\n${result.out}`)
  assert.match(result.out, /across 1 skill/)
})

test('verify-examples runs ts test fences with Vitest', (t) => {
  const root = createRepo(t, {
    'skills/demo/references/guide.md': guideWith([
      [
        '```ts test',
        '// lib/pass.test.ts',
        "import { expect, test } from 'vitest'",
        "test('passes', () => {",
        '  expect(1 + 1).toBe(2)',
        '})',
        '```',
      ].join('\n'),
    ]),
  })
  const result = run(root)
  assert.equal(result.code, 0, `${result.err}\n${result.out}`)
  assert.match(result.out, /Verified \d+ example workspace\(s\)/)

  const failingRoot = createRepo(t, {
    'skills/demo/references/guide.md': guideWith([
      [
        '```ts test',
        '// lib/fail.test.ts',
        "import { expect, test } from 'vitest'",
        "test('fails', () => {",
        '  expect(1).toBe(2)',
        '})',
        '```',
      ].join('\n'),
    ]),
  })
  const failing = run(failingRoot)
  assert.equal(failing.code, 1)
  assert.match(failing.err, /Unbaselined example failure: .*lib\/fail\.test\.ts/)
})

test('verify-examples compiles the Tailwind fixture when the skill is present', (t) => {
  const root = createRepo(t, {
    'skills/tailwind-css/references/guide.md': guideWith([
      '```ts\n// lib/demo.ts\nexport const value: string = "ok"\n```',
    ]),
  })
  const result = run(root)
  assert.equal(result.code, 0, `${result.err}\n${result.out}`)
  assert.match(result.out, /Verified Tailwind 4\.3\.5 compile fixture/)
})
