import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { writeDepsWorkspace } from '../cli.ts'
import { testLock } from './fixtures.ts'

function createTempRoot(t: TestContext): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'version-manifest-sync-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  return root
}

function createOutputCapture() {
  let text = ''
  return { write: (chunk: string) => (text += chunk), text: () => text }
}

test('writeDepsWorkspace regenerates files, lockfile, then installs the workspace', (t) => {
  const root = createTempRoot(t)
  const stderr = createOutputCapture()
  const calls: Array<{ args: string[]; cwd: string }> = []
  const ok = writeDepsWorkspace(root, testLock, stderr, (args, cwd) => {
    calls.push({ args, cwd })
    return { status: 0 }
  })
  assert.equal(ok, true)
  assert.equal(calls.length, 2)
  assert.deepEqual(calls[0].args.slice(0, 2), ['install', '--lockfile-only'])
  assert.deepEqual(calls[1].args, ['install', '--frozen-lockfile'])
  assert.equal(calls[0].cwd, root)
  assert.equal(calls[1].cwd, root)
  assert.match(
    fs.readFileSync(path.join(root, 'tools/verify-examples/deps/package.json'), 'utf8'),
    /frontend-skills-example-deps/,
  )
})

test('writeDepsWorkspace reports install failure', (t) => {
  const root = createTempRoot(t)
  const stderr = createOutputCapture()
  const ok = writeDepsWorkspace(root, testLock, stderr, (args) => {
    if (args.includes('--frozen-lockfile')) return { status: 1, stderr: 'network down' }
    return { status: 0 }
  })
  assert.equal(ok, false)
  assert.match(stderr.text(), /Failed to install example dependencies: network down/)
})
