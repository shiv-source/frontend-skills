import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { TestContext } from 'node:test'
import { fileURLToPath } from 'node:url'
import { sha256Short } from '../../shared/examples.ts'
import { runVerifyExamples } from '../cli.ts'

export const REPO_ROOT = fileURLToPath(new URL('../../..', import.meta.url))
export const REPO_DEPS_NODE_MODULES = fileURLToPath(new URL('../deps/node_modules', import.meta.url))

export function createDepsWorkspace(root: string): void {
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

export function createRepo(t: TestContext, files: Record<string, string>): string {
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

export function run(root: string, argv: string[] = []): { code: number; out: string; err: string } {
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

export function guideWith(fences: string[]): string {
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

export const DEMO_FENCES = [
  '```ts\n// lib/add.ts\nexport function add(a: number, b: number): number {\n  return a + b\n}\n```',
  "```ts\n// lib/total.ts\nimport { add } from './add'\nexport const total: number = add(1, 2)\n```",
  "```ts\n// lib/broken.ts\nimport { missing } from './missing'\nexport const value = missing\n```",
  '```ts\nconst broken: = ;\n```',
  '```ts fragment\nconst broken: = ;\n```',
  '```ts anti-pattern\nconst bad: any = 1\n```',
  '```ts migration\nconst legacy = "next lint"\n```',
  '```text\nnot compiled\n```',
]

export const BROKEN_BODY = "import { missing } from './missing'\nexport const value = missing"

export function demoBaseline(): Record<string, unknown> {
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
