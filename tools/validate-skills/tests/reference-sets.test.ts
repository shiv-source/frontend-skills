import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { collectBudgetTargetWarnings } from '../budget-report.ts'
import { collectSourceFreshness } from '../freshness-report.ts'
import { collectSkillSourceUrls } from '../link-check.ts'
import { validateSkillDir } from '../skill-validation.ts'
import { createTempRepo, defaultSkillMd, writeSkill } from './helpers.ts'

function partDoc(
  title = 'Checklist',
  body = 'Check the requirement.',
  sourceUrl = 'https://react.dev/blog/2025/10/01/react-19-2',
): string {
  return `# ${title}

**Version:** React 19.1.x → 19.2.x.

## Read this when

- You need ${title.toLowerCase()} guidance.

## Guidance

${body}

## Sources

- [React docs](${sourceUrl}) (accessed 2026-12-30).
`
}

function indexDoc(links: string[], sourceUrl = 'https://react.dev/blog/2025/10/01/react-19-2'): string {
  const list = links.length > 0 ? links.map((link, index) => `- [Part ${index + 1}](${link})`).join('\n') : '- None.'
  return `# Upgrade

**Version:** React 19.1.x → 19.2.x.

## Read this when

- You need to load this upgrade.

## Parts

${list}

## Sources

- [React docs](${sourceUrl}) (accessed 2026-12-30).
`
}

function skillMdWithRoutes(routes: string[], name = 'demo'): string {
  const rows = routes.map((route, index) => `| Task ${index + 1} | [${route.split('/').pop()}](${route}) |`).join('\n')
  return defaultSkillMd(name).replace('| Guidance | [guide.md](references/guide.md) |', rows)
}

function rootSet(
  overrides: {
    index?: string
    parts?: Record<string, string>
  } = {},
): { name: string; index?: string; parts: Record<string, string> } {
  return {
    name: '19.1-to-19.2',
    index: indexDoc(['checklist.md', 'security.md']),
    parts: {
      'checklist.md': partDoc('Checklist'),
      'security.md': partDoc('Security'),
    },
    ...overrides,
  }
}

test('a root set with a correctly routed index passes', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root, 'demo', {
    skillMd: defaultSkillMd('demo', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [rootSet()],
  })

  assert.deepEqual(validateSkillDir(dir).errors, [])
})

test('routing directly to a set part fails with route-link', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root, 'demo', {
    skillMd: defaultSkillMd('demo', '19.1-to-19.2/checklist.md'),
    reference: null,
    sets: [rootSet()],
  })

  const result = validateSkillDir(dir)
  assert.ok(result.errors.some((error) => error.rule === 'route-link'))
})

test('index links to another set, references, outside the skill, or itself fail', (t) => {
  const root = createTempRepo(t)
  const links = ['19.2-to-19.3/index.md', 'references/guide.md', '../outside.md', 'index.md']
  for (const [index, link] of links.entries()) {
    const name = `demo${index}`
    const dir = writeSkill(root, name, {
      skillMd: defaultSkillMd(name, '19.1-to-19.2/index.md'),
      reference: null,
      sets: [
        rootSet({
          index: indexDoc([link, 'checklist.md', 'security.md']),
          parts: {
            'checklist.md': partDoc('Checklist'),
            'security.md': partDoc('Security'),
          },
        }),
      ],
    })
    const result = validateSkillDir(dir)
    assert.ok(
      result.errors.some((error) => error.rule === 'reference-link'),
      `expected reference-link for ${link}`,
    )
  }
})

test('duplicate, missing, orphan, and fragmented index links fail', (t) => {
  const root = createTempRepo(t)
  const cases: Array<[string, string[]]> = [
    ['duplicate', ['checklist.md', 'checklist.md', 'security.md']],
    ['missing', ['checklist.md']],
    ['orphan', ['checklist.md', 'security.md']],
    ['fragmented', ['checklist.md', 'checklist.md#section', 'security.md']],
  ]
  for (const [caseName, links] of cases) {
    const dir = writeSkill(root, `demo-${caseName}`, {
      skillMd: defaultSkillMd(`demo-${caseName}`, '19.1-to-19.2/index.md'),
      reference: null,
      sets: [
        rootSet({
          index: indexDoc(links),
          parts: {
            'checklist.md': partDoc('Checklist'),
            'security.md': partDoc('Security'),
            'extra.md': partDoc('Extra'),
          },
        }),
      ],
    })
    const result = validateSkillDir(dir)
    assert.ok(
      result.errors.some((error) => error.rule === 'routing' || error.rule === 'reference-link'),
      `expected routing/reference-link for ${caseName}`,
    )
  }
})

