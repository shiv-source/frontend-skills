import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { runCli } from '../cli.ts'
import { issueMarker } from '../issues.ts'
import { fakeFetch, jsonResponse, type FetchCall } from './fixtures.ts'

function fixtureRepo(t: TestContext): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-releases-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  fs.writeFileSync(
    path.join(root, 'frontend-skills-lock.json'),
    JSON.stringify({
      $schema: './schemas/frontend-skills-lock.schema.json',
      schemaVersion: 1,
      description: 'Tracked skill package versions.',
      packages: {
        react: {
          line: '19.3.x',
          verified: '19.3.1',
          verifiedAt: '2026-12-30T00:00:00.000Z',
          releaseUrl: 'https://github.com/facebook/react/releases',
          sourceUrl: 'https://github.com/facebook/react',
          skills: ['react'],
        },
      },
    }),
  )
  return root
}

function githubHandler(existing: unknown[] = [], pages = false): (call: FetchCall) => Response {
  return (call) => {
    if (call.url.startsWith('https://registry.npmjs.org/')) {
      return jsonResponse({ versions: { '19.3.1': {}, '19.3.2': {}, '19.4.0': {} } })
    }
    if (call.url.includes('/labels/version-watch') && call.method === 'GET') {
      return jsonResponse({ name: 'version-watch' })
    }
    if (call.url.includes('/issues?')) {
      if (pages && !call.url.includes('page=2')) {
        return jsonResponse([{ number: 1, state: 'open', body: 'unrelated' }], 200, {
          link: '<https://api.github.com/repos/owner/repo/issues?state=all&per_page=100&page=2>; rel="next"',
        })
      }
      return jsonResponse(existing)
    }
    if (call.url.endsWith('/issues') && call.method === 'POST') return jsonResponse({ number: 9 }, 201)
    if (call.url.endsWith('/labels') && call.method === 'POST') return jsonResponse({ name: 'version-watch' }, 201)
    return jsonResponse({ message: 'unexpected' }, 500)
  }
}

function outputs() {
  let out = ''
  let err = ''
  return {
    stdout: { write: (chunk: string) => (out += chunk) },
    stderr: { write: (chunk: string) => (err += chunk) },
    result: () => ({ out, err }),
  }
}

test('default run prints updates and makes no GitHub write requests', async (t) => {
  const root = fixtureRepo(t)
  const io = outputs()
  const { fetchImpl, calls } = fakeFetch(githubHandler())
  const code = await runCli([], { cwd: root, ...io, env: {}, fetchImpl })
  assert.equal(code, 0)
  assert.match(io.result().out, /19\.3\.2/)
  assert.match(io.result().out, /19\.4\.0/)
  assert.equal(
    calls.some((call) => !call.url.startsWith('https://registry.npmjs.org/')),
    false,
  )
})

