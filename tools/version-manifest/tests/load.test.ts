import assert from 'node:assert/strict'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadLock } from '../../shared/version-manifest.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

test('loadLock parses the repository manifest and normalizes sorted packages', () => {
  const lock = loadLock(root)
  assert.equal(lock.schemaVersion, 1)
  assert.equal(lock.description, 'Tracks package versions targeted and verified by the frontend engineering skills.')
  assert.ok(
    lock.packages.some(
      (entry) =>
        entry.name === 'react' &&
        entry.verified === '19.3.1' &&
        entry.verifiedAt === '2026-12-30T18:03:07.000Z' &&
        entry.releaseUrl === 'https://github.com/facebook/react/releases' &&
        entry.sourceUrl === 'https://github.com/facebook/react',
    ),
  )
  assert.deepEqual(
    lock.packages.map((entry) => entry.name),
    [...lock.packages.map((entry) => entry.name)].sort(),
  )
})
