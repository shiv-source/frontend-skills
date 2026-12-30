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
    manifest([{ name: 'react', line: '19.4.x', verified: '19.3.1', skills: ['react'] }]),
    schema,
    ['react'],
  )
  assert.equal(errors.length, 1)
  assert.match(errors[0], /react/)
  assert.match(errors[0], /19\.4\.x/)
})

test('missing schemaVersion fails', () => {
  const errors = validateLock({ packages: [] }, schema, ['react'])
  assert.ok(errors.some((error) => /schemaVersion/.test(error)))
})
