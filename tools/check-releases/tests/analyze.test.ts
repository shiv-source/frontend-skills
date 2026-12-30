import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { LockPackage } from '../../shared/version-manifest.ts'
import { analyzePackage } from '../analyze.ts'

const react: LockPackage = {
  name: 'react',
  line: '19.3.x',
  verified: '19.3.1',
  verifiedAt: '2026-12-30T00:00:00.000Z',
  releaseUrl: 'https://example.com/releases',
  sourceUrl: 'https://example.com/source',
  skills: ['react'],
}

test('detects an in-line patch update', () => {
  const updates = analyzePackage(react, ['19.3.0', '19.3.1', '19.3.2'])
  assert.deepEqual(updates, [
    {
      name: 'react',
      line: '19.3.x',
      verified: '19.3.1',
      targetVersion: '19.3.2',
      kind: 'in-line',
      skills: ['react'],
      releaseUrl: 'https://example.com/releases',
      group: undefined,
    },
  ])
})

test('detects both in-line patch and newer major line', () => {
  const updates = analyzePackage(react, ['19.3.2', '20.0.0'])
  assert.deepEqual(
    updates.map((update) => [update.targetVersion, update.kind]),
    [
      ['19.3.2', 'in-line'],
      ['20.0.0', 'new-line'],
    ],
  )
})

test('returns no updates when nothing is newer', () => {
  assert.deepEqual(analyzePackage(react, ['19.3.0', '19.3.1']), [])
})

test('ignores prereleases, build metadata, v-prefixed, malformed, and lower versions', () => {
  const updates = analyzePackage(react, ['19.3.0', '19.3.1', '20.0.0-rc.1', '19.3.3+build.1', 'v19.3.4', 'bad'])
  assert.deepEqual(updates, [])
})

test('verified version matching its line is not an update', () => {
  assert.deepEqual(analyzePackage(react, ['19.3.1']), [])
})
