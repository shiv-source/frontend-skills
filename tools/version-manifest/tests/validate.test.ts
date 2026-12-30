import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { validateLock, type LockPackage } from '../validate.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const schema: unknown = JSON.parse(fs.readFileSync(path.join(root, 'schemas/frontend-skills-lock.schema.json'), 'utf8'))

function manifest(
  packages: LockPackage[] = [{ name: 'react', line: '19.3.x', verified: '19.3.1', skills: ['react'] }],
) {
  return { schemaVersion: 1, packages }
}

test('valid manifest passes schema and semver line validation', () => {
  assert.deepEqual(validateLock(manifest(), schema, ['react']), [])
})

test('verified version outside the declared line fails naming package and line', () => {
  const errors = validateLock(
    manifest([{ name: 'react', line: '19.4.x', verified: '19.3.1', skills: ['react'] }]),
    schema,
    ['react'],
  )
  assert.equal(errors.length, 1)
  assert.match(errors[0], /react/)
  assert.match(errors[0], /19\.4\.x/)
})

test('duplicate package names fail', () => {
  const errors = validateLock(
    manifest([
      { name: 'react', line: '19.3.x', verified: '19.3.1', skills: ['react'] },
      { name: 'react', line: '19.3.x', verified: '19.3.1', skills: ['react'] },
    ]),
    schema,
    ['react'],
  )
  assert.ok(errors.some((error) => /duplicate/i.test(error) && /react/.test(error)))
})

test('unknown skill names fail', () => {
  const errors = validateLock(
    manifest([{ name: 'react', line: '19.3.x', verified: '19.3.1', skills: ['missing-skill'] }]),
    schema,
    ['react'],
  )
  assert.ok(errors.some((error) => /missing-skill/.test(error)))
})

test('missing schemaVersion fails', () => {
  const errors = validateLock({ packages: [] }, schema, ['react'])
  assert.ok(errors.some((error) => /schemaVersion/.test(error)))
})

test('loadLock parses the repository manifest', async () => {
  const { loadLock } = await import('../../shared/version-manifest.ts')
  const lock = loadLock(root)
  assert.equal(lock.schemaVersion, 1)
  assert.ok(lock.packages.some((entry) => entry.name === 'react' && entry.verified === '19.3.1'))
})
