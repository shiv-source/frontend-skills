import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test, type TestContext } from 'node:test'
import { discoverSkillReferences, isReferenceSetName } from '../skill-references.ts'

function makeSkill(t: TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-references-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  fs.writeFileSync(path.join(dir, 'SKILL.md'), '# Skill\n')
  return dir
}

function write(dir: string, relativePath: string, content = '# File\n'): void {
  const full = path.join(dir, relativePath)
  fs.mkdirSync(path.dirname(full), { recursive: true })
  fs.writeFileSync(full, content)
}

test('discovers a flat-only skill', (t) => {
  const dir = makeSkill(t)
  write(dir, 'references/guide.md')

  const layout = discoverSkillReferences(dir)

  assert.deepEqual(layout.errors, [])
  assert.deepEqual(layout.files, ['references/guide.md'])
  assert.equal(layout.entries.length, 1)
  assert.deepEqual(layout.entries[0], {
    relativePath: 'references/guide.md',
    absolutePath: path.join(dir, 'references', 'guide.md'),
    kind: 'flat',
    parts: [],
  })
})

test('discovers a root-level reference set with sorted parts', (t) => {
  const dir = makeSkill(t)
  write(dir, '19.1-to-19.2/index.md')
  write(dir, '19.1-to-19.2/checklist.md')
  write(dir, '19.1-to-19.2/security.md')

  const layout = discoverSkillReferences(dir)

  assert.deepEqual(layout.errors, [])
  assert.deepEqual(layout.files, ['19.1-to-19.2/checklist.md', '19.1-to-19.2/index.md', '19.1-to-19.2/security.md'])
  assert.equal(layout.entries.length, 1)
  const entry = layout.entries[0]
  assert.equal(entry.kind, 'set-index')
  assert.equal(entry.relativePath, '19.1-to-19.2/index.md')
  assert.equal(entry.setName, '19.1-to-19.2')
  assert.equal(entry.absolutePath, path.join(dir, '19.1-to-19.2', 'index.md'))
  assert.deepEqual(
    entry.parts.map((part) => ({ relativePath: part.relativePath, fileName: part.fileName })),
    [
      { relativePath: '19.1-to-19.2/checklist.md', fileName: 'checklist.md' },
      { relativePath: '19.1-to-19.2/security.md', fileName: 'security.md' },
    ],
  )
})

test('discovers flat references and root sets together in stable order', (t) => {
  const dir = makeSkill(t)
  write(dir, 'references/guide.md')
  write(dir, '19.2-to-19.3/index.md')
  write(dir, '19.2-to-19.3/checklist.md')

  const first = discoverSkillReferences(dir)
  const second = discoverSkillReferences(dir)

  assert.deepEqual(first.errors, [])
  assert.deepEqual(first, second)
  assert.deepEqual(
    first.entries.map((entry) => [entry.kind, entry.relativePath]),
    [
      ['set-index', '19.2-to-19.3/index.md'],
      ['flat', 'references/guide.md'],
    ],
  )
  assert.deepEqual(first.files, ['19.2-to-19.3/checklist.md', '19.2-to-19.3/index.md', 'references/guide.md'])
})

test('reports a set missing index.md', (t) => {
  const dir = makeSkill(t)
  write(dir, '19.1-to-19.2/checklist.md')

  const layout = discoverSkillReferences(dir)

  assert.ok(layout.errors.some((error) => error.relativePath === '19.1-to-19.2' && /index\.md/.test(error.message)))
})

test('reports a set with only index.md', (t) => {
  const dir = makeSkill(t)
  write(dir, '19.1-to-19.2/index.md')

  const layout = discoverSkillReferences(dir)

  assert.ok(
    layout.errors.some((error) => error.relativePath === '19.1-to-19.2' && /part|at least|empty/i.test(error.message)),
  )
})

test('reports invalid set-like top-level directory names', (t) => {
  const dir = makeSkill(t)
  write(dir, '19.1/checklist.md')

  const layout = discoverSkillReferences(dir)

  assert.ok(layout.errors.some((error) => error.relativePath === '19.1'))
})

test('reports nested directories inside a set', (t) => {
  const dir = makeSkill(t)
  write(dir, '19.1-to-19.2/index.md')
  write(dir, '19.1-to-19.2/checklist.md')
  write(dir, '19.1-to-19.2/nested/extra.md')

  const layout = discoverSkillReferences(dir)

  assert.ok(layout.errors.some((error) => error.relativePath === '19.1-to-19.2/nested'))
})

test('reports nested directories under references', (t) => {
  const dir = makeSkill(t)
  write(dir, 'references/guide.md')
  write(dir, 'references/nested/extra.md')

  const layout = discoverSkillReferences(dir)

  assert.ok(layout.errors.some((error) => error.relativePath === 'references/nested'))
})

test('reports non-Markdown files inside a set', (t) => {
  const dir = makeSkill(t)
  write(dir, '19.1-to-19.2/index.md')
  write(dir, '19.1-to-19.2/checklist.md')
  write(dir, '19.1-to-19.2/notes.txt', 'notes')

  const layout = discoverSkillReferences(dir)

  assert.ok(layout.errors.some((error) => error.relativePath === '19.1-to-19.2/notes.txt'))
})

test('reports unexpected top-level directories and files', (t) => {
  const dir = makeSkill(t)
  write(dir, 'misc/file.txt', 'misc')
  write(dir, 'README.md', 'readme')

  const layout = discoverSkillReferences(dir)

  assert.ok(layout.errors.some((error) => error.relativePath === 'misc'))
  assert.ok(layout.errors.some((error) => error.relativePath === 'README.md'))
})

test('reports non-file top-level and set entries', (t) => {
  const dir = makeSkill(t)
  write(dir, '19.1-to-19.2/index.md')
  write(dir, '19.1-to-19.2/checklist.md')
  fs.symlinkSync(path.join(dir, '19.1-to-19.2', 'checklist.md'), path.join(dir, '19.1-to-19.2', 'linked.md'))
  fs.symlinkSync(path.join(dir, '19.1-to-19.2', 'checklist.md'), path.join(dir, 'linked-top.md'))

  const layout = discoverSkillReferences(dir)

  assert.ok(layout.errors.some((error) => error.relativePath === 'linked-top.md'))
  assert.ok(layout.errors.some((error) => error.relativePath === '19.1-to-19.2/linked.md'))
})

test('isReferenceSetName accepts only versioned reference-set names', () => {
  assert.equal(isReferenceSetName('19.1-to-19.2'), true)
  assert.equal(isReferenceSetName('19.2-to-19.3'), true)
  assert.equal(isReferenceSetName('references'), false)
  assert.equal(isReferenceSetName('19.1'), false)
  assert.equal(isReferenceSetName('latest'), false)
  assert.equal(isReferenceSetName('19.1-to-19'), false)
})
