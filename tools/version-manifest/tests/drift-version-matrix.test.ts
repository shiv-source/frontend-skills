import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { FrontendSkillsLock } from '../../shared/version-manifest.ts'
import { checkVersionMatrix, parseVersionMatrix } from '../drift.ts'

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
      name: '@types/react',
      line: '19.3.x',
      verified: '19.3.4',
      verifiedAt: '2026-12-30T00:00:00.000Z',
      releaseUrl: 'https://example.com/releases',
      sourceUrl: 'https://example.com/source',
      skills: ['react'],
    },
  ],
}

const MATRIX = `# Version Matrix

## Runtime and framework baseline

| Package / standard | Current stable | Verified requirements or notes |
| --- | --- | --- |
| \`react\` | **19.3.1** | Released 2026-10-14. |
| \`@types/react\` | **19.3.4** | React 19 types. |
| Node.js | **26.15.1** locally | Tooling inspected under Node 26.15.1. |

## Standards and metrics

| Area | Current target | Important status detail |
| --- | --- | --- |
| Accessibility | **WCAG 2.2 AA** | W3C Recommendation. |
`

test('version matrix parser reads backticked package rows only', () => {
  const parsed = parseVersionMatrix(MATRIX)
  assert.deepEqual(
    [...parsed.entries()],
    [
      ['react', '19.3.1'],
      ['@types/react', '19.3.4'],
    ],
  )
})

test('matching version matrix passes and standards rows are ignored', () => {
  assert.deepEqual(checkVersionMatrix(MATRIX, lock), [])
})

test('version matrix row with a different exact version fails', () => {
  const text = MATRIX.replace('**19.3.1**', '**19.3.0**')
  const errors = checkVersionMatrix(text, lock)
  assert.equal(errors.length, 1)
  assert.match(errors[0], /react/)
  assert.match(errors[0], /19\.3\.1/)
  assert.match(errors[0], /19\.3\.0/)
})

test('backticked package rows in unrelated sections are ignored', () => {
  const text = `${MATRIX}
## Other notes

| Package | Version |
| --- | --- |
| \`react\` | **19.9.9** |
`
  assert.deepEqual(checkVersionMatrix(text, lock), [])
  assert.equal(parseVersionMatrix(text).get('react'), '19.3.1')
})
