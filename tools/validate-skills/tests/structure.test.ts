import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { validateSkillDir } from '../skill-validation.ts'
import { createTempRepo, defaultReference, defaultSkillMd, writeSkill } from './helpers.ts'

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
