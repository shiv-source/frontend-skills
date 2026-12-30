import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { validateLock } from '../validate.ts'
import { manifest } from './fixtures.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const schema: unknown = JSON.parse(fs.readFileSync(path.join(root, 'schemas/frontend-skills-lock.schema.json'), 'utf8'))

function withUpdatedAt(updatedAt: unknown) {
  return { ...manifest(), updatedAt }
}

test('valid ISO timestamp updatedAt passes', () => {
  assert.deepEqual(validateLock(withUpdatedAt('2026-12-30T00:00:00.000Z'), schema, ['react']), [])
})

test('missing updatedAt fails', () => {
  const raw = manifest()
  delete (raw as Record<string, unknown>).updatedAt
  const errors = validateLock(raw, schema, ['react'])
  assert.ok(errors.some((error) => /updatedAt/.test(error)))
})

test('date-only updatedAt fails', () => {
  const errors = validateLock(withUpdatedAt('2026-12-30'), schema, ['react'])
  assert.ok(errors.some((error) => /updatedAt/.test(error)))
})

test('malformed updatedAt fails', () => {
  const errors = validateLock(withUpdatedAt('30-12-2026T00:00:00.000Z'), schema, ['react'])
  assert.ok(errors.some((error) => /updatedAt/.test(error)))
})

test('non-calendar updatedAt fails', () => {
  const errors = validateLock(withUpdatedAt('2026-02-30T00:00:00.000Z'), schema, ['react'])
  assert.ok(errors.some((error) => /updatedAt/.test(error) && /valid timestamp/.test(error)))
})

test('future updatedAt fails', () => {
  const errors = validateLock(withUpdatedAt('2999-01-01T00:00:00.000Z'), schema, ['react'])
  assert.ok(errors.some((error) => /updatedAt/.test(error) && /future/.test(error)))
})
