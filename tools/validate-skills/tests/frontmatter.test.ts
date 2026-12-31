import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { parseFrontmatter } from '../markdown.ts'
import { validateSkillDir } from '../skill-validation.ts'
import { createTempRepo, defaultSkillMd, writeSkill } from './helpers.ts'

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
