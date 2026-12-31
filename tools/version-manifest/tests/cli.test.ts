import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { fileURLToPath } from 'node:url'
import { isJsonObject } from '../../shared/json.ts'
import { loadLock } from '../../shared/version-manifest.ts'
import { runCli, type ManifestCliOptions } from '../cli.ts'
import type { ManifestReport } from '../report.ts'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

function createOutputCapture() {
  let out = ''
  let err = ''
  return {
    stdout: { write: (chunk: string) => (out += chunk) },
    stderr: { write: (chunk: string) => (err += chunk) },
    out: () => out,
    err: () => err,
  }
}

function createFakeRegistry(overrides: Record<string, string[]> = {}): typeof fetch {
  const lock = loadLock(repoRoot)
  const byName = new Map(lock.packages.map((pkg) => [pkg.name, [pkg.verified]]))
  const fetchImpl: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    const name = decodeURIComponent(new URL(url).pathname.slice(1))
    const versions = overrides[name] ?? byName.get(name) ?? []
    return new Response(JSON.stringify({ versions: Object.fromEntries(versions.map((version) => [version, {}])) }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  return fetchImpl
}

function createCliOptions(
  io: ReturnType<typeof createOutputCapture>,
  extra: Partial<ManifestCliOptions> = {},
): ManifestCliOptions {
  return { cwd: repoRoot, stdout: io.stdout, stderr: io.stderr, fetchImpl: createFakeRegistry(), ...extra }
}

interface TestPackageJson {
  devDependencies: Record<string, string>
}

interface GitHubCall {
  url: string
  method: string
  headers: Headers
  body?: Record<string, unknown>
}

function createFakeServices(
  registryOverrides: Record<string, string[]> = {},
  existingIssues: unknown[] = [],
): {
  fetchImpl: typeof fetch
  githubCalls: GitHubCall[]
  registryCalls: string[]
} {
  const registry = createFakeRegistry(registryOverrides)
  const githubCalls: GitHubCall[] = []
  const registryCalls: string[] = []
  let nextIssue = 42
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    if (url.startsWith('https://registry.npmjs.org/')) {
      registryCalls.push(url)
      return registry(input, init)
    }
    const method = init?.method ?? 'GET'
    const headers = new Headers(init?.headers)
    const parsedBody: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined
    const body = isJsonObject(parsedBody) ? parsedBody : undefined
    githubCalls.push({ url, method, headers, body })
    if (url.includes('/issues?')) return new Response(JSON.stringify(existingIssues), { status: 200 })
    if (url.includes('/labels/version-watch') && method === 'GET') {
      return new Response(JSON.stringify({ name: 'version-watch' }), { status: 200 })
    }
    if (url.endsWith('/issues') && method === 'POST') {
      return new Response(JSON.stringify({ number: nextIssue++ }), { status: 201 })
    }
    if (url.endsWith('/labels') && method === 'POST') {
      return new Response(JSON.stringify({ name: 'version-watch' }), { status: 201 })
    }
    return new Response(JSON.stringify({ message: 'unexpected' }), { status: 500 })
  }
  return { fetchImpl, githubCalls, registryCalls }
}

function copyRepositoryFixture(t: TestContext): string {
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
  const io = createOutputCapture()
  const code = await runCli(['--help'], createCliOptions(io))
  assert.equal(code, 0)
  assert.match(io.out(), /--text/)
  assert.match(io.out(), /--fail-on-outdated/)
  assert.match(io.out(), /--create-issues/)
  assert.match(io.out(), /--write/)
  assert.equal(io.err(), '')
})

test('default output is JSON and reports a current manifest', async () => {
  const io = createOutputCapture()
  const code = await runCli([], createCliOptions(io))
  assert.equal(code, 0, io.err())
  const report = JSON.parse(io.out()) as ManifestReport
  assert.equal(report.schemaVersion, 1)
  assert.equal(report.command, 'validate:manifest')
  assert.equal(report.manifest, 'frontend-skills-lock.json')
  assert.equal(report.valid, true)
  assert.equal(report.upToDate, true)
  assert.equal(report.outdatedCount, 0)
  assert.equal(report.packageCount, report.packages.length)
  assert.deepEqual(report.errors, [])
  const checkIds: ReadonlyArray<keyof ManifestReport['checks']> = ['schema', 'deps', 'root', 'drift', 'freshness']
  for (const check of checkIds) {
    assert.equal(report.checks[check].ok, true, `${check} should be ok`)
    assert.deepEqual(report.checks[check].errors, [])
  }
  const react = report.packages.find((entry) => entry.name === 'react')
  assert.ok(react)
  assert.equal(react.status, 'current')
  assert.deepEqual(react.updates, [])
})

