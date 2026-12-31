import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { FrontendSkillsLock } from '../../shared/version-manifest.ts'
import { checkSkillVersionLine } from '../drift.ts'

const lock: FrontendSkillsLock = {
  schemaVersion: 1,
  description: 'Tracked skill package versions.',
  packages: [
    {
      name: 'react',
      line: '19.3.x',
      verified: '19.3.1',
      verifiedAt: '2026-12-30T00:00:00.000Z',
      releaseUrl: 'https://example.com/releases',
      sourceUrl: 'https://example.com/source',
      skills: ['react'],
    },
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
      name: 'axe-core',
      line: '4.14.x',
      verified: '4.14.1',
      verifiedAt: '2026-12-30T00:00:00.000Z',
      releaseUrl: 'https://example.com/releases',
      sourceUrl: 'https://example.com/source',
      skills: ['accessibility'],
    },
  ],
}

test('matching skill version line passes', () => {
  const text = '**Version:** React 19.3.1, TypeScript 7.1.2 (strict).\n'
  assert.deepEqual(checkSkillVersionLine(text, 'react', lock), [])
})

test('wrapped skill version continuation line is read', () => {
  const text = '**Version:** React 19.3.1,\nTypeScript 7.1.2 (strict).\n\n## Project check\n'
  assert.deepEqual(checkSkillVersionLine(text, 'react', lock), [])
})

test('stale version on a wrapped continuation line fails', () => {
  const text = '**Version:** React 19.3.1,\nTypeScript 7.0.0 (strict).\n\n## Project check\n'
  const errors = checkSkillVersionLine(text, 'react', lock)
  assert.equal(errors.length, 1)
  assert.match(errors[0], /7\.0\.0/)
})

test('stale skill exact version fails', () => {
  const text = '**Version:** React 19.3.0, TypeScript 7.1.2 (strict).\n'
  const errors = checkSkillVersionLine(text, 'react', lock)
  assert.equal(errors.length, 1)
  assert.match(errors[0], /react/)
  assert.match(errors[0], /19\.3\.0/)
})

test('standards-only skill version lines pass without package semver', () => {
  const text = '**Version:** WCAG 2.2 AA, WAI-ARIA 1.2, axe-core.\n'
  assert.deepEqual(checkSkillVersionLine(text, 'accessibility', lock), [])
})
