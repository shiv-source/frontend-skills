import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import type { FrontendSkillsLock } from '../../shared/version-manifest.ts'
import { validateDocDrift } from '../drift.ts'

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
      skills: ['react-migration'],
    },
  ],
}

function writeFile(root: string, relative: string, content: string): void {
  const full = path.join(root, relative)
  fs.mkdirSync(path.dirname(full), { recursive: true })
  fs.writeFileSync(full, content)
}

function tempRoot(t: TestContext): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'drift-reference-set-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  writeFile(root, 'docs/research/version-matrix.md', '| Package | Version |\n| --- | --- |\n| `react` | **19.3.1** |\n')
  writeFile(root, 'docs/authoring.md', '## Version gates\n\nNo rows.\n')
  writeFile(root, 'skills/react-migration/SKILL.md', '**Version:** React 19.3.1.\n')
  return root
}

function writeIndex(root: string, version: string): void {
  writeFile(
    root,
    'skills/react-migration/19.1-to-19.2/index.md',
    `# Upgrade\n\n**Version:** ${version}.\n\n## Read this when\n\n- Loading.\n\n## Sources\n\n- [React](https://react.dev) (accessed 2026-12-30).\n`,
  )
}

function writePart(root: string, version: string): void {
  writeFile(
    root,
    'skills/react-migration/19.1-to-19.2/checklist.md',
    `# Checklist\n\n**Version:** ${version}.\n\n## Read this when\n\n- Checking.\n\n## Sources\n\n- [React](https://react.dev) (accessed 2026-12-30).\n`,
  )
}

test('root-set non-exact version lines are not drift tokens', (t) => {
  const root = tempRoot(t)
  writeIndex(root, 'React 19.2.x')
  writePart(root, 'React 19.2.x')

  assert.deepEqual(validateDocDrift(root, lock), [])
})

test('root-set index exact unverified version fails and names the index path', (t) => {
  const root = tempRoot(t)
  writeIndex(root, 'React 19.2.9')
  writePart(root, 'React 19.2.x')

  const errors = validateDocDrift(root, lock)
  assert.ok(
    errors.some((error) => /skills\/react-migration\/19\.1-to-19\.2\/index\.md/.test(error) && /19\.2\.9/.test(error)),
  )
})

test('root-set part exact unverified version fails and names the part path', (t) => {
  const root = tempRoot(t)
  writeIndex(root, 'React 19.2.x')
  writePart(root, 'React 19.2.9')

  const errors = validateDocDrift(root, lock)
  assert.ok(
    errors.some(
      (error) => /skills\/react-migration\/19\.1-to-19\.2\/checklist\.md/.test(error) && /19\.2\.9/.test(error),
    ),
  )
})

test('root-set verified exact version passes', (t) => {
  const root = tempRoot(t)
  writeIndex(root, 'React 19.2.x')
  writePart(root, 'React 19.3.1')

  assert.deepEqual(validateDocDrift(root, lock), [])
})
