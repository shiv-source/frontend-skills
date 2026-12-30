import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { sha256Short } from '../../shared/examples.ts'
import type { ExampleBaseline } from '../../shared/examples.ts'
import { validateSkillDir } from '../skill-validation.ts'
import { createTempRepo, defaultReference, defaultSkillMd, rulesFor, writeSkill } from './helpers.ts'

test('forbidden markers fail while legitimate placeholder prose passes', (t) => {
  const root = createTempRepo(t)
  const badDir = writeSkill(root, 'demo', {
    reference: defaultReference({ body: '## Guidance\n\nTODO: finish this.' }),
  })
  assert.ok(validateSkillDir(badDir).errors.some((error) => error.rule === 'forbidden-marker'))

  const goodDir = writeSkill(root, 'demo2', {
    skillMd: defaultSkillMd('demo2'),
    reference: defaultReference({
      body: '## Guidance\n\nDo not use placeholder text as a label. Render `<input placeholder="Name" />`.<div style={{ display: "flex" }} />',
    }),
  })
  assert.equal(
    validateSkillDir(goodDir).errors.some((error) => error.rule === 'forbidden-marker'),
    false,
  )
})

test('template markers still fail and multiline source access dates pass', (t) => {
  const root = createTempRepo(t)
  const badDir = writeSkill(root, 'demo', {
    reference: defaultReference({ body: '## Guidance\n\nReplace {{ user_name }} before running.' }),
  })
  assert.ok(validateSkillDir(badDir).errors.some((error) => error.rule === 'forbidden-marker'))

  const multiLineDate = defaultReference({
    sources: '## Sources\n\n- [React docs](https://react.dev/docs) (accessed\n  2026-12-30).',
  })
  const goodDir = writeSkill(root, 'demo2', { skillMd: defaultSkillMd('demo2'), reference: multiLineDate })
  assert.equal(
    validateSkillDir(goodDir).errors.some((error) => error.rule === 'sources'),
    false,
  )
})

test('TypeScript fences reject any and suppressions unless labeled', (t) => {
  const root = createTempRepo(t)
  const badDir = writeSkill(root, 'demo', {
    reference: defaultReference({
      body: '## Guidance\n\n```ts\nconst value: any = 1\nexport default value\n```',
    }),
  })
  const bad = validateSkillDir(badDir)
  assert.ok(bad.errors.some((error) => error.rule === 'typescript-safety'))

  const suppressDir = writeSkill(root, 'demo2', {
    skillMd: defaultSkillMd('demo2'),
    reference: defaultReference({
      body: '## Guidance\n\n```ts\n// @ts-ignore\nconst value: string = 1\n```',
    }),
  })
  const suppress = validateSkillDir(suppressDir)
  assert.ok(suppress.errors.some((error) => error.rule === 'typescript-safety'))

  const exemptDir = writeSkill(root, 'demo3', {
    skillMd: defaultSkillMd('demo3'),
    reference: defaultReference({
      body: '## Anti-patterns\n\n```ts anti-pattern\nconst value: any = 1\n```',
    }),
  })
  const exempt = validateSkillDir(exemptDir)
  assert.equal(
    exempt.errors.some((error) => error.rule === 'typescript-safety'),
    false,
  )
})

test('unbalanced code fences fail', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root, 'demo', {
    reference: defaultReference({ body: '## Guidance\n\n```ts\nconst value = 1' }),
  })
  assert.ok(rulesFor(validateSkillDir(dir)).has('code-fence'))
})

test('code fences require a language identifier', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root, 'demo', {
    reference: defaultReference({ body: '## Guidance\n\n```\nconst value = 1\n```' }),
  })
  const result = validateSkillDir(dir)
  assert.ok(result.errors.some((error) => /missing a language identifier/.test(error.message)))
})

test("'use server' modules only export async functions at runtime", (t) => {
  const root = createTempRepo(t)
  const badDir = writeSkill(root, 'demo', {
    reference: defaultReference({
      body: "## Guidance\n\n```ts\n'use server'\n\nexport const emptyState = { ok: false }\n\nexport async function save(): Promise<void> {}\n```",
    }),
  })
  assert.ok(validateSkillDir(badDir).errors.some((error) => error.rule === 'use-server-safety'))

  const goodDir = writeSkill(root, 'demo2', {
    skillMd: defaultSkillMd('demo2'),
    reference: defaultReference({
      body: "## Guidance\n\n```ts\n'use server'\n\nexport interface Result {\n  ok: boolean\n}\n\nexport async function save(): Promise<Result> {\n  return { ok: true }\n}\n```",
    }),
  })
  assert.equal(
    validateSkillDir(goodDir).errors.some((error) => error.rule === 'use-server-safety'),
    false,
  )
})

