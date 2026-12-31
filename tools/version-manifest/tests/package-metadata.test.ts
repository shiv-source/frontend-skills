import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { validateLock } from '../validate.ts'
import { manifest } from './fixtures.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const schema: unknown = JSON.parse(fs.readFileSync(path.join(root, 'schemas/frontend-skills-lock.schema.json'), 'utf8'))

function withReactEntry(overrides: Record<string, unknown>) {
  const raw = manifest()
  return { ...raw, packages: { react: { ...raw.packages.react, ...overrides } } }
}

test('valid per-package metadata passes', () => {
  assert.deepEqual(
    validateLock(
      withReactEntry({
        verifiedAt: '2026-12-30T00:00:00.000Z',
        releaseUrl: 'https://github.com/facebook/react/releases',
        sourceUrl: 'https://github.com/facebook/react',
      }),
      schema,
      ['react'],
    ),
    [],
  )
})

test('malformed verifiedAt fails', () => {
  const errors = validateLock(withReactEntry({ verifiedAt: '2026-12-30' }), schema, ['react'])
  assert.ok(errors.some((error) => /verifiedAt/.test(error)))
})

test('non-calendar verifiedAt fails', () => {
  const errors = validateLock(withReactEntry({ verifiedAt: '2026-02-30T00:00:00.000Z' }), schema, ['react'])
  assert.ok(errors.some((error) => /verifiedAt/.test(error) && /valid timestamp/.test(error)))
})

test('future verifiedAt fails', () => {
  const errors = validateLock(withReactEntry({ verifiedAt: '2999-01-01T00:00:00.000Z' }), schema, ['react'])
  assert.ok(errors.some((error) => /verifiedAt/.test(error) && /future/.test(error)))
})

test('malformed releaseUrl or sourceUrl fails', () => {
  const releaseErrors = validateLock(withReactEntry({ releaseUrl: 'https://[invalid' }), schema, ['react'])
  assert.ok(releaseErrors.some((error) => /releaseUrl/.test(error) && /valid HTTPS URL/.test(error)))

  const sourceErrors = validateLock(withReactEntry({ sourceUrl: 'https://[invalid' }), schema, ['react'])
  assert.ok(sourceErrors.some((error) => /sourceUrl/.test(error) && /valid HTTPS URL/.test(error)))
})
