import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { isPrimarySourceUrl, runCli, validateSkillDir } from '../scripts/validate-skills.ts'

interface ReferenceOverrides {
  title?: string
  version?: string
  readWhen?: string
  body?: string
  sources?: string
}

interface WriteSkillOptions {
  skillMd?: string
  reference?: string | null
}

function defaultReference(overrides: ReferenceOverrides = {}): string {
  const parts = {
    title: '# Guide',
    version: '**Version:** Demo 1.0.1.',
    readWhen: '## Read this when\n\n- You need the demo guidance.',
    body: '## Guidance\n\nUse the preferred pattern.\n\n```ts\nconst value: string = "ok"\n```',
    sources: '## Sources\n\n- [Demo docs](https://react.dev/docs) (accessed 2026-12-30).',
    ...overrides,
  }
  return [parts.title, parts.version, parts.readWhen, parts.body, parts.sources].join('\n\n') + '\n'
}

function defaultSkillMd(name = 'demo', reference = 'references/guide.md'): string {
  return `---
name: ${name}
description: Use when testing the validator with a minimal ${name} skill.
---

# Demo

**Version:** Demo 1.0.1.

Apply the core principle.

## Project check

Check installed versions before applying guidance.

## Route the task

| Task | Reference |
| --- | --- |
| Guidance | [guide.md](${reference}) |

## Scope and fallback

Owns demo guidance and works standalone.

## Validation

Run the validator and tests.
`
}

function createTempRepo(t: TestContext): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-validator-test-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  return root
}

function writeSkill(
  root: string,
  name = 'demo',
  { skillMd = defaultSkillMd(name), reference = defaultReference() }: WriteSkillOptions = {},
): string {
  const dir = path.join(root, 'skills', name)
  fs.mkdirSync(path.join(dir, 'references'), { recursive: true })
  fs.writeFileSync(path.join(dir, 'SKILL.md'), skillMd)
  if (reference !== null) {
    fs.writeFileSync(path.join(dir, 'references', 'guide.md'), reference)
  }
  return dir
}

function rulesFor(result: ReturnType<typeof validateSkillDir>): Set<string> {
  return new Set(result.errors.map((error) => error.rule))
}

test('valid skill passes validation', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root)
  const result = validateSkillDir(dir)
  assert.deepEqual(result.errors, [])
})

test('prettier-wrapped multiline frontmatter description parses', (t) => {
  const root = createTempRepo(t)
  const skillMd = defaultSkillMd('demo').replace(
    'description: Use when testing the validator with a minimal demo skill.',
    'description:\n  Use when testing the validator with a minimal demo skill\n  wrapped across lines.',
  )
  const dir = writeSkill(root, 'demo', { skillMd })
  assert.deepEqual(validateSkillDir(dir).errors, [])
})

test('invalid frontmatter, name, and description fail', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root, 'demo', {
    skillMd: defaultSkillMd('demo').replace(
      'name: demo\ndescription: Use when testing the validator with a minimal demo skill.',
      'name: Bad_Name\ndescription: Missing prefix\nextra: nope',
    ),
  })
  const result = validateSkillDir(dir)
  const messages = result.errors.map((error) => error.message).join('\n')
  assert.match(messages, /Unknown frontmatter key "extra"/)
  assert.match(messages, /lowercase letters, digits, and single hyphens/)
  assert.match(messages, /must start with "Use when"/)
})

test('name must match directory name', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root, 'demo', { skillMd: defaultSkillMd('other') })
  const result = validateSkillDir(dir)
  assert.ok(result.errors.some((error) => /must equal directory name/.test(error.message)))
})

test('description longer than 1,024 characters fails', (t) => {
  const root = createTempRepo(t)
  const longDescription = `Use when ${'x'.repeat(1025)}`
  const skillMd = defaultSkillMd('demo').replace(
    'description: Use when testing the validator with a minimal demo skill.',
    `description: ${longDescription}`,
  )
  const dir = writeSkill(root, 'demo', { skillMd })
  const result = validateSkillDir(dir)
  assert.ok(result.errors.some((error) => /at most 1024 characters/.test(error.message)))
})

test('oversized files exceed character and line budgets', (t) => {
  const root = createTempRepo(t)
  const oversized = defaultReference({ body: `## Guidance\n\n${'word '.repeat(2000)}` })
  const dir = writeSkill(root, 'demo', { reference: oversized })
  const result = validateSkillDir(dir)
  assert.ok(result.errors.some((error) => error.rule === 'budget' && /character cap/.test(error.message)))

  const manyLines = defaultReference({ body: `## Guidance\n\n${'- item\n'.repeat(600)}` })
  const dir2 = writeSkill(root, 'demo2', { skillMd: defaultSkillMd('demo2'), reference: manyLines })
  const result2 = validateSkillDir(dir2)
  assert.ok(result2.errors.some((error) => error.rule === 'budget' && /line cap/.test(error.message)))
})

test('missing sections and version line fail', (t) => {
  const root = createTempRepo(t)
  const skillMd = defaultSkillMd('demo')
    .replace('**Version:** Demo 1.0.1.\n\n', '')
    .replace('## Project check\n\nCheck installed versions before applying guidance.\n\n', '')
    .replace('## Validation\n\nRun the validator and tests.', '')
  const dir = writeSkill(root, 'demo', { skillMd })
  const result = validateSkillDir(dir)
  const messages = result.errors.map((error) => error.message).join('\n')
  assert.match(messages, /Missing "\*\*Version:\*\*" line/)
  assert.match(messages, /Missing required section "## Project check"/)
  assert.match(messages, /Missing required section "## Validation"/)
})