test('TS/TSX fences require path labels or fragment markers and valid naming', (t) => {
  const root = createTempRepo(t)
  const unlabeled = defaultReference({ body: '## Guidance\n\n```ts\nconst value = 1\n```' })
  const unlabeledErrors = validateSkillDir(writeSkill(root, 'demo', { reference: unlabeled })).errors
  assert.ok(unlabeledErrors.some((e) => e.rule === 'path-label' && /missing a leading path comment/.test(e.message)))

  const fragmented = defaultReference({ body: '## Guidance\n\n```ts fragment\nconst value = 1\n```' })
  assert.deepEqual(
    validateSkillDir(writeSkill(root, 'demo2', { skillMd: defaultSkillMd('demo2'), reference: fragmented })).errors,
    [],
  )

  const validNamed = defaultReference({
    body: [
      '## Guidance',
      '',
      '```tsx',
      '// components/button/Button.tsx',
      'export function Button() {',
      '  return <button type="button">Go</button>',
      '}',
      '// app/posts/_components/Banner.tsx',
      'export function Banner() {',
      '  return <aside>New</aside>',
      '}',
      '```',
      '',
      '```ts',
      '// hooks/useDebounce.ts',
      'export function useDebounce(value: string): string {',
      '  return value',
      '}',
      '```',
    ].join('\n'),
  })
  assert.deepEqual(
    validateSkillDir(writeSkill(root, 'demo3', { skillMd: defaultSkillMd('demo3'), reference: validNamed })).errors,
    [],
  )

  const namingCases: Array<[string, string]> = [
    ['components/Button/Button.tsx', 'export function Button() { return <button>Go</button> }'],
    ['components/button/button.tsx', 'export function Button() { return <button>Go</button> }'],
    ['components/button/Button.tsx', 'export function Other() { return <button>Go</button> }'],
    ['hooks/use-debounce.ts', 'export const value = 1'],
    ['lib/MyModule.ts', 'export const value = 1'],
  ]
  for (const [index, [examplePath, source]] of namingCases.entries()) {
    const name = `bad${index + 1}`
    const language = examplePath.endsWith('.tsx') ? 'tsx' : 'ts'
    const reference = defaultReference({
      body: `## Guidance\n\n\`\`\`${language}\n// ${examplePath}\n${source}\n\`\`\``,
    })
    const errors = validateSkillDir(writeSkill(root, name, { skillMd: defaultSkillMd(name), reference })).errors
    assert.ok(
      errors.some((e) => e.rule === 'path-label'),
      `${examplePath} should fail naming validation`,
    )
  }
})

test('baseline suppresses known unlabeled fences and reports stale entries', (t) => {
  const root = createTempRepo(t)
  const reference = defaultReference({ body: '## Guidance\n\n```ts\nconst value: string = "ok"\n```' })
  const dir = writeSkill(root, 'demo', { reference })
  const baseline: ExampleBaseline = {
    version: 1,
    unlabeledFences: [
      {
        file: 'skills/demo/references/guide.md',
        line: 5,
        info: 'ts',
        hash: sha256Short('const value: string = "ok"'),
      },
    ],
    deprecatedApiFences: [],
    exampleFailures: [],
  }
  assert.deepEqual(validateSkillDir(dir, { baseline }).errors, [])

  fs.writeFileSync(
    path.join(dir, 'references', 'guide.md'),
    defaultReference({ body: '## Guidance\n\n```ts\nconst value: string = "changed"\n```' }),
  )
  const errors = validateSkillDir(dir, { baseline }).errors
  assert.ok(errors.some((e) => e.rule === 'path-label'))
  assert.ok(
    errors.some(
      (e) =>
        e.rule === 'baseline' &&
        /Stale baseline entry/.test(e.message) &&
        /tools\/verify-examples\/verify-examples-baseline\.json/.test(e.message),
    ),
  )
})

test('deprecated APIs require anti-pattern or migration labels', (t) => {
  const root = createTempRepo(t)
  const plain = defaultReference({
    body: '## Guidance\n\n```ts\n// lib/legacy.ts\nexport const cmd = "next lint"\n```',
  })
  const dir = writeSkill(root, 'demo', { reference: plain })
  const deprecatedError = validateSkillDir(dir).errors.find((e) => e.rule === 'deprecated-api')
  assert.ok(deprecatedError)
  assert.match(deprecatedError?.message ?? '', /next-lint/)

  const labeled = defaultReference({
    body: '## Guidance\n\n```ts migration\n// lib/legacy.ts\nexport const cmd = "next lint"\n```',
  })
  assert.deepEqual(
    validateSkillDir(writeSkill(root, 'demo2', { skillMd: defaultSkillMd('demo2'), reference: labeled })).errors,
    [],
  )

  const baseline: ExampleBaseline = {
    version: 1,
    unlabeledFences: [],
    deprecatedApiFences: [
      {
        file: 'skills/demo/references/guide.md',
        line: 5,
        pattern: 'next-lint',
        hash: sha256Short('// lib/legacy.ts\nexport const cmd = "next lint"'),
      },
    ],
    exampleFailures: [],
  }
  assert.deepEqual(validateSkillDir(dir, { baseline }).errors, [])
})

test('forbidden markers are prose-only except placeholders in code', (t) => {
  const root = createTempRepo(t)
  const codeMarker = defaultReference({
    body: '## Guidance\n\n```ts\n// lib/todo.ts\n// TODO: example inside code\nexport const value = 1\n```',
  })
  const codeErrors = validateSkillDir(writeSkill(root, 'demo', { reference: codeMarker })).errors
  assert.equal(
    codeErrors.some((e) => e.rule === 'forbidden-marker'),
    false,
  )

  const codePlaceholder = defaultReference({
    body: '## Guidance\n\n```ts\n// lib/demo.ts\nexport const x = "{{ value }}"\n```',
  })
  assert.ok(
    validateSkillDir(
      writeSkill(root, 'demo2', { skillMd: defaultSkillMd('demo2'), reference: codePlaceholder }),
    ).errors.some((e) => e.rule === 'forbidden-marker'),
  )
})
