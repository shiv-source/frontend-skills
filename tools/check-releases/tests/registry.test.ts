import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fetchPackageVersions } from '../registry.ts'
import { fakeFetch, jsonResponse } from './fixtures.ts'

test('fetchPackageVersions returns registry version keys and encodes scoped names', async () => {
  const { fetchImpl, calls } = fakeFetch(() => jsonResponse({ versions: { '1.0.0': {}, '1.1.0': {} } }))
  assert.deepEqual(await fetchPackageVersions('@scope/pkg', fetchImpl), ['1.0.0', '1.1.0'])
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://registry.npmjs.org/%40scope%2Fpkg')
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
