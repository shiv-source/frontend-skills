import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { validateLock } from '../validate.ts'
import { manifest } from './fixtures.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const schema: unknown = JSON.parse(fs.readFileSync(path.join(root, 'schemas/frontend-skills-lock.schema.json'), 'utf8'))

test('valid manifest passes schema and semver line validation', () => {
  assert.deepEqual(validateLock(manifest(), schema, ['react']), [])
})

test('verified version outside the declared line fails naming package and line', () => {
  const errors = validateLock(
    manifest([{ name: 'react', description: 'react package.', line: '19.4.x', verified: '19.3.1', skills: ['react'] }]),
    schema,
    ['react'],
  )
  assert.equal(errors.length, 1)
  assert.match(errors[0], /react/)
  assert.match(errors[0], /19\.4\.x/)
})

test('missing schemaVersion fails', () => {
  const errors = validateLock({ updatedAt: '2026-12-30', packages: {} }, schema, ['react'])
  assert.ok(errors.some((error) => /schemaVersion/.test(error)))
})

test('array packages fail the object-keyed schema', () => {
  const errors = validateLock(
    {
      schemaVersion: 1,
      updatedAt: '2026-12-30',
      packages: [
        { name: 'react', description: 'react package.', line: '19.3.x', verified: '19.3.1', skills: ['react'] },
      ],
    },
    schema,
    ['react'],
  )
  assert.ok(errors.some((error) => /packages/.test(error)))
})

test('missing package description fails schema', () => {
  const raw = manifest()
  const { description: _description, ...withoutDescription } = raw.packages.react
  const errors = validateLock({ ...raw, packages: { react: withoutDescription } }, schema, ['react'])
  assert.ok(errors.some((entry) => /description/.test(entry)))
})

test('unknown package entry fields fail schema', () => {
  const raw = manifest()
  const error = { ...raw, packages: { react: { ...raw.packages.react, name: 'react' } } }
  const errors = validateLock(error, schema, ['react'])
  assert.ok(errors.some((entry) => /additional properties/.test(entry)))
})
