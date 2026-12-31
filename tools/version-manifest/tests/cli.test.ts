import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadLock } from '../../shared/version-manifest.ts'
import { runCli, type ManifestCliOptions } from '../cli.ts'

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

function fakeRegistry(overrides: Record<string, string[]> = {}): typeof fetch {
  const lock = loadLock(repoRoot)
  const byName = new Map(lock.packages.map((pkg) => [pkg.name, [pkg.verified]]))
  return (async (input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    const name = decodeURIComponent(new URL(url).pathname.slice(1))
    const versions = overrides[name] ?? byName.get(name) ?? []
    return new Response(JSON.stringify({ versions: Object.fromEntries(versions.map((version) => [version, {}])) }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }) as typeof fetch
}

function options(io: ReturnType<typeof sink>, extra: Partial<ManifestCliOptions> = {}): ManifestCliOptions {
  return { cwd: repoRoot, stdout: io.stdout, stderr: io.stderr, fetchImpl: fakeRegistry(), ...extra }
}

function copyRepo(t: TestContext): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'manifest-cli-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  for (const entry of [
    'frontend-skills-lock.json',
    'pnpm-lock.yaml',
    'package.json',
    'schemas',
    'docs',
    'skills',
    'tools/verify-examples/deps/package.json',
  ]) {
    fs.cpSync(path.join(repoRoot, entry), path.join(root, entry), { recursive: true })
  }
  return root
}

test('--help prints text usage and exits 0', async () => {
  const io = sink()
  const code = await runCli(['--help'], options(io))
  assert.equal(code, 0)
  assert.match(io.out(), /--text/)
  assert.match(io.out(), /--fail-on-outdated/)
  assert.match(io.out(), /--write/)
  assert.equal(io.err(), '')
})

test('default output is JSON and reports a current manifest', async () => {
  const io = sink()
  const code = await runCli([], options(io))
  assert.equal(code, 0, io.err())
  const report = JSON.parse(io.out()) as Record<string, any>
  assert.equal(report.schemaVersion, 1)
  assert.equal(report.command, 'validate:manifest')
  assert.equal(report.manifest, 'frontend-skills-lock.json')
  assert.equal(report.valid, true)
  assert.equal(report.upToDate, true)
  assert.equal(report.outdatedCount, 0)
  assert.equal(report.packageCount, report.packages.length)
  assert.deepEqual(report.errors, [])
  for (const check of ['schema', 'deps', 'root', 'drift', 'freshness']) {
    assert.equal(report.checks[check].ok, true, `${check} should be ok`)
    assert.deepEqual(report.checks[check].errors, [])
  }
  const react = report.packages.find((entry: Record<string, any>) => entry.name === 'react')
  assert.equal(react.status, 'current')
  assert.deepEqual(react.updates, [])
})

test('reports outdated packages per release line in JSON and exits 0 by default', async () => {
  const io = sink()
  const fetchImpl = fakeRegistry({ react: ['19.3.1', '19.3.2', '19.4.0', '20.0.0'] })
  const code = await runCli([], options(io, { fetchImpl }))
  assert.equal(code, 0)
  const report = JSON.parse(io.out()) as Record<string, any>
  assert.equal(report.valid, true)
  assert.equal(report.upToDate, false)
  assert.equal(report.outdatedCount, 1)
  const react = report.packages.find((entry: Record<string, any>) => entry.name === 'react')
  assert.equal(react.status, 'outdated')
  assert.equal(react.latest, '20.0.0')
  assert.equal(react.inLineLatest, '19.3.2')
  assert.deepEqual(react.updates, [
    { line: '19.3.x', version: '19.3.2', kind: 'in-line' },
    { line: '19.4.x', version: '19.4.0', kind: 'new-line' },
    { line: '20.0.x', version: '20.0.0', kind: 'new-line' },
  ])
})

test('--fail-on-outdated exits 1 when a package is behind', async () => {
  const io = sink()
  const fetchImpl = fakeRegistry({ react: ['19.3.1', '19.3.2'] })
  const code = await runCli(['--fail-on-outdated'], options(io, { fetchImpl }))
  assert.equal(code, 1)
  const report = JSON.parse(io.out()) as Record<string, any>
  assert.equal(report.outdatedCount, 1)
})

test('--text prints the human checklist and freshness summary', async () => {
  const io = sink()
  const fetchImpl = fakeRegistry({ react: ['19.3.1', '20.0.0'] })
  const code = await runCli(['--text'], options(io, { fetchImpl }))
  assert.equal(code, 0)
  assert.match(io.out(), /Manifest valid: \d+ packages/)
  assert.match(io.out(), /npm freshness: 1 package\(s\) behind/)
  assert.match(io.out(), /react: verified 19\.3\.1 \(line 19\.3\.x\)/)
  assert.equal(io.out().trimStart().startsWith('{'), false)
})

test('validation failures produce JSON with valid false and exit 1', async (t) => {
  const root = copyRepo(t)
  const pkgPath = path.join(root, 'package.json')
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as Record<string, any>
  pkg.devDependencies.react = '19.3.1'
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')
  const io = sink()
  const code = await runCli([], options(io, { cwd: root }))
  assert.equal(code, 1)
  const report = JSON.parse(io.out()) as Record<string, any>
  assert.equal(report.valid, false)
  assert.equal(report.checks.root.ok, false)
  assert.ok(report.checks.root.errors.some((error: string) => /react/.test(error)))
  assert.ok(report.errors.length > 0)
})

test('registry failures produce JSON with freshness errors and exit 1', async () => {
  const io = sink()
  const fetchImpl = (async () => new Response('down', { status: 503 })) as typeof fetch
  const code = await runCli([], options(io, { fetchImpl }))
  assert.equal(code, 1)
  const report = JSON.parse(io.out()) as Record<string, any>
  assert.equal(report.checks.freshness.ok, false)
  assert.equal(report.upToDate, false)
  assert.ok(report.checks.freshness.errors.some((error: string) => /503/.test(error)))
})

test('missing manifest produces a JSON error report and exits 1', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'manifest-missing-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const io = sink()
  const code = await runCli([], { cwd: root, stdout: io.stdout, stderr: io.stderr, fetchImpl: fakeRegistry() })
  assert.equal(code, 1)
  const report = JSON.parse(io.out()) as Record<string, any>
  assert.equal(report.valid, false)
  assert.ok(report.errors.some((error: string) => /frontend-skills-lock\.json/.test(error)))
})

test('--write runs the sync command then validates', async (t) => {
  const root = copyRepo(t)
  const io = sink()
  const calls: Array<{ args: string[]; cwd: string }> = []
  const code = await runCli(['--write'], {
    cwd: root,
    stdout: io.stdout,
    stderr: io.stderr,
    fetchImpl: fakeRegistry(),
    runPnpm: (args, cwd) => {
      calls.push({ args, cwd })
      return { status: 0 }
    },
  })
  assert.equal(code, 0, io.err())
  assert.equal(calls.length, 2)
  assert.deepEqual(calls[0].args.slice(0, 2), ['install', '--lockfile-only'])
  assert.deepEqual(calls[1].args, ['install', '--frozen-lockfile'])
})
