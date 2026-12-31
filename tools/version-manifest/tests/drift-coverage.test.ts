import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { FrontendSkillsLock } from '../../shared/version-manifest.ts'
import { findMissingManifestSkills } from '../drift.ts'

const lock: FrontendSkillsLock = {
  schemaVersion: 1,
  description: 'Tracked skill package versions.',
  packages: [
    {
      name: 'react',
      line: '19.3.x',
      verified: '19.3.1',
      verifiedAt: '2026-12-30T00:00:00.000Z',
      releaseUrl: 'https://github.com/facebook/react/releases',
      sourceUrl: 'https://github.com/facebook/react',
      skills: ['react'],
    },
  ],
}

test('every skill directory must be listed by at least one manifest package', () => {
  assert.deepEqual(findMissingManifestSkills(['react', 'missing'], lock), ['missing'])
  assert.deepEqual(findMissingManifestSkills(['react'], lock), [])
})
