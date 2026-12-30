import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import type { FrontendSkillsLock } from '../../shared/version-manifest.ts'
import { checkReferenceVersionLine, validateDocDrift } from '../drift.ts'

const lock: FrontendSkillsLock = {
  schemaVersion: 1,
  description: 'Tracked skill package versions.',
  packages: [
    {
      name: 'next',
      line: '16.5.x',
      verified: '16.5.3',
      verifiedAt: '2026-12-30T00:00:00.000Z',
      releaseUrl: 'https://github.com/vercel/next.js/releases',
      sourceUrl: 'https://github.com/vercel/next.js',
      skills: ['nextjs'],
    },
    {
      name: 'typescript',
      line: '7.1.x',
      verified: '7.1.2',
      verifiedAt: '2026-12-30T00:00:00.000Z',
      releaseUrl: 'https://github.com/microsoft/TypeScript/releases',
      sourceUrl: 'https://github.com/microsoft/TypeScript',
      skills: ['nextjs'],
    },
  ],
}

test('reference version line matching manifest versions passes, ignoring Node floor', () => {
  const text = '**Version:** Next.js 16.5.3 (App Router), Node.js ≥ 20.9.0, TypeScript 7.1.2 (strict).\n'
  assert.deepEqual(checkReferenceVersionLine(text, 'nextjs', lock), [])
})

test('stale reference version fails', () => {
  const text = '**Version:** Next.js 16.4.0, TypeScript 7.1.2 (strict).\n'
  const errors = checkReferenceVersionLine(text, 'nextjs', lock)
  assert.equal(errors.length, 1)
  assert.match(errors[0], /16\.4\.0/)
})

function writeFile(root: string, relative: string, content: string): void {
  const full = path.join(root, relative)
  fs.mkdirSync(path.dirname(full), { recursive: true })
  fs.writeFileSync(full, content)
}

function tempRoot(t: TestContext): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'drift-reference-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  return root
}

test('validateDocDrift checks reference version lines', (t) => {
  const root = tempRoot(t)
  writeFile(root, 'docs/research/version-matrix.md', '| Package | Version |\n| --- | --- |\n| `next` | **16.5.3** |\n')
  writeFile(root, 'docs/authoring.md', '## Version gates\n\nNo rows.\n')
  writeFile(root, 'skills/nextjs/SKILL.md', '**Version:** Next.js 16.5.3, TypeScript 7.1.2.\n')
  writeFile(root, 'skills/nextjs/references/guide.md', '# Guide\n\n**Version:** Next.js 16.5.3, TypeScript 7.0.0.\n')
  const errors = validateDocDrift(root, lock)
  assert.ok(errors.some((error) => /references\/guide\.md/.test(error) && /7\.0\.0/.test(error)))
})
