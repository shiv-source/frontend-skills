import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { LockPackage } from '../version-manifest.ts'
import { analyzePackageFreshness } from '../package-freshness.ts'

const react: LockPackage = {
  name: 'react',
  line: '19.3.x',
  verified: '19.3.1',
  verifiedAt: '2026-12-30T18:03:07.000Z',
  releaseUrl: 'https://github.com/facebook/react/releases',
  sourceUrl: 'https://github.com/facebook/react',
  skills: ['react'],
}

test('verified version with only older versions is current', () => {
  const result = analyzePackageFreshness(react, ['19.3.0', '19.3.1', '19.2.9'])
  assert.equal(result.status, 'current')
  assert.equal(result.latest, '19.3.1')
  assert.equal(result.inLineLatest, '19.3.1')
  assert.deepEqual(result.updates, [])
})

test('in-line patch produces one in-line update', () => {
  const result = analyzePackageFreshness(react, ['19.3.1', '19.3.2'])
  assert.equal(result.status, 'outdated')
  assert.equal(result.latest, '19.3.2')
  assert.equal(result.inLineLatest, '19.3.2')
  assert.deepEqual(result.updates, [{ line: '19.3.x', version: '19.3.2', kind: 'in-line' }])
})

test('updates list latest version for each newer release line', () => {
  const result = analyzePackageFreshness(react, ['19.3.2', '19.4.0', '20.0.0'])
  assert.equal(result.status, 'outdated')
  assert.equal(result.latest, '20.0.0')
  assert.equal(result.inLineLatest, '19.3.2')
  assert.deepEqual(result.updates, [
    { line: '19.3.x', version: '19.3.2', kind: 'in-line' },
    { line: '19.4.x', version: '19.4.0', kind: 'new-line' },
    { line: '20.0.x', version: '20.0.0', kind: 'new-line' },
  ])
})

test('ignores prereleases, build metadata, v-prefixed, malformed, and lower versions', () => {
  const result = analyzePackageFreshness(react, [
    '19.2.9',
    '19.3.0',
    '19.3.1',
    '19.3.3+build.1',
    'v19.3.4',
    '20.0.0-rc.1',
    'bad',
  ])
  assert.equal(result.status, 'current')
  assert.equal(result.latest, '19.3.1')
  assert.deepEqual(result.updates, [])
})

test('empty version list yields null latest versions and current status', () => {
  const result = analyzePackageFreshness(react, [])
  assert.equal(result.status, 'current')
  assert.equal(result.latest, null)
  assert.equal(result.inLineLatest, null)
  assert.deepEqual(result.updates, [])
})

test('preserves package metadata fields and group', () => {
  const grouped = { ...react, group: 'react' }
  const result = analyzePackageFreshness(grouped, ['19.3.2'])
  assert.equal(result.name, 'react')
  assert.equal(result.verifiedAt, react.verifiedAt)
  assert.equal(result.releaseUrl, react.releaseUrl)
  assert.equal(result.sourceUrl, react.sourceUrl)
  assert.deepEqual(result.skills, ['react'])
  assert.equal(result.group, 'react')
})
