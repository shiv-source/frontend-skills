import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runCli } from '../cli.ts'

test('--help prints usage and exits 0 without reading files', () => {
  let out = ''
  let err = ''
  const code = runCli(['--help'], {
    cwd: '/does/not/exist',
    stdout: { write: (chunk: string) => (out += chunk) },
    stderr: { write: (chunk: string) => (err += chunk) },
  })
  assert.equal(code, 0)
  assert.match(out, /--write/)
  assert.match(out, /--help/)
  assert.equal(err, '')
})
