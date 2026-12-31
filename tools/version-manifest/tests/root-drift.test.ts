import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { FrontendSkillsLock } from '../../shared/version-manifest.ts'
import { validateRootTooling } from '../validate.ts'

const lock: FrontendSkillsLock = {
  schemaVersion: 1,
  description: 'Tracked skill package versions.',
  packages: [
    {
      name: 'typescript',
      line: '7.1.x',
      verified: '7.1.2',
      verifiedAt: '2026-12-30T00:00:00.000Z',
      releaseUrl: 'https://example.com/releases',
      sourceUrl: 'https://example.com/source',
      skills: ['react'],
    },
    {
      name: '@types/node',
      line: '26.6.x',
      verified: '26.6.12',
      verifiedAt: '2026-12-30T00:00:00.000Z',
      releaseUrl: 'https://example.com/releases',
      sourceUrl: 'https://example.com/source',
      skills: ['react'],
    },
    {
      name: 'react',
      line: '19.3.x',
      verified: '19.3.1',
      verifiedAt: '2026-12-30T00:00:00.000Z',
      releaseUrl: 'https://example.com/releases',
      sourceUrl: 'https://example.com/source',
      skills: ['react'],
    },
  ],
}

function rootPackage(devDependencies: Record<string, string>) {
  return { name: 'frontend-skills', devDependencies }
}

const allowedTooling = {
  ajv: '8.21.0',
  semver: '7.8.6',
  '@types/semver': '7.8.0',
  typescript: '7.1.2',
  tsx: '4.23.18',
  prettier: '3.10.3',
  'markdownlint-cli2': '0.25.0',
  husky: '9.1.7',
  yaml: '2.9.1',
  '@types/node': '26.6.12',
}

test('allowed repository tooling with matching shared versions passes', () => {
  assert.deepEqual(validateRootTooling(rootPackage(allowedTooling), lock), [])
})

test('shared root tooling version drift fails naming both versions', () => {
  const errors = validateRootTooling(rootPackage({ ...allowedTooling, typescript: '7.1.1' }), lock)
  assert.equal(errors.length, 1)
  assert.match(errors[0], /typescript/)
  assert.match(errors[0], /7\.1\.1/)
  assert.match(errors[0], /7\.1\.2/)
})

test('manifest-owned example packages are rejected in root devDependencies', () => {
  const errors = validateRootTooling(rootPackage({ ...allowedTooling, react: '19.3.1' }), lock)
  assert.ok(errors.some((error) => /react/.test(error) && /root devDependencies/.test(error)))
})

test('root dependencies, optionalDependencies, and peerDependencies must be empty', () => {
  for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    const root = { ...rootPackage(allowedTooling), [field]: { react: '19.3.1' } }
    const errors = validateRootTooling(root, lock)
    assert.ok(
      errors.some((error) => error.includes('react') && error.includes(field)),
      `${field} entry should be rejected`,
    )
  }
})
