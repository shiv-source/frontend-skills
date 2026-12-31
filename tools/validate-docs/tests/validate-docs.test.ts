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

test('missing documentation files are skipped', (t) => {
  const root = createTempRepo(t)
  const { files, errors } = validateDocs(root)
  assert.deepEqual(files, [])
  assert.deepEqual(errors, [])
})

test('existing documentation with resolving links passes', (t) => {
  const root = createTempRepo(t)
  fs.mkdirSync(path.join(root, 'docs'))
  fs.writeFileSync(path.join(root, 'CLAUDE.md'), '# Claude\n\nSee [docs](docs/index.md).\n')
  fs.writeFileSync(path.join(root, 'docs', 'index.md'), '# Docs\n\nSee [home](../CLAUDE.md).\n')
  const { errors } = validateDocs(root)
  assert.deepEqual(errors, [])
})

test('broken documentation links fail with file and rule', (t) => {
  const root = createTempRepo(t)
  fs.mkdirSync(path.join(root, 'docs'))
  fs.writeFileSync(path.join(root, 'docs', 'index.md'), '# Docs\n\nSee [missing](missing.md).\n')
  const { errors } = validateDocs(root)
  assert.equal(errors.length, 1)
  assert.equal(errors[0].rule, 'docs-link')
  assert.match(errors[0].message, /missing\.md/)
})

test('links inside code fences and inline code are ignored', (t) => {
  const root = createTempRepo(t)
  fs.mkdirSync(path.join(root, 'docs'))
  fs.writeFileSync(
    path.join(root, 'docs', 'index.md'),
    '# Docs\n\nUse `[link](missing.md)` syntax.\n\n```md\n[example](missing.md)\n```\n',
  )
  const { errors } = validateDocs(root)
  assert.deepEqual(errors, [])
})

test('excluded directories are not scanned', (t) => {
  const root = createTempRepo(t)
  for (const dir of ['.agents/skills', '.claude', '.plans', 'node_modules/pkg']) {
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

test('registered migration plan links are validated', (t) => {
  const root = createTempRepo(t)
  fs.mkdirSync(path.join(root, '.plan'), { recursive: true })
  fs.writeFileSync(path.join(root, '.plan', 'REACT-MIGRATION-PLAN.md'), '# Plan\n\nSee [missing](missing.md).\n')
  const broken = validateDocs(root)
  assert.ok(broken.errors.some((error) => error.rule === 'docs-link' && /REACT-MIGRATION-PLAN\.md/.test(error.file)))

  fs.writeFileSync(path.join(root, '.plan', 'PLAN.md'), '# Main plan\n')
  fs.writeFileSync(path.join(root, '.plan', 'REACT-MIGRATION-PLAN.md'), '# Plan\n\nSee [main](PLAN.md).\n')
  assert.deepEqual(validateDocs(root).errors, [])
})

test('unregistered Markdown files under .plan are not discovered', (t) => {
  const root = createTempRepo(t)
  fs.mkdirSync(path.join(root, '.plan'), { recursive: true })
  fs.writeFileSync(path.join(root, '.plan', 'OTHER.md'), '# Other\n\nSee [missing](missing.md).\n')
  const result = validateDocs(root)
  assert.equal(
    result.files.some((file) => file.endsWith('.plan/OTHER.md')),
    false,
  )
  assert.deepEqual(result.errors, [])
})

test('broken and valid fragment anchors are validated', (t) => {
  const root = createTempRepo(t)
  fs.mkdirSync(path.join(root, 'docs'))
  fs.writeFileSync(
    path.join(root, 'docs', 'index.md'),
    '# Docs\n\n## Route the task\n\nSee [good](#route-the-task), [same file](index.md#route-the-task), and [bad](#missing-anchor).\n',
  )
  const { errors } = validateDocs(root)
  assert.ok(errors.some((error) => error.rule === 'docs-anchor' && /missing-anchor/.test(error.message)))
  assert.equal(
    errors.some((error) => /route-the-task/.test(error.message)),
    false,
  )
})
