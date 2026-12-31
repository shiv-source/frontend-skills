import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import {
  DesignDocStatus,
  DocsArea,
  DocsStatus,
  DocsStatusByArea,
  allowedStatusesForFile,
  docsAreaForFile,
  validateDocMetadata,
} from '../metadata.ts'

test('resolves documentation areas from repo-relative paths', () => {
  assert.equal(docsAreaForFile('docs/authoring.md'), DocsArea.Docs)
  assert.equal(docsAreaForFile('docs/design/record.md'), DocsArea.Design)
  assert.equal(docsAreaForFile('docs/tools/index.md'), DocsArea.Tools)
  assert.equal(docsAreaForFile('docs/research/react.md'), DocsArea.Research)
  assert.equal(docsAreaForFile('README.md'), null)
})

test('maps each area to its status enum', () => {
  assert.deepEqual(DocsStatusByArea[DocsArea.Docs], [DocsStatus.Normative, DocsStatus.Guide])
  assert.deepEqual(DocsStatusByArea[DocsArea.Design], [
    DesignDocStatus.Draft,
    DesignDocStatus.Proposed,
    DesignDocStatus.Approved,
    DesignDocStatus.Rejected,
    DesignDocStatus.Superseded,
  ])
  assert.deepEqual(DocsStatusByArea[DocsArea.Tools], [DocsStatus.Guide])
  assert.deepEqual(DocsStatusByArea[DocsArea.Research], [DocsStatus.Research])
  assert.deepEqual(allowedStatusesForFile('docs/research/nextjs.md'), [DocsStatus.Research])
  assert.deepEqual(allowedStatusesForFile('docs/design/record.md'), [
    DesignDocStatus.Draft,
    DesignDocStatus.Proposed,
    DesignDocStatus.Approved,
    DesignDocStatus.Rejected,
    DesignDocStatus.Superseded,
  ])
  assert.deepEqual(allowedStatusesForFile('docs/design/index.md'), [DocsStatus.Guide])
  assert.deepEqual(allowedStatusesForFile('docs/authoring.md'), [DocsStatus.Normative])
  assert.deepEqual(allowedStatusesForFile('docs/skill-architecture.md'), [DocsStatus.Normative])
  assert.deepEqual(allowedStatusesForFile('docs/metadata.md'), [DocsStatus.Normative])
  assert.deepEqual(allowedStatusesForFile('README.md'), [])
})

function createMetadataFixture(t: TestContext): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-metadata-test-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true })
  fs.writeFileSync(path.join(root, 'docs', 'index.md'), '# Docs\n')
  return root
}

function designRecord(overrides: Record<string, string> = {}): string {
  const fields = {
    title: 'Record',
    description: 'A design record.',
    status: 'approved',
    verified: "'2026-12-30'",
    updatedAt: "'2027-01-01'",
    tags: '\n  - design\n  - react',
    related: '\n  - docs/index.md',
    ...overrides,
  }
  const lines = Object.entries(fields)
    .filter(([, value]) => value !== '')
    .map(([key, value]) => `${key}:${value.startsWith('\n') ? value : ` ${value}`}`)
  return `---\n${lines.join('\n')}\n---\n\n# Record\n`
}

test('valid design metadata passes', (t) => {
  const root = createMetadataFixture(t)
  assert.deepEqual(validateDocMetadata('docs/design/record.md', designRecord(), root), [])
})

test('quoted dates with inline comments and flow mappings pass', (t) => {
  const root = createMetadataFixture(t)
  assert.deepEqual(
    validateDocMetadata('docs/design/record.md', designRecord({ updatedAt: "'2027-01-01' # edited" }), root),
    [],
  )
  const flow = `---
{
  title: Record,
  description: 'A design record.',
  status: approved,
  verified: '2026-12-30',
  updatedAt: '2027-01-01',
  tags: [design, react],
  related: [docs/index.md]
}
---

# Record
`
  assert.deepEqual(validateDocMetadata('docs/design/record.md', flow, root), [])
})

test('normative owner documents require normative status', (t) => {
  const root = createMetadataFixture(t)
  for (const file of ['docs/authoring.md', 'docs/skill-architecture.md', 'docs/metadata.md']) {
    const errors = validateDocMetadata(file, designRecord({ status: 'guide' }), root)
    assert.ok(
      errors.some((error) => /"status" must be one of: normative/.test(error.message)),
      `${file} should reject status: guide`,
    )
  }
})

test('metadata outside docs/ is not validated', (t) => {
  const root = createMetadataFixture(t)
  assert.deepEqual(validateDocMetadata('README.md', '# Readme\n', root), [])
})

test('missing or malformed frontmatter fails', (t) => {
  const root = createMetadataFixture(t)
  assert.match(validateDocMetadata('docs/design/record.md', '# Record\n', root)[0].message, /Missing YAML frontmatter/)
  const malformed = designRecord().replace('title: Record', 'title: [broken')
  assert.match(validateDocMetadata('docs/design/record.md', malformed, root)[0].message, /Invalid YAML frontmatter/)
})

test('metadata rejects invalid fields, values, tags, and dates', (t) => {
  const root = createMetadataFixture(t)
  const messages = (content: string): string[] =>
    validateDocMetadata('docs/design/record.md', content, root).map((error) => error.message)

  assert.ok(
    messages(designRecord({ extra: 'nope' })).some((message) => /Unknown frontmatter field "extra"/.test(message)),
  )
  assert.ok(messages(designRecord({ status: 'guide' })).some((message) => /"status" must be one of/.test(message)))
  assert.ok(messages(designRecord({ title: 'Other' })).some((message) => /must match the H1/.test(message)))
  assert.ok(messages(designRecord({ verified: "'2026-02-30'" })).some((message) => /ISO YYYY-MM-DD/.test(message)))
  assert.ok(messages(designRecord({ verified: '2026-12-30' })).some((message) => /quoted ISO/.test(message)))
  assert.ok(messages(designRecord({ tags: '\n  - design' })).some((message) => /two to four tags/.test(message)))
  assert.ok(messages(designRecord({ tags: '\n  - design\n  - Not-Tag' })).some((message) => /kebab-case/.test(message)))
  assert.ok(
    messages(designRecord({ tags: '\n  - design\n  - unknown' })).some((message) => /tag vocabulary/.test(message)),
  )
  assert.ok(
    messages(designRecord({ related: '\n  - docs/missing.md' })).some((message) => /does not exist/.test(message)),
  )
  assert.ok(
    messages(designRecord({ related: '\n  - ../outside.md' })).some((message) => /repo-root-relative/.test(message)),
  )
})

test('research-only fields are rejected outside docs/research/', (t) => {
  const root = createMetadataFixture(t)
  const errors = validateDocMetadata('docs/design/record.md', designRecord({ target: 'React 19.3' }), root)
  assert.ok(errors.some((error) => /"target" is only allowed in docs\/research\//.test(error.message)))
})