test('broken internal link and link leaving skill fail', (t) => {
  const root = createTempRepo(t)
  const skillMd = defaultSkillMd('demo', 'references/missing.md').replace(
    '## Validation\n\nRun the validator and tests.',
    '## Validation\n\nRun checks. See [sibling](../other/SKILL.md).',
  )
  const dir = writeSkill(root, 'demo', { skillMd })
  const result = validateSkillDir(dir)
  const messages = result.errors.map((error) => error.message).join('\n')
  assert.match(messages, /does not resolve/)
  assert.match(messages, /leaves the skill directory/)
})

test('reference must be linked from SKILL.md', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root)
  fs.writeFileSync(path.join(dir, 'references', 'extra.md'), defaultReference())
  const result = validateSkillDir(dir)
  assert.ok(result.errors.some((error) => error.rule === 'routing' && /extra\.md/.test(error.message)))
})

test('references cannot chain to other files', (t) => {
  const root = createTempRepo(t)
  const reference = defaultReference({
    body: '## Guidance\n\nSee [another guide](other.md) for details.',
  })
  const dir = writeSkill(root, 'demo', { reference })
  const result = validateSkillDir(dir)
  assert.ok(result.errors.some((error) => error.rule === 'reference-link'))
})

test('reference sources require an access date and primary URL', (t) => {
  const root = createTempRepo(t)
  const reference = defaultReference({
    sources: '## Sources\n\n- [Blog](https://example.com/post) (accessed 2026-12-30).',
  })
  const dir = writeSkill(root, 'demo', { reference })
  const result = validateSkillDir(dir)
  assert.ok(result.errors.some((error) => error.rule === 'sources'))

  const dir2 = writeSkill(root, 'demo2', {
    skillMd: defaultSkillMd('demo2'),
    reference: defaultReference({
      sources: '## Sources\n\n- [React docs](https://react.dev/docs).',
    }),
  })
  const result2 = validateSkillDir(dir2)
  assert.ok(result2.errors.some((error) => /Accessed YYYY-MM-DD/.test(error.message)))
})

test('primary source allowlist accepts official hosts and rejects others', () => {
  assert.equal(isPrimarySourceUrl('https://react.dev/blog/2026/09/09/react-19-3'), true)
  assert.equal(isPrimarySourceUrl('https://www.npmjs.com/package/react'), true)
  assert.equal(isPrimarySourceUrl('https://www.w3.org/TR/WCAG22/'), true)
  assert.equal(isPrimarySourceUrl('https://react-redux.js.org/api/hooks'), true)
  assert.equal(isPrimarySourceUrl('https://firefox-source-docs.mozilla.org/devtools-user/'), true)
  assert.equal(isPrimarySourceUrl('https://github.com/reduxjs/redux-toolkit/releases/tag/v2.17.0'), true)
  assert.equal(isPrimarySourceUrl('https://github.com/reduxjs/redux-toolkit/blob/main/README.md'), false)
  assert.equal(isPrimarySourceUrl('https://example.com/blog/react'), false)
})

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

test('CLI require-all reports missing and unexpected skills', (t) => {
  const root = createTempRepo(t)
  writeSkill(root, 'unexpected')
  let stderr = ''
  const code = runCli(['--require-all'], {
    cwd: root,
    stdout: { write() {} },
    stderr: {
      write(chunk: string) {
        stderr += chunk
      },
    },
  })
  assert.equal(code, 1)
  assert.match(stderr, /Missing required skill directory/)
  assert.match(stderr, /Unexpected skill directory/)
})

test('CLI require-all passes with the exact eight skills and isolation works', (t) => {
  const root = createTempRepo(t)
  for (const name of [
    'react',
    'nextjs',
    'accessibility',
    'web-performance',
    'redux-toolkit',
    'rtk-query',
    'tailwind-css',
    'debugging',
  ]) {
    writeSkill(root, name)
  }
  let output = ''
  const code = runCli(['--require-all'], {
    cwd: root,
    stdout: {
      write(chunk: string) {
        output += chunk
      },
    },
    stderr: {
      write(chunk: string) {
        output += chunk
      },
    },
  })
  assert.equal(code, 0, output)

  const isolationCode = runCli(['skills/react', '--isolation'], {
    cwd: root,
    stdout: { write() {} },
    stderr: { write() {} },
  })
  assert.equal(isolationCode, 0)
})

test('CLI rejects unknown flags, missing paths, and paths outside skills', (t) => {
  const root = createTempRepo(t)
  writeSkill(root)
  const sink = { write() {} }
  assert.equal(runCli(['--wat'], { cwd: root, stdout: sink, stderr: sink }), 1)
  assert.equal(runCli(['skills/missing'], { cwd: root, stdout: sink, stderr: sink }), 1)
  assert.equal(runCli(['docs'], { cwd: root, stdout: sink, stderr: sink }), 1)
})

test('zero skills is valid without require-all', (t) => {
  const root = createTempRepo(t)
  fs.mkdirSync(path.join(root, 'skills'))
  const code = runCli([], { cwd: root, stdout: { write() {} }, stderr: { write() {} } })
  assert.equal(code, 0)
})
