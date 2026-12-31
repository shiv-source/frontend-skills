import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url))
const skillRoot = path.join(repoRoot, 'skills', 'react-migration')

function read(relativePath: string): string {
  return fs.readFileSync(path.join(skillRoot, relativePath), 'utf8')
}

test('verified-window rule separates older starts from later targets', () => {
  const skill = fs.readFileSync(path.join(skillRoot, 'SKILL.md'), 'utf8')
  assert.doesNotMatch(skill, /If start predates the floor or target resolves later/)
  assert.match(skill, /Later target:/)
  assert.match(skill, /Older start:/)
})

test('index routes each change ID to one owner and deprecations do not duplicate other owners', () => {
  const index192 = read('19.1-to-19.2/index.md')
  const deprecations192 = read('19.1-to-19.2/deprecations-and-removals.md')
  assert.equal((index192.match(/R19\.2-05/g) ?? []).length, 1)
  assert.doesNotMatch(deprecations192, /R19\.2-05|eslint-plugin-react-hooks/)

  const index193 = read('19.2-to-19.3/index.md')
  const deprecations193 = read('19.2-to-19.3/deprecations-and-removals.md')
  assert.doesNotMatch(index193, /old wording/i)
  assert.doesNotMatch(deprecations193, /R19\.3-11|useActionState|form state/i)

  const index190 = read('19.0-to-19.1/index.md')
  assert.equal((index190.match(/R19\.1-08/g) ?? []).length, 1)
  const deprecations190 = read('19.0-to-19.1/deprecations-and-removals.md')
  assert.doesNotMatch(deprecations190, /R19\.1-0[56]/)

  const index183 = read('18.3-to-19.0/index.md')
  assert.equal((index183.match(/R19\.0-08/g) ?? []).length, 1)
  const deprecations183 = read('18.3-to-19.0/deprecations-and-removals.md')
  assert.doesNotMatch(deprecations183, /R19\.0-(0[4-9]|1[0-5])/)
})
