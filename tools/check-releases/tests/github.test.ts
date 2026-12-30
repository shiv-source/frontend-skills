import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createIssue, ensureLabel, listExistingIssues } from '../github.ts'
import { planIssues } from '../issues.ts'
import type { PackageUpdate } from '../analyze.ts'
import { fakeFetch, jsonResponse } from './fixtures.ts'

const update: PackageUpdate = {
  name: 'react',
  line: '19.3.x',
  verified: '19.3.1',
  targetVersion: '19.3.2',
  kind: 'in-line',
  skills: ['react'],
  releaseUrl: 'https://github.com/facebook/react/releases',
}

test('listExistingIssues paginates all states and follows Link next', async () => {
  const { fetchImpl, calls } = fakeFetch((call) => {
    if (call.url.includes('page=2')) {
      return jsonResponse([{ number: 2, state: 'closed', body: 'closed issue' }])
    }
    return jsonResponse([{ number: 1, state: 'open', body: 'open issue' }], 200, {
      link: '<https://api.github.com/repositories/1/issues?state=all&per_page=100&page=2>; rel="next"',
    })
  })
  const issues = await listExistingIssues('owner/repo', 'token', fetchImpl)
  assert.equal(calls.length, 2)
  assert.match(calls[0].url, /state=all/)
  assert.equal(calls[0].url.includes('labels='), false)
  assert.deepEqual(issues, [
    { number: 1, state: 'open', body: 'open issue' },
    { number: 2, state: 'closed', body: 'closed issue' },
  ])
})

test('listExistingIssues sends authorization and API version headers', async () => {
  const { fetchImpl, calls } = fakeFetch(() => jsonResponse([]))
  await listExistingIssues('owner/repo', 'secret-token', fetchImpl)
  assert.equal(calls[0].headers.get('authorization'), 'Bearer secret-token')
  assert.equal(calls[0].headers.get('x-github-api-version'), '2022-11-28')
  assert.ok(calls[0].signal instanceof AbortSignal)
})

test('listExistingIssues rejects when the request timeout aborts', async () => {
  let sawSignal = false
  const fetchImpl = (_input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    sawSignal = init?.signal instanceof AbortSignal
    return new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('github timed out')))
    })
  }
  await assert.rejects(listExistingIssues('owner/repo', 'token', fetchImpl as typeof fetch, 1), /github timed out/)
  assert.equal(sawSignal, true)
})

test('listExistingIssues rejects pagination links outside the GitHub API origin', async () => {
  const { fetchImpl, calls } = fakeFetch(() =>
    jsonResponse([], 200, {
      link: '<https://evil.example/repos/owner/repo/issues?page=2>; rel="next"',
    }),
  )
  await assert.rejects(listExistingIssues('owner/repo', 'secret-token', fetchImpl), /Unexpected GitHub pagination URL/)
  assert.equal(calls.length, 1)
  assert.equal(
    calls.some((call) => call.url.includes('evil.example')),
    false,
  )
})

test('listExistingIssues rejects pagination loops', async () => {
  const first = 'https://api.github.com/repos/owner/repo/issues?state=all&per_page=100'
  const second = `${first}&page=2`
  const { fetchImpl, calls } = fakeFetch((call) =>
    jsonResponse([], 200, {
      link: call.url === first ? `<${second}>; rel="next"` : `<${first}>; rel="next"`,
    }),
  )
  await assert.rejects(listExistingIssues('owner/repo', 'secret-token', fetchImpl), /pagination loop/)
  assert.equal(calls.length, 2)
})

test('listExistingIssues skips pull requests and accepts null bodies', async () => {
  const { fetchImpl } = fakeFetch(() =>
    jsonResponse([
      { number: 1, state: 'open', body: null },
      { number: 2, state: 'open', body: 'pr body', pull_request: {} },
    ]),
  )
  assert.deepEqual(await listExistingIssues('owner/repo', 'token', fetchImpl), [
    { number: 1, state: 'open', body: null },
  ])
})

test('ensureLabel creates the version-watch label when absent', async () => {
  const { fetchImpl, calls } = fakeFetch((call) => {
    if (call.method === 'GET') return jsonResponse({ message: 'Not Found' }, 404)
    return jsonResponse({ name: 'version-watch' }, 201)
  })
  await ensureLabel('owner/repo', 'token', fetchImpl)
  assert.deepEqual(
    calls.map((call) => `${call.method} ${new URL(call.url).pathname}`),
    ['GET /repos/owner/repo/labels/version-watch', 'POST /repos/owner/repo/labels'],
  )
  assert.deepEqual(calls[1].body, {
    name: 'version-watch',
    color: '0e8a16',
    description: 'Tracked dependency version update',
  })
})

test('ensureLabel accepts an existing label without posting', async () => {
  const { fetchImpl, calls } = fakeFetch(() => jsonResponse({ name: 'version-watch' }))
  await ensureLabel('owner/repo', 'token', fetchImpl)
  assert.equal(calls.length, 1)
})

test('createIssue posts title, body, and labels and returns the issue number', async () => {
  const plan = planIssues([update], [])[0]
  const { fetchImpl, calls } = fakeFetch(() => jsonResponse({ number: 42 }, 201))
  const number = await createIssue('owner/repo', 'token', plan, fetchImpl)
  assert.equal(number, 42)
  assert.equal(calls[0].method, 'POST')
  assert.equal(new URL(calls[0].url).pathname, '/repos/owner/repo/issues')
  assert.deepEqual(calls[0].body, { title: plan.title, body: plan.body, labels: plan.labels })
})

test('createIssue throws when GitHub rejects the request', async () => {
  const plan = planIssues([update], [])[0]
  const { fetchImpl } = fakeFetch(() => jsonResponse({ message: 'Forbidden' }, 403))
  await assert.rejects(createIssue('owner/repo', 'token', plan, fetchImpl), /403/)
})