test('index links must be bare relative paths without query or fragment', (t) => {
  const root = createTempRepo(t)
  for (const [index, link] of ['./checklist.md', 'checklist.md?mode=1', 'checklist.md#part'].entries()) {
    const dir = writeSkill(root, `demo-bare-${index}`, {
      skillMd: defaultSkillMd(`demo-bare-${index}`, '19.1-to-19.2/index.md'),
      reference: null,
      sets: [
        rootSet({
          index: indexDoc([link, 'security.md']),
        }),
      ],
    })
    assert.ok(
      validateSkillDir(dir).errors.some((error) => error.rule === 'reference-link'),
      `expected reference-link for ${link}`,
    )
  }
})

test('a set part with a relative link fails with reference-link', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root, 'demo', {
    skillMd: defaultSkillMd('demo', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [
      rootSet({
        parts: {
          'checklist.md': partDoc('Checklist', 'See [security](security.md).'),
          'security.md': partDoc('Security'),
        },
      }),
    ],
  })

  assert.ok(validateSkillDir(dir).errors.some((error) => error.rule === 'reference-link'))
})

test('inline code links are ignored in set parts and indexes', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root, 'demo', {
    skillMd: defaultSkillMd('demo', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [
      rootSet({
        index: indexDoc(['checklist.md', 'security.md']).replace(
          '## Sources',
          'Literal `[security](security.md)` example.\n\n## Sources',
        ),
        parts: {
          'checklist.md': partDoc('Checklist', 'Literal `[security](security.md)` example.'),
          'security.md': partDoc('Security'),
        },
      }),
    ],
  })

  assert.deepEqual(validateSkillDir(dir).errors, [])
})

test('inline code links with multiple backticks are ignored in set parts', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root, 'demo', {
    skillMd: defaultSkillMd('demo', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [
      rootSet({
        parts: {
          'checklist.md': partDoc('Checklist', 'Inline code example: ``[security.md](security.md)``.'),
          'security.md': partDoc('Security'),
        },
      }),
    ],
  })

  assert.deepEqual(validateSkillDir(dir).errors, [])
})

