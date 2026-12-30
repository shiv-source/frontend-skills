import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { runCli } from '../cli.ts'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

function sink() {
  let out = ''
  let err = ''
  return {
    stdout: { write: (chunk: string) => (out += chunk) },
    stderr: { write: (chunk: string) => (err += chunk) },
    out: () => out,
    err: () => err,
  }
}

test('--help prints usage and exits 0 without reading files', () => {
  const io = sink()
  const code = runCli(['--help'], {
    cwd: '/does/not/exist',
    stdout: io.stdout,
    stderr: io.stderr,
  })
  assert.equal(code, 0)
  assert.match(io.out(), /--write/)
  assert.match(io.out(), /--help/)
  assert.equal(io.err(), '')
})

test('default run validates the repository manifest and exits 0', () => {
  const io = sink()
  const code = runCli([], { cwd: repoRoot, stdout: io.stdout, stderr: io.stderr })
  assert.equal(code, 0, io.err())
  assert.match(io.out(), /Manifest valid: \d+ packages/)
})

test('default run exits 1 when the manifest is missing', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'version-cli-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const io = sink()
  const code = runCli([], { cwd: root, stdout: io.stdout, stderr: io.stderr })
  assert.equal(code, 1)
  assert.match(io.err(), /frontend-skills-lock\.json/)
})
