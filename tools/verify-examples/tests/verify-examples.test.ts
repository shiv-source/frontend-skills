import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { fileURLToPath } from 'node:url'
import { sha256Short } from '../../shared/examples.ts'
import { runVerifyExamples } from '../cli.ts'

const REPO_DEPS_NODE_MODULES = fileURLToPath(new URL('../deps/node_modules', import.meta.url))

function createDepsWorkspace(root: string): void {
  const depsDir = path.join(root, 'tools', 'verify-examples', 'deps')
  fs.mkdirSync(depsDir, { recursive: true })
  fs.symlinkSync(
    REPO_DEPS_NODE_MODULES,
    path.join(depsDir, 'node_modules'),
    process.platform === 'win32' ? 'junction' : 'dir',
  )
  fs.writeFileSync(
    path.join(depsDir, 'package.json'),
    JSON.stringify({ name: 'frontend-skills-example-deps', private: true, dependencies: { typescript: '7.1.2' } }),
  )
}

function createRepo(t: TestContext, files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-examples-test-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  createDepsWorkspace(root)
  for (const [relativePath, content] of Object.entries(files)) {
    const full = path.join(root, relativePath)
    fs.mkdirSync(path.dirname(full), { recursive: true })
    fs.writeFileSync(full, content)
  }
  return root
}

function run(root: string, argv: string[] = []): { code: number; out: string; err: string } {
  let out = ''
  let err = ''
  const code = runVerifyExamples(argv, {
    cwd: root,
    stdout: {
      write(chunk: string) {
        out += chunk
      },
    },
    stderr: {
      write(chunk: string) {
        err += chunk
      },
    },
  })
  return { code, out, err }
}

function guideWith(fences: string[]): string {
  return [
    '# Guide',
    '',
    '**Version:** Demo 1.0.1.',
    '',
    '## Read this when',
    '',
    '- Verifying examples.',
    '',
    '## Guidance',
    '',
    ...fences.flatMap((fence) => [fence, '']),
    '## Sources',
    '',
    '- [React docs](https://react.dev/docs) (accessed 2026-12-30).',
    '',
  ].join('\n')
}

const DEMO_FENCES = [
  '```ts\n// lib/add.ts\nexport function add(a: number, b: number): number {\n  return a + b\n}\n```',
  "```ts\n// lib/total.ts\nimport { add } from './add'\nexport const total: number = add(1, 2)\n```",
  "```ts\n// lib/broken.ts\nimport { missing } from './missing'\nexport const value = missing\n```",
  '```ts\nconst broken: = ;\n```',
  '```ts fragment\nconst broken: = ;\n```',
  '```ts anti-pattern\nconst bad: any = 1\n```',
  '```ts migration\nconst legacy = "next lint"\n```',
  '```text\nnot compiled\n```',
]

const BROKEN_BODY = "import { missing } from './missing'\nexport const value = missing"

function demoBaseline(): Record<string, unknown> {
  return {
    version: 1,
    unlabeledFences: [
      {
        file: 'skills/demo/references/guide.md',
        line: 1,
        info: 'ts',
        hash: sha256Short('const broken: = ;'),
      },
    ],
    deprecatedApiFences: [],
    exampleFailures: [
      {
        file: 'skills/demo/references/guide.md',
        line: 1,
        path: 'lib/broken.ts',
        hash: sha256Short(BROKEN_BODY),
        reason: 'TS2307',
      },
    ],
  }
}

test('verify-examples passes when known debt is baselined and reports it visibly', (t) => {
  const root = createRepo(t, {
    'skills/demo/references/guide.md': guideWith(DEMO_FENCES),
    'tools/verify-examples/verify-examples-baseline.json': JSON.stringify(demoBaseline(), null, 2),
  })
  const result = run(root)
  assert.equal(result.code, 0, `${result.err}\n${result.out}`)
  assert.match(result.out, /Baselined example failure: .*lib\/broken\.ts/)
  assert.match(
    result.out,
    /Known-failure baseline: 1 unlabeled fence\(s\), 0 deprecated-API fence\(s\), 1 example failure\(s\)/,
  )
  assert.match(result.out, /Verified \d+ example workspace\(s\) across 1 skill\(s\) with strict TypeScript 7\.1\.2/)
  assert.doesNotMatch(result.out, /lib\/add\.ts/)
})

test('verify-examples fails on unbaselined failures, unlabeled fences, and stale entries', (t) => {
  const root = createRepo(t, {
    'skills/demo/references/guide.md': guideWith(DEMO_FENCES),
  })
  const missingBaseline = run(root)
  assert.equal(missingBaseline.code, 1)
  assert.match(missingBaseline.err, /Unbaselined example failure: .*lib\/broken\.ts/)
  assert.match(missingBaseline.err, /Unbaselined unlabeled TS\/TSX fence: .*references\/guide\.md/)

  const stale = demoBaseline()
  stale.exampleFailures = [
    {
      file: 'skills/demo/references/guide.md',
      line: 1,
      path: 'lib/ghost.ts',
      hash: '000000000000',
      reason: 'stale',
    },
  ]
  fs.mkdirSync(path.join(root, 'tools', 'verify-examples'), { recursive: true })
  fs.writeFileSync(
    path.join(root, 'tools', 'verify-examples', 'verify-examples-baseline.json'),
    JSON.stringify(stale, null, 2),
  )
  const staleResult = run(root)
  assert.equal(staleResult.code, 1)
  assert.match(staleResult.err, /Stale baseline entry: example failure/)
  assert.match(staleResult.err, /tools\/verify-examples\/verify-examples-baseline\.json/)
  assert.match(staleResult.err, /Unbaselined example failure: .*lib\/broken\.ts/)
})

test('verify-examples --update-baseline records current debt and then passes', (t) => {
  const root = createRepo(t, {
    'skills/demo/references/guide.md': guideWith(DEMO_FENCES),
  })
  const update = run(root, ['--update-baseline'])
  assert.equal(update.code, 0, `${update.err}\n${update.out}`)
  const baseline = JSON.parse(
    fs.readFileSync(path.join(root, 'tools', 'verify-examples', 'verify-examples-baseline.json'), 'utf8'),
  ) as {
    unlabeledFences: unknown[]
    exampleFailures: Array<{ path: string; hash: string }>
  }
  assert.equal(baseline.unlabeledFences.length, 1)
  assert.equal(baseline.exampleFailures.length, 1)
  assert.equal(baseline.exampleFailures[0].path, 'lib/broken.ts')
  assert.equal(baseline.exampleFailures[0].hash, sha256Short(BROKEN_BODY))

  const verify = run(root)
  assert.equal(verify.code, 0, `${verify.err}\n${verify.out}`)
})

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
