import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { FrontendSkillsLock } from '../../shared/version-manifest.ts'
import { checkAuthoringVersionGates, parseAuthoringVersionGates } from '../drift.ts'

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
  ],
}

const AUTHORING = `# Authoring Guide

## Version gates

| Skill | Target baseline | Floor for current guidance |
| --- | --- | --- |
| \`react\` | React and React DOM 19.3.x | 19.3+; route older projects to the upgrade guide |
| \`accessibility\` | WCAG 2.2 AA / WAI-ARIA 1.2 | Standards-based; versions independent of packages |
| \`debugging\` | Current stable framework/tool lines | Use version-matched docs |
`

test('authoring parser reads baseline lines only for package-backed rows', () => {
  const parsed = parseAuthoringVersionGates(AUTHORING)
  assert.deepEqual([...parsed.entries()], [['react', ['19.3.x']]])
})

test('matching authoring baseline passes and standards rows are skipped', () => {
  assert.deepEqual(checkAuthoringVersionGates(AUTHORING, lock), [])
})

test('stale authoring baseline line fails', () => {
  const text = AUTHORING.replace('React and React DOM 19.3.x', 'React and React DOM 19.4.x')
  const errors = checkAuthoringVersionGates(text, lock)
  assert.equal(errors.length, 1)
  assert.match(errors[0], /react/)
  assert.match(errors[0], /19\.4\.x/)
})

test('backticked rows in unrelated sections are ignored', () => {
  const text = `${AUTHORING}
## Other table

| Skill | Baseline |
| --- | --- |
| \`react\` | React 19.9.x |
`
  assert.deepEqual(checkAuthoringVersionGates(text, lock), [])
  assert.deepEqual(parseAuthoringVersionGates(text).get('react'), ['19.3.x'])
})