test('reports outdated packages per release line in JSON and exits 0 by default', async () => {
  const io = createOutputCapture()
  const fetchImpl = createFakeRegistry({ react: ['19.3.1', '19.3.2', '19.4.0', '20.0.0'] })
  const code = await runCli([], createCliOptions(io, { fetchImpl }))
  assert.equal(code, 0)
  const report = JSON.parse(io.out()) as ManifestReport
  assert.equal(report.valid, true)
  assert.equal(report.upToDate, false)
  assert.equal(report.outdatedCount, 1)
  const react = report.packages.find((entry) => entry.name === 'react')
  assert.ok(react)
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
  const io = createOutputCapture()
  const fetchImpl = createFakeRegistry({ react: ['19.3.1', '19.3.2'] })
  const code = await runCli(['--fail-on-outdated'], createCliOptions(io, { fetchImpl }))
  assert.equal(code, 1)
  const report = JSON.parse(io.out()) as ManifestReport
  assert.equal(report.outdatedCount, 1)
})

test('--text prints the human checklist and freshness summary', async () => {
  const io = createOutputCapture()
  const fetchImpl = createFakeRegistry({ react: ['19.3.1', '20.0.0'] })
  const code = await runCli(['--text'], createCliOptions(io, { fetchImpl }))
  assert.equal(code, 0)
  assert.match(io.out(), /Manifest valid: \d+ packages/)
  assert.match(io.out(), /npm freshness: 1 package\(s\) behind/)
  assert.match(io.out(), /react: verified 19\.3\.1 \(line 19\.3\.x\)/)
  assert.equal(io.out().trimStart().startsWith('{'), false)
})

test('validation failures produce JSON with valid false and exit 1', async (t) => {
  const root = copyRepositoryFixture(t)
  const pkgPath = path.join(root, 'package.json')
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as TestPackageJson
  pkg.devDependencies.react = '19.3.1'
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')
  const io = createOutputCapture()
  const code = await runCli([], createCliOptions(io, { cwd: root }))
  assert.equal(code, 1)
  const report = JSON.parse(io.out()) as ManifestReport
  assert.equal(report.valid, false)
  assert.equal(report.checks.root.ok, false)
  assert.ok(report.checks.root.errors.some((error) => /react/.test(error)))
  assert.ok(report.errors.length > 0)
})

test('registry failures produce JSON with freshness errors and exit 1', async () => {
  const io = createOutputCapture()
  const fetchImpl: typeof fetch = async () => new Response('down', { status: 503 })
  const code = await runCli([], createCliOptions(io, { fetchImpl }))
  assert.equal(code, 1)
  const report = JSON.parse(io.out()) as ManifestReport
  assert.equal(report.checks.freshness.ok, false)
  assert.equal(report.upToDate, false)
  assert.ok(report.checks.freshness.errors.some((error) => /503/.test(error)))
})

test('missing manifest produces a JSON error report and exits 1', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'manifest-missing-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const io = createOutputCapture()
  const code = await runCli([], { cwd: root, stdout: io.stdout, stderr: io.stderr, fetchImpl: createFakeRegistry() })
  assert.equal(code, 1)
  const report = JSON.parse(io.out()) as ManifestReport
  assert.equal(report.valid, false)
  assert.ok(report.errors.some((error) => /frontend-skills-lock\.json/.test(error)))
})

test('--create-issues creates one issue per react target version', async () => {
  const io = createOutputCapture()
  const { fetchImpl, githubCalls } = createFakeServices({ react: ['19.3.1', '19.3.2', '19.4.0', '20.0.0'] })
  const code = await runCli(
    ['--create-issues'],
    createCliOptions(io, {
      fetchImpl,
      env: { GITHUB_TOKEN: 'secret-token', GITHUB_REPOSITORY: 'owner/repo' },
    }),
  )
  assert.equal(code, 0, io.err())
  const report = JSON.parse(io.out()) as ManifestReport
  assert.deepEqual(report.issues, { created: [42, 43, 44], skipped: [] })
  const posts = githubCalls.filter((call) => call.method === 'POST' && call.url.endsWith('/issues'))
  assert.equal(posts.length, 3)
  assert.ok(
    posts.some((call) => JSON.stringify(call.body).includes('react') && JSON.stringify(call.body).includes('20.0.0')),
  )
  assert.equal(
    githubCalls.some((call) => call.headers.get('authorization') === 'Bearer secret-token'),
    true,
  )
})

