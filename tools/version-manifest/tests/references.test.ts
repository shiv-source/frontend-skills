import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { validateLock } from '../validate.ts'
import { manifest } from './fixtures.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const schema: unknown = JSON.parse(fs.readFileSync(path.join(root, 'schemas/frontend-skills-lock.schema.json'), 'utf8'))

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