test('layout errors are reported for invalid set layouts and name the path', (t) => {
  const root = createTempRepo(t)

  const missingIndex = writeSkill(root, 'missing-index', {
    skillMd: defaultSkillMd('missing-index', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [{ name: '19.1-to-19.2', parts: { 'checklist.md': partDoc() } }],
  })
  assert.ok(
    validateSkillDir(missingIndex).errors.some((error) => error.rule === 'layout' && error.file === '19.1-to-19.2'),
  )

  const noParts = writeSkill(root, 'no-parts', {
    skillMd: defaultSkillMd('no-parts', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [{ name: '19.1-to-19.2', index: indexDoc([]), parts: {} }],
  })
  assert.ok(validateSkillDir(noParts).errors.some((error) => error.rule === 'layout' && error.file === '19.1-to-19.2'))

  const nested = writeSkill(root, 'nested', {
    skillMd: defaultSkillMd('nested', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [rootSet()],
  })
  fs.mkdirSync(path.join(nested, '19.1-to-19.2', 'nested'), { recursive: true })
  fs.writeFileSync(path.join(nested, '19.1-to-19.2', 'nested', 'extra.md'), partDoc())
  assert.ok(
    validateSkillDir(nested).errors.some((error) => error.rule === 'layout' && error.file === '19.1-to-19.2/nested'),
  )

  const unexpected = writeSkill(root, 'unexpected', {
    skillMd: defaultSkillMd('unexpected', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [rootSet()],
  })
  fs.writeFileSync(path.join(unexpected, '19.1-to-19.2', 'notes.txt'), 'notes')
  assert.ok(
    validateSkillDir(unexpected).errors.some(
      (error) => error.rule === 'layout' && error.file === '19.1-to-19.2/notes.txt',
    ),
  )
})

test('set index and part require the same structure as flat references', (t) => {
  const root = createTempRepo(t)

  const badIndex = writeSkill(root, 'bad-index', {
    skillMd: defaultSkillMd('bad-index', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [
      rootSet({
        index: indexDoc(['checklist.md', 'security.md']).replace('## Read this when', '## When to use'),
      }),
    ],
  })
  assert.ok(
    validateSkillDir(badIndex).errors.some(
      (error) => error.file === '19.1-to-19.2/index.md' && error.rule === 'structure',
    ),
  )

  const badPart = writeSkill(root, 'bad-part', {
    skillMd: defaultSkillMd('bad-part', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [
      rootSet({
        parts: {
          'checklist.md': partDoc('Checklist').replace('**Version:** React 19.1.x → 19.2.x.\n\n', ''),
          'security.md': partDoc('Security'),
        },
      }),
    ],
  })
  assert.ok(
    validateSkillDir(badPart).errors.some(
      (error) => error.file === '19.1-to-19.2/checklist.md' && error.rule === 'structure',
    ),
  )

  const noSources = writeSkill(root, 'no-sources', {
    skillMd: defaultSkillMd('no-sources', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [
      rootSet({
        index: indexDoc(['checklist.md', 'security.md']).replace(/\n## Sources[\s\S]*$/, '\n'),
      }),
    ],
  })
  assert.ok(
    validateSkillDir(noSources).errors.some(
      (error) => error.file === '19.1-to-19.2/index.md' && error.rule === 'sources',
    ),
  )
})

test('a set file with an unlabeled TypeScript fence is counted by baseline rules', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root, 'demo', {
    skillMd: defaultSkillMd('demo', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [
      rootSet({
        parts: {
          'checklist.md': partDoc('Checklist', '```ts\nconst value = 1\n```'),
          'security.md': partDoc('Security'),
        },
      }),
    ],
  })

  const errors = validateSkillDir(dir).errors
  assert.ok(errors.some((error) => error.file === '19.1-to-19.2/checklist.md' && error.rule === 'path-label'))
})

test('flat references and root sets validate together', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root, 'demo', {
    skillMd: skillMdWithRoutes(['references/guide.md', '19.1-to-19.2/index.md']),
    sets: [rootSet()],
  })

  assert.deepEqual(validateSkillDir(dir).errors, [])
})

test('freshness report counts set index and part files', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root, 'demo', {
    skillMd: defaultSkillMd('demo', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [rootSet()],
  })

  const report = collectSourceFreshness([dir], new Date('2026-12-31'), 180)
  assert.equal(report.references, 3)
  assert.equal(report.datedReferences, 3)
})

test('budget report warns for an oversized set file', (t) => {
  const root = createTempRepo(t)
  const oversized = partDoc('Checklist', 'x'.repeat(8700))
  const dir = writeSkill(root, 'demo', {
    skillMd: defaultSkillMd('demo', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [
      rootSet({
        parts: {
          'checklist.md': oversized,
          'security.md': partDoc('Security'),
        },
      }),
    ],
  })

  const warnings = collectBudgetTargetWarnings(root, [dir])
  assert.ok(warnings.some((warning) => warning.file === 'skills/demo/19.1-to-19.2/checklist.md'))
})

test('source URL collection includes set index and part URLs', (t) => {
  const root = createTempRepo(t)
  const dir = writeSkill(root, 'demo', {
    skillMd: defaultSkillMd('demo', '19.1-to-19.2/index.md'),
    reference: null,
    sets: [
      rootSet({
        index: indexDoc(['checklist.md', 'security.md'], 'https://react.dev/versions'),
      }),
    ],
  })

  const urls = collectSkillSourceUrls([dir])
  assert.ok(urls.includes('https://react.dev/versions'))
  assert.ok(urls.includes('https://react.dev/blog/2025/10/01/react-19-2'))
})