test('--create-issues creates each planned issue once', async (t) => {
  const root = fixtureRepo(t)
  const io = outputs()
  const { fetchImpl, calls } = fakeFetch(githubHandler())
  const code = await runCli(['--create-issues', '--repo', 'owner/repo'], {
    cwd: root,
    ...io,
    env: { GITHUB_TOKEN: 'secret-token' },
    fetchImpl,
  })
  assert.equal(code, 0)
  const posts = calls.filter((call) => call.method === 'POST' && call.url.endsWith('/issues'))
  assert.equal(posts.length, 2)
  assert.ok(posts.some((post) => JSON.stringify(post.body).includes('https://github.com/facebook/react/releases')))
  assert.match(io.result().out, /Created issue #9/)
  assert.equal(
    calls.some((call) => call.headers.get('authorization') === 'Bearer secret-token'),
    true,
  )
  assert.equal(io.result().err.includes('secret-token'), false)
})

test('existing closed issue on a paginated second page suppresses the duplicate', async (t) => {
  const root = fixtureRepo(t)
  const io = outputs()
  const existing = [
    { number: 2, state: 'closed', body: `decided\n${issueMarker('pkg:react', '19.3.2')}` },
    { number: 3, state: 'closed', body: `decided\n${issueMarker('pkg:react', '19.4.0')}` },
  ]
  const { fetchImpl, calls } = fakeFetch(githubHandler(existing, true))
  const code = await runCli(['--create-issues'], {
    cwd: root,
    ...io,
    env: { GITHUB_TOKEN: 'secret-token', GITHUB_REPOSITORY: 'owner/repo' },
    fetchImpl,
  })
  assert.equal(code, 0)
  assert.equal(
    calls.some((call) => call.method === 'POST' && call.url.endsWith('/issues')),
    false,
  )
  assert.match(io.result().out, /No new issues/)
})

test('registry failure exits 1 and creates zero issues', async (t) => {
  const root = fixtureRepo(t)
  const io = outputs()
  const { fetchImpl, calls } = fakeFetch(() => jsonResponse({ error: 'down' }, 500))
  const code = await runCli(['--create-issues'], {
    cwd: root,
    ...io,
    env: { GITHUB_TOKEN: 'secret-token', GITHUB_REPOSITORY: 'owner/repo' },
    fetchImpl,
  })
  assert.equal(code, 1)
  assert.equal(
    calls.some((call) => call.url.startsWith('https://api.github.com/')),
    false,
  )
})

test('missing token or repository exits 1 before network calls', async (t) => {
  const root = fixtureRepo(t)
  const io = outputs()
  const { fetchImpl, calls } = fakeFetch(githubHandler())
  const code = await runCli(['--create-issues'], { cwd: root, ...io, env: {}, fetchImpl })
  assert.equal(code, 1)
  assert.equal(calls.length, 0)
})

test('missing repository with token exits 1 before network calls', async (t) => {
  const root = fixtureRepo(t)
  const io = outputs()
  const { fetchImpl, calls } = fakeFetch(githubHandler())
  const code = await runCli(['--create-issues'], {
    cwd: root,
    ...io,
    env: { GITHUB_TOKEN: 'secret-token' },
    fetchImpl,
  })
  assert.equal(code, 1)
  assert.equal(calls.length, 0)
})

test('existing issue marker still suppresses creation when label was removed', async (t) => {
  const root = fixtureRepo(t)
  const io = outputs()
  const existing = [
    {
      number: 4,
      state: 'open',
      body: `handled\n${issueMarker('pkg:react', '19.3.2')}\n${issueMarker('pkg:react', '19.4.0')}`,
    },
  ]
  const { fetchImpl, calls } = fakeFetch(githubHandler(existing))
  const code = await runCli(['--create-issues'], {
    cwd: root,
    ...io,
    env: { GITHUB_TOKEN: 'secret-token', GITHUB_REPOSITORY: 'owner/repo' },
    fetchImpl,
  })
  assert.equal(code, 0)
  assert.equal(
    calls.some((call) => call.method === 'POST' && call.url.endsWith('/issues')),
    false,
  )
  assert.match(io.result().out, /No new issues/)
})

test('dry-run registry failure message does not mention creating issues', async (t) => {
  const root = fixtureRepo(t)
  const io = outputs()
  const { fetchImpl, calls } = fakeFetch(() => jsonResponse({ error: 'down' }, 500))
  const code = await runCli([], { cwd: root, ...io, env: {}, fetchImpl })
  assert.equal(code, 1)
  assert.match(io.result().err, /Release check failed/)
  assert.doesNotMatch(io.result().err, /creating issues/)
  assert.equal(calls.length, 1)
})

test('GitHub timeout while creating an issue exits 1 without leaking the token', async (t) => {
  const root = fixtureRepo(t)
  const io = outputs()
  const base = githubHandler()
  const { fetchImpl } = fakeFetch((call) => {
    if (call.method === 'POST' && call.url.endsWith('/issues')) {
      return new Promise<Response>((_resolve, reject) => {
        call.signal?.addEventListener('abort', () => reject(new Error('issue timed out')))
      })
    }
    return base(call)
  })
  const code = await runCli(['--create-issues'], {
    cwd: root,
    ...io,
    env: { GITHUB_TOKEN: 'secret-token', GITHUB_REPOSITORY: 'owner/repo' },
    fetchImpl,
    timeoutMs: 1,
  })
  assert.equal(code, 1)
  assert.match(io.result().err, /issue timed out/)
  assert.equal(io.result().err.includes('secret-token'), false)
})

test('registry timeout exits 1 and creates zero issues', async (t) => {
  const root = fixtureRepo(t)
  const io = outputs()
  const fetchImpl = (_input: string | URL | Request, init?: RequestInit): Promise<Response> =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('registry timed out')))
    })
  const code = await runCli(['--create-issues'], {
    cwd: root,
    ...io,
    env: { GITHUB_TOKEN: 'secret-token', GITHUB_REPOSITORY: 'owner/repo' },
    fetchImpl: fetchImpl as typeof fetch,
    timeoutMs: 1,
  })
  assert.equal(code, 1)
  assert.match(io.result().err, /registry timed out/)
})

test('unknown flag exits 1 with Unknown flag', async (t) => {
  const root = fixtureRepo(t)
  const io = outputs()
  const code = await runCli(['--bad'], { cwd: root, ...io, env: {} })
  assert.equal(code, 1)
  assert.match(io.result().err, /Unknown flag: --bad/)
})

test('--help prints usage and exits 0 without network calls', async (t) => {
  const root = fixtureRepo(t)
  const io = outputs()
  const { fetchImpl, calls } = fakeFetch(githubHandler())
  const code = await runCli(['--help'], { cwd: root, ...io, env: {}, fetchImpl })
  assert.equal(code, 0)
  assert.match(io.result().out, /--create-issues/)
  assert.match(io.result().out, /--repo/)
  assert.equal(calls.length, 0)
})
