import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { runCli } from '../cli.ts'
import { validateDocs } from '../validator.ts'

function createTempRepo(t: TestContext): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-validator-test-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  return root
}

function writeDocsIndex(root: string, body: string): void {
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true })
  fs.writeFileSync(
    path.join(root, 'docs', 'index.md'),
    `---\ntitle: Docs\ndescription: Test documentation.\nstatus: guide\nupdatedAt: '2027-01-01'\ntags:\n  - index\n  - navigation\nrelated:\n  - docs/index.md\n---\n\n${body}`,
  )
}

test('missing documentation files are skipped', (t) => {
  const root = createTempRepo(t)
  const { files, errors } = validateDocs(root)
  assert.deepEqual(files, [])
  assert.deepEqual(errors, [])
})

test('existing documentation with resolving links passes', (t) => {
  const root = createTempRepo(t)
  fs.writeFileSync(path.join(root, 'README.md'), '# Readme\n\nSee [docs](docs/index.md).\n')
  writeDocsIndex(root, '# Docs\n\nSee [home](../README.md).\n')
  const { errors } = validateDocs(root)
  assert.deepEqual(errors, [])
})

test('broken documentation links fail with file and rule', (t) => {
  const root = createTempRepo(t)
  writeDocsIndex(root, '# Docs\n\nSee [missing](missing.md).\n')
  const { errors } = validateDocs(root)
  assert.equal(errors.length, 1)
  assert.equal(errors[0].rule, 'docs-link')
  assert.match(errors[0].message, /missing\.md/)
})

test('invalid documentation metadata fails with docs-metadata rule', (t) => {
  const root = createTempRepo(t)
  fs.mkdirSync(path.join(root, 'docs'))
  fs.writeFileSync(path.join(root, 'docs', 'index.md'), '# Docs\n')
  const { errors } = validateDocs(root)
  assert.ok(errors.some((error) => error.rule === 'docs-metadata' && /frontmatter/i.test(error.message)))
})

test('links inside code fences and inline code are ignored', (t) => {
  const root = createTempRepo(t)
  writeDocsIndex(root, '# Docs\n\nUse `[link](missing.md)` syntax.\n\n```md\n[example](missing.md)\n```\n')
  const { errors } = validateDocs(root)
  assert.deepEqual(errors, [])
})

test('excluded directories are not scanned', (t) => {
  const root = createTempRepo(t)
  for (const dir of ['.agents/skills', '.claude', 'node_modules/pkg']) {
    fs.mkdirSync(path.join(root, dir), { recursive: true })
    fs.writeFileSync(path.join(root, dir, 'README.md'), '# Broken\n\nSee [missing](nope.md).\n')
  }
  const { errors } = validateDocs(root)
  assert.deepEqual(errors, [])
})

test('CLI exits 1 on broken links and 0 on clean docs', (t) => {
  const root = createTempRepo(t)
  fs.writeFileSync(path.join(root, 'AGENTS.md'), '# Agents\n\nSee [missing](nope.md).\n')
  let stderr = ''
  const code = runCli([], {
    cwd: root,
    stdout: { write() {} },
    stderr: {
      write(chunk: string) {
        stderr += chunk
      },
    },
  })
  assert.equal(code, 1)
  assert.match(stderr, /AGENTS\.md: \[docs-link\]/)

  fs.writeFileSync(path.join(root, 'AGENTS.md'), '# Agents\n')
  assert.equal(runCli([], { cwd: root, stdout: { write() {} }, stderr: { write() {} } }), 0)
})

test('root Markdown docs are discovered dynamically', (t) => {
  const root = createTempRepo(t)
  fs.writeFileSync(path.join(root, 'CONTRIBUTING.md'), '# Contributing\n\nSee [missing](missing.md).\n')
  const { files, errors } = validateDocs(root)
  assert.ok(files.some((file) => file.endsWith('CONTRIBUTING.md')))
  assert.ok(errors.some((error) => error.rule === 'docs-link' && /missing\.md/.test(error.message)))
})

test('broken and valid fragment anchors are validated', (t) => {
  const root = createTempRepo(t)
  writeDocsIndex(
    root,
    '# Docs\n\n## Route the task\n\nSee [good](#route-the-task), [same file](index.md#route-the-task), and [bad](#missing-anchor).\n',
  )
  const { errors } = validateDocs(root)
  assert.ok(errors.some((error) => error.rule === 'docs-anchor' && /missing-anchor/.test(error.message)))
  assert.equal(
    errors.some((error) => /route-the-task/.test(error.message)),
    false,
  )
})
