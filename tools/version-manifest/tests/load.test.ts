import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadLock } from '../../shared/version-manifest.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

function createManifestFixtureRepo(t: TestContext, manifest: unknown): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'version-lock-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  fs.writeFileSync(path.join(dir, 'frontend-skills-lock.json'), JSON.stringify(manifest))
  return dir
}

interface RawManifestFixture {
  schemaVersion: number
  description: string
  packages: Record<string, Record<string, unknown>>
}

function createRawManifest(): RawManifestFixture {
  return {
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
  }
}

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

test('loadLock rejects unknown package fields including an overriding name', (t) => {
  const manifest = createRawManifest()
  manifest.packages.react = { ...manifest.packages.react, name: 'evil' }
  assert.throws(() => loadLock(createManifestFixtureRepo(t, manifest)), /does not match the frontend skills lock shape/)
})

test('loadLock rejects unknown root fields', (t) => {
  const manifest = { ...createRawManifest(), extra: true }
  assert.throws(() => loadLock(createManifestFixtureRepo(t, manifest)), /does not match the frontend skills lock shape/)
})
