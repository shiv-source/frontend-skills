import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fetchPackageVersions, REQUEST_TIMEOUT_MS, timeoutSignal } from '../npm-registry.ts'
import { fakeFetch, jsonResponse } from './fixtures.ts'

test('fetchPackageVersions returns registry version keys and encodes scoped names', async () => {
  const { fetchImpl, calls } = fakeFetch(() => jsonResponse({ versions: { '1.0.0': {}, '1.1.0': {} } }))
  assert.deepEqual(await fetchPackageVersions('@scope/pkg', fetchImpl), ['1.0.0', '1.1.0'])
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://registry.npmjs.org/%40scope%2Fpkg')
  assert.ok(calls[0].signal instanceof AbortSignal)
})

test('fetchPackageVersions throws on non-2xx responses', async () => {
  const { fetchImpl } = fakeFetch(() => jsonResponse({ error: 'not found' }, 404))
  await assert.rejects(fetchPackageVersions('react', fetchImpl), /react.*404/)
})

test('fetchPackageVersions throws when the registry payload has no versions map', async () => {
  const { fetchImpl } = fakeFetch(() => jsonResponse({ name: 'react' }))
  await assert.rejects(fetchPackageVersions('react', fetchImpl), /versions/)
})

test('fetchPackageVersions throws on invalid JSON', async () => {
  const { fetchImpl } = fakeFetch(() => new Response('not json', { status: 200 }))
  await assert.rejects(fetchPackageVersions('react', fetchImpl), /JSON|Unexpected/)
})

test('fetchPackageVersions passes an aborting timeout signal', async () => {
  let sawSignal = false
  const fetchImpl = (_input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    sawSignal = init?.signal instanceof AbortSignal
    return new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('timed out')))
    })
  }
  await assert.rejects(fetchPackageVersions('react', fetchImpl as typeof fetch, 1), /timed out/)
  assert.equal(sawSignal, true)
})

test('timeoutSignal uses the shared default timeout constant', () => {
  assert.equal(REQUEST_TIMEOUT_MS, 30_000)
  assert.ok(timeoutSignal(1) instanceof AbortSignal)
})
