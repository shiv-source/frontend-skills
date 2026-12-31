import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { runCli } from '../cli.ts'
import { createTempRepo, defaultReference, writeSkill } from './helpers.ts'

test('CLI require-all reports missing and unexpected skills', (t) => {
  const root = createTempRepo(t)
  writeSkill(root, 'unexpected')
  let stderr = ''
  const code = runCli(['--require-all'], {
    cwd: root,
    stdout: { write() {} },
    stderr: {
      write(chunk: string) {
        stderr += chunk
      },
    },
  })
  assert.equal(code, 1)
  assert.match(stderr, /Missing required skill directory/)
  assert.match(stderr, /Unexpected skill directory/)
})

test('CLI require-all passes with the exact nine skills and isolation works', (t) => {
  const root = createTempRepo(t)
  for (const name of [
    'react',
    'react-migration',
    'nextjs',
    'accessibility',
    'web-performance',
    'redux-toolkit',
    'rtk-query',
    'tailwind-css',
    'debugging',
  ]) {
    writeSkill(root, name)
  }
  let output = ''
  const code = runCli(['--require-all'], {
    cwd: root,
    stdout: {
      write(chunk: string) {
        output += chunk
      },
    },
    stderr: {
      write(chunk: string) {
        output += chunk
      },
    },
  })
  assert.equal(code, 0, output)

  const isolationCode = runCli(['skills/react', '--isolation'], {
    cwd: root,
    stdout: { write() {} },
    stderr: { write() {} },
  })
  assert.equal(isolationCode, 0)
})

test('CLI rejects unknown flags, missing paths, and paths outside skills', (t) => {
  const root = createTempRepo(t)
  writeSkill(root)
  const sink = { write() {} }
  assert.equal(runCli(['--wat'], { cwd: root, stdout: sink, stderr: sink }), 1)
  assert.equal(runCli(['skills/missing'], { cwd: root, stdout: sink, stderr: sink }), 1)
  assert.equal(runCli(['docs'], { cwd: root, stdout: sink, stderr: sink }), 1)
})

test('zero skills is valid without require-all', (t) => {
  const root = createTempRepo(t)
  fs.mkdirSync(path.join(root, 'skills'))
  const code = runCli([], { cwd: root, stdout: { write() {} }, stderr: { write() {} } })
  assert.equal(code, 0)
})

test('CLI reports budget target warnings, freshness, and accepts --check-links', (t) => {
  const root = createTempRepo(t)
  const bigReference = defaultReference({ body: `## Guidance\n\n${'x'.repeat(8700)}` })
  writeSkill(root, 'demo', { reference: bigReference })
  let out = ''
  const sink = {
    write(chunk: string) {
      out += chunk
    },
  }
  const code = runCli([], { cwd: root, stdout: sink, stderr: sink })
  assert.equal(code, 0, out)
  assert.match(out, /Budget target warning: skills\/demo\/references\/guide\.md/)
  assert.match(out, /Freshness: 1\/1 reference\(s\) dated/)

  const emptyRoot = createTempRepo(t)
  fs.mkdirSync(path.join(emptyRoot, 'skills'), { recursive: true })
  let linkOut = ''
  const linkSink = {
    write(chunk: string) {
      linkOut += chunk
    },
  }
  assert.equal(runCli(['--check-links'], { cwd: emptyRoot, stdout: linkSink, stderr: linkSink }), 0)
  assert.match(linkOut, /Checked 0 source URL\(s\) in network mode/)
})
