import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { sha256Short } from '../../shared/examples.ts'
import type { ExampleBaseline } from '../../shared/examples.ts'
import { parseFrontmatter } from '../markdown.ts'
import { isPrimarySourceUrl } from '../skill-contract.ts'
import { runCli } from '../cli.ts'
import { validateSkillDir } from '../skill-validation.ts'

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
    body: '## Guidance\n\nUse the preferred pattern.\n\n```ts\n// lib/demo.ts\nconst value: string = "ok"\n```',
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

Apply the core principle. Upgrade older projects before following current guidance.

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

test('primary source allowlist requires https, WHATWG HTML, and allowlisted GitHub repos', () => {
  assert.equal(isPrimarySourceUrl('https://react.dev/blog/2026/09/09/react-19-3'), true)
  assert.equal(isPrimarySourceUrl('http://react.dev/blog/2026/09/09/react-19-3'), false)
  assert.equal(isPrimarySourceUrl('https://www.npmjs.com/package/react'), true)
  assert.equal(isPrimarySourceUrl('https://www.w3.org/TR/WCAG22/'), true)
  assert.equal(isPrimarySourceUrl('https://whatwg.org/'), true)
  assert.equal(isPrimarySourceUrl('https://html.spec.whatwg.org/multipage/'), true)
  assert.equal(isPrimarySourceUrl('https://react-redux.js.org/api/hooks'), true)
  assert.equal(isPrimarySourceUrl('https://firefox-source-docs.mozilla.org/devtools-user/'), true)
  assert.equal(isPrimarySourceUrl('https://source.firefox.dev/docs/devtools-user/'), true)
  assert.equal(isPrimarySourceUrl('https://github.com/reduxjs/redux-toolkit/releases/tag/v2.17.0'), true)
  assert.equal(isPrimarySourceUrl('https://github.com/reduxjs/redux-toolkit/blob/main/README.md'), true)
  assert.equal(isPrimarySourceUrl('https://github.com/tailwindlabs/tailwindcss/tree/main/packages'), true)
  assert.equal(isPrimarySourceUrl('https://github.com/evil/repo/releases/tag/v1'), false)
  assert.equal(isPrimarySourceUrl('https://github.com/evil/repo/blob/main/README.md'), false)
  assert.equal(isPrimarySourceUrl('https://github.com/reduxjs/redux-toolkit/issues/1'), false)
  assert.equal(isPrimarySourceUrl('https://unpkg.com/react/package.json'), false)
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

test('required sections are ordered, non-empty, and follow the Version line', (t) => {
  const root = createTempRepo(t)
  const emptyValidation = defaultSkillMd('demo').replace(
    '## Validation\n\nRun the validator and tests.',
    '## Validation\n',
  )
  const emptyDir = writeSkill(root, 'demo', { skillMd: emptyValidation })
  assert.ok(
    validateSkillDir(emptyDir).errors.some((e) => e.rule === 'structure' && /must not be empty/.test(e.message)),
  )

  const reordered = defaultSkillMd('demo2').replace(
    '## Scope and fallback\n\nOwns demo guidance and works standalone.\n\n## Validation\n\nRun the validator and tests.',
    '## Validation\n\nRun the validator and tests.\n\n## Scope and fallback\n\nOwns demo guidance and works standalone.',
  )
  const reorderedDir = writeSkill(root, 'demo2', { skillMd: reordered })
  assert.ok(
    validateSkillDir(reorderedDir).errors.some((e) => e.rule === 'structure' && /must appear in order/.test(e.message)),
  )

  const lateVersion = defaultSkillMd('demo3')
    .replace('**Version:** Demo 1.0.1.\n\n', '')
    .replace('## Project check\n\n', '## Project check\n\n**Version:** Demo 1.0.1.\n\n')
  const lateDir = writeSkill(root, 'demo3', { skillMd: lateVersion })
  assert.ok(
    validateSkillDir(lateDir).errors.some(
      (e) => e.rule === 'structure' && /before the first required section/.test(e.message),
    ),
  )
})

test('route table requires task text, one or two reference links, and exactly-once routing', (t) => {
  const root = createTempRepo(t)
  const noLinks = defaultSkillMd('demo').replace(
    '| Guidance | [guide.md](references/guide.md) |',
    '| Guidance | none |',
  )
  const noLinksErrors = validateSkillDir(writeSkill(root, 'demo', { skillMd: noLinks })).errors
  assert.ok(noLinksErrors.some((e) => e.rule === 'route-table' && /one or two reference links/.test(e.message)))
  assert.ok(noLinksErrors.some((e) => e.rule === 'routing' && /not routed/.test(e.message)))

  const emptyTask = defaultSkillMd('demo2').replace(
    '| Guidance | [guide.md](references/guide.md) |',
    '|  | [guide.md](references/guide.md) |',
  )
  assert.ok(
    validateSkillDir(writeSkill(root, 'demo2', { skillMd: emptyTask })).errors.some(
      (e) => e.rule === 'route-table' && /missing task text/.test(e.message),
    ),
  )

  const duplicateRoute = defaultSkillMd('demo3').replace(
    '| Guidance | [guide.md](references/guide.md) |',
    '| Guidance | [guide.md](references/guide.md) |\n| More | [guide](references/guide.md) |',
  )
  assert.ok(
    validateSkillDir(writeSkill(root, 'demo3', { skillMd: duplicateRoute })).errors.some(
      (e) => e.rule === 'routing' && /routed 2 times/.test(e.message),
    ),
  )

  const proseLink = defaultSkillMd('demo4').replace(
    '## Validation\n\nRun the validator and tests.',
    '## Validation\n\nSee [again](references/guide.md), [section](#project-check), and [React](https://react.dev/).',
  )
  const proseErrors = validateSkillDir(writeSkill(root, 'demo4', { skillMd: proseLink })).errors
  assert.ok(proseErrors.some((e) => e.rule === 'route-link' && /allowed only/.test(e.message)))
  assert.equal(
    proseErrors.some((e) => /#project-check|react\.dev/.test(e.message)),
    false,
  )
})

test('frontmatter uses YAML with duplicate-key errors and schema types', (t) => {
  assert.ok(parseFrontmatter('a: 1\na: 2\n').errors.some((message) => /unique/i.test(message)))
  const parsed = parseFrontmatter('list: [1, 2]\nmap:\n  nested: value\nblock: |\n  line one\n  line two\n')
  assert.deepEqual(parsed.data.list, [1, 2])
  assert.deepEqual(parsed.data.map, { nested: 'value' })
  assert.equal(parsed.data.block, 'line one\nline two\n')
  assert.ok(parseFrontmatter('- a\n- b\n').errors.some((message) => /mapping/.test(message)))

  const root = createTempRepo(t)
  const richFrontmatter = defaultSkillMd('demo').replace(
    /^description:.*$/m,
    [
      'license: MIT',
      'compatibility: Requires Node.js 22.',
      'metadata:',
      '  owner: team',
      '  tier: core',
      'allowed-tools:',
      '  - Read',
      '  - Write',
      'description: |-',
      '  Use when testing the validator with a minimal demo skill.',
      '  Wrapped across lines.',
    ].join('\n'),
  )
  assert.deepEqual(validateSkillDir(writeSkill(root, 'demo', { skillMd: richFrontmatter })).errors, [])

  const duplicateKey = defaultSkillMd('demo2').replace('name: demo2\n', 'name: demo2\nname: demo2\n')
  assert.ok(
    validateSkillDir(writeSkill(root, 'demo2', { skillMd: duplicateKey })).errors.some(
      (e) => e.rule === 'frontmatter' && /unique/i.test(e.message),
    ),
  )

  const badMetadata = defaultSkillMd('demo3').replace(
    /^description:.*$/m,
    'metadata:\n  - not-a-map\ndescription: Use when testing the validator with a minimal demo3 skill.',
  )
  assert.ok(
    validateSkillDir(writeSkill(root, 'demo3', { skillMd: badMetadata })).errors.some(
      (e) => e.rule === 'frontmatter' && /string-to-string map/.test(e.message),
    ),
  )

  const badTools = defaultSkillMd('demo4').replace(
    /^description:.*$/m,
    'allowed-tools: 42\ndescription: Use when testing the validator with a minimal demo4 skill.',
  )
  assert.ok(
    validateSkillDir(writeSkill(root, 'demo4', { skillMd: badTools })).errors.some(
      (e) => e.rule === 'frontmatter' && /allowed-tools/.test(e.message),
    ),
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

test('ASCII diagrams, generic headings, and empty Read this when fail', (t) => {
  const root = createTempRepo(t)
  const proseArt = defaultReference({ body: '## Guidance\n\nrequest --> proxy --> route' })
  assert.ok(
    validateSkillDir(writeSkill(root, 'demo', { reference: proseArt })).errors.some((e) => e.rule === 'diagram'),
  )

  const boxArt = defaultReference({ body: '## Guidance\n\n```text\n┌───┐\n│ x │\n└───┘\n```' })
  assert.ok(
    validateSkillDir(writeSkill(root, 'demo2', { skillMd: defaultSkillMd('demo2'), reference: boxArt })).errors.some(
      (e) => e.rule === 'diagram',
    ),
  )

  const mermaid = defaultReference({ body: '## Guidance\n\n```mermaid\nflowchart LR\n  a --> b\n```' })
  assert.equal(
    validateSkillDir(writeSkill(root, 'demo3', { skillMd: defaultSkillMd('demo3'), reference: mermaid })).errors.some(
      (e) => e.rule === 'diagram',
    ),
    false,
  )

  const genericHeading = defaultReference({ body: '## Guidance\n\nUse the pattern.\n\n## Notes\n\nExtra.' })
  assert.ok(
    validateSkillDir(
      writeSkill(root, 'demo4', { skillMd: defaultSkillMd('demo4'), reference: genericHeading }),
    ).errors.some((e) => e.rule === 'heading'),
  )

  const emptyReadWhen = defaultReference({ readWhen: '## Read this when' })
  assert.ok(
    validateSkillDir(
      writeSkill(root, 'demo5', { skillMd: defaultSkillMd('demo5'), reference: emptyReadWhen }),
    ).errors.some((e) => e.rule === 'structure' && /must not be empty/.test(e.message)),
  )
})

test('sources require valid non-future dates and Supplemental prefix for non-primary links', (t) => {
  const root = createTempRepo(t)
  const future = defaultReference({
    sources: '## Sources\n\n- [React docs](https://react.dev/docs) (accessed 2999-01-01).',
  })
  assert.ok(
    validateSkillDir(writeSkill(root, 'demo', { reference: future })).errors.some(
      (e) => e.rule === 'sources' && /in the future/.test(e.message),
    ),
  )

  const invalid = defaultReference({
    sources: '## Sources\n\n- [React docs](https://react.dev/docs) (accessed 2026-13-40).',
  })
  assert.ok(
    validateSkillDir(writeSkill(root, 'demo2', { skillMd: defaultSkillMd('demo2'), reference: invalid })).errors.some(
      (e) => e.rule === 'sources' && /Invalid Accessed date/.test(e.message),
    ),
  )

  const supplemental = defaultReference({
    sources:
      '## Sources\n\n- [React docs](https://react.dev/docs) and [Supplemental: Blog](https://example.com/blog) (accessed 2026-12-30).',
  })
  assert.deepEqual(
    validateSkillDir(writeSkill(root, 'demo3', { skillMd: defaultSkillMd('demo3'), reference: supplemental })).errors,
    [],
  )

  const unlabeledBlog = defaultReference({
    sources:
      '## Sources\n\n- [React docs](https://react.dev/docs) and [Blog](https://example.com/blog) (accessed 2026-12-30).',
  })
  assert.ok(
    validateSkillDir(
      writeSkill(root, 'demo4', { skillMd: defaultSkillMd('demo4'), reference: unlabeledBlog }),
    ).errors.some((e) => e.rule === 'sources' && /Supplemental:/.test(e.message)),
  )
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

test('description triggers and upgrade path cue are required', (t) => {
  const root = createTempRepo(t)
  const weakDescription = defaultSkillMd('demo').replace(
    'description: Use when testing the validator with a minimal demo skill.',
    'description: Use when x',
  )
  assert.ok(
    validateSkillDir(writeSkill(root, 'demo', { skillMd: weakDescription })).errors.some(
      (e) => e.rule === 'frontmatter' && /trigger keywords/.test(e.message),
    ),
  )

  const noUpgrade = defaultSkillMd('demo2')
    .replace(
      'Apply the core principle. Upgrade older projects before following current guidance.',
      'Apply the core principle.',
    )
    .replace(/upgrade|migrat|below|older|stay on|version gate|floor/gi, '')
  assert.ok(
    validateSkillDir(writeSkill(root, 'demo2', { skillMd: noUpgrade })).errors.some((e) => e.rule === 'upgrade-path'),
  )
})

test('CLI reports budget target warnings, freshness, and accepts --check-links', (t) => {
  const root = createTempRepo(t)
  const bigReference = defaultReference({ body: `## Guidance\n\n${'x'.repeat(8700)}` })
  writeSkill(root, 'demo', { reference: bigReference })
  let out = ''
  const sink = {
    write(chunk: string) {
      out += chunk
    },
  }
  const code = runCli([], { cwd: root, stdout: sink, stderr: sink })
  assert.equal(code, 0, out)
  assert.match(out, /Budget target warning: skills\/demo\/references\/guide\.md/)
  assert.match(out, /Freshness: 1\/1 reference\(s\) dated/)

  const emptyRoot = createTempRepo(t)
  fs.mkdirSync(path.join(emptyRoot, 'skills'), { recursive: true })
  let linkOut = ''
  const linkSink = {
    write(chunk: string) {
      linkOut += chunk
    },
  }
  assert.equal(runCli(['--check-links'], { cwd: emptyRoot, stdout: linkSink, stderr: linkSink }), 0)
  assert.match(linkOut, /Checked 0 source URL\(s\) in network mode/)
})