test('--create-issues combines lockstep group packages at the same target version', async () => {
  const io = createOutputCapture()
  const overrides = Object.fromEntries(
    [
      'tailwindcss',
      '@tailwindcss/cli',
      '@tailwindcss/postcss',
      '@tailwindcss/turbopack',
      '@tailwindcss/vite',
      '@tailwindcss/webpack',
    ].map((name) => [name, ['4.3.5', '4.3.6']]),
  )
  const { fetchImpl, githubCalls } = createFakeServices(overrides)
  const code = await runCli(
    ['--create-issues'],
    createCliOptions(io, {
      fetchImpl,
      env: { GITHUB_TOKEN: 'secret-token', GITHUB_REPOSITORY: 'owner/repo' },
    }),
  )
  assert.equal(code, 0, io.err())
  const report = JSON.parse(io.out()) as ManifestReport
  assert.deepEqual(report.issues, { created: [42], skipped: [] })
  const posts = githubCalls.filter((call) => call.method === 'POST' && call.url.endsWith('/issues'))
  assert.equal(posts.length, 1)
  const body = String(posts[0].body?.body)
  assert.match(body, /tailwindcss/)
  assert.match(body, /@tailwindcss\/cli/)
  assert.match(body, /group:tailwind@4\.3\.6/)
})

test('--create-issues dedupes open and closed markers', async () => {
  const io = createOutputCapture()
  const { fetchImpl, githubCalls } = createFakeServices({ react: ['19.3.1', '19.3.2', '20.0.0'] }, [
    { number: 1, state: 'open', body: '<!-- version-watch:pkg:react@19.3.2 -->' },
    { number: 2, state: 'closed', body: '<!-- version-watch:pkg:react@20.0.0 -->' },
  ])
  const code = await runCli(
    ['--create-issues'],
    createCliOptions(io, {
      fetchImpl,
      env: { GITHUB_TOKEN: 'secret-token', GITHUB_REPOSITORY: 'owner/repo' },
    }),
  )
  assert.equal(code, 0)
  const report = JSON.parse(io.out()) as ManifestReport
  assert.deepEqual(report.issues, {
    created: [],
    skipped: ['<!-- version-watch:pkg:react@19.3.2 -->', '<!-- version-watch:pkg:react@20.0.0 -->'],
  })
  assert.equal(
    githubCalls.some((call) => call.method === 'POST' && call.url.endsWith('/issues')),
    false,
  )
})

test('--create-issues without token or repository exits 1 before any network call', async () => {
  const io = createOutputCapture()
  const { fetchImpl, githubCalls, registryCalls } = createFakeServices()
  const code = await runCli(['--create-issues'], createCliOptions(io, { fetchImpl, env: {} }))
  assert.equal(code, 1)
  const report = JSON.parse(io.out()) as ManifestReport
  assert.equal(report.valid, false)
  assert.ok(report.errors.some((error) => /GITHUB_TOKEN/.test(error)))
  assert.deepEqual(report.issues, { created: [], skipped: [] })
  assert.equal(githubCalls.length, 0)
  assert.equal(registryCalls.length, 0)
})

test('--create-issues creates nothing when validation fails', async (t) => {
  const root = copyRepositoryFixture(t)
  const pkgPath = path.join(root, 'package.json')
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as TestPackageJson
  pkg.devDependencies.react = '19.3.1'
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')
  const io = createOutputCapture()
  const { fetchImpl, githubCalls } = createFakeServices({ react: ['19.3.1', '19.3.2'] })
  const code = await runCli(
    ['--create-issues'],
    createCliOptions(io, {
      cwd: root,
      fetchImpl,
      env: { GITHUB_TOKEN: 'secret-token', GITHUB_REPOSITORY: 'owner/repo' },
    }),
  )
  assert.equal(code, 1)
  const report = JSON.parse(io.out()) as ManifestReport
  assert.equal(report.valid, false)
  assert.deepEqual(report.issues, { created: [], skipped: [] })
  assert.equal(githubCalls.length, 0)
})

test('--create-issues creates nothing when freshness fails', async () => {
  const io = createOutputCapture()
  const { fetchImpl, githubCalls } = createFakeServices()
  const failing: typeof fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    if (url.startsWith('https://registry.npmjs.org/')) return new Response('down', { status: 503 })
    return fetchImpl(input, init)
  }
  const code = await runCli(
    ['--create-issues'],
    createCliOptions(io, {
      fetchImpl: failing,
      env: { GITHUB_TOKEN: 'secret-token', GITHUB_REPOSITORY: 'owner/repo' },
    }),
  )
  assert.equal(code, 1)
  const report = JSON.parse(io.out()) as ManifestReport
  assert.equal(report.checks.freshness.ok, false)
  assert.deepEqual(report.issues, { created: [], skipped: [] })
  assert.equal(githubCalls.length, 0)
})

test('--write runs the sync command then validates', async (t) => {
  const root = copyRepositoryFixture(t)
  const io = createOutputCapture()
  const calls: Array<{ args: string[]; cwd: string }> = []
  const code = await runCli(['--write'], {
    cwd: root,
    stdout: io.stdout,
    stderr: io.stderr,
    fetchImpl: createFakeRegistry(),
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
