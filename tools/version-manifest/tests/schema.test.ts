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
    manifest([
      {
        name: 'react',
        line: '19.4.x',
        verified: '19.3.1',
        skills: ['react'],
        verifiedAt: '2026-12-30T00:00:00.000Z',
        releaseUrl: 'https://github.com/facebook/react/releases',
        sourceUrl: 'https://example.com/source',
      },
    ]),
    schema,
    ['react'],
  )
  assert.equal(errors.length, 1)
  assert.match(errors[0], /react/)
  assert.match(errors[0], /19\.4\.x/)
})

test('missing schemaVersion fails', () => {
  const errors = validateLock({ packages: {} }, schema, ['react'])
  assert.ok(errors.some((error) => /schemaVersion/.test(error)))
})

test('array packages fail the object-keyed schema', () => {
  const errors = validateLock(
    {
      schemaVersion: 1,
      packages: [
        {
          name: 'react',
          line: '19.3.x',
          verified: '19.3.1',
          skills: ['react'],
          verifiedAt: '2026-12-30T00:00:00.000Z',
          releaseUrl: 'https://github.com/facebook/react/releases',
          sourceUrl: 'https://example.com/source',
        },
      ],
    },
    schema,
    ['react'],
  )
  assert.ok(errors.some((error) => /packages/.test(error)))
})

test('top-level updatedAt field is rejected', () => {
  const raw = manifest()
  const errors = validateLock({ ...raw, updatedAt: '2026-12-30T00:00:00.000Z' }, schema, ['react'])
  assert.ok(errors.some((entry) => /additional properties/.test(entry)))
})

test('missing top-level description fails schema', () => {
  const raw = manifest()
  delete (raw as Record<string, unknown>).description
  const errors = validateLock(raw, schema, ['react'])
  assert.ok(errors.some((entry) => /description/.test(entry)))
})

test('missing verifiedAt, releaseUrl, or sourceUrl fails schema', () => {
  const raw = manifest()
  for (const field of ['verifiedAt', 'releaseUrl', 'sourceUrl'] as const) {
    const entry = { ...raw.packages.react }
    delete (entry as Record<string, unknown>)[field]
    const errors = validateLock({ ...raw, packages: { react: entry } }, schema, ['react'])
    assert.ok(
      errors.some((error) => new RegExp(field).test(error)),
      `missing ${field} should fail schema`,
    )
  }
})

test('non-HTTPS releaseUrl or sourceUrl fails schema', () => {
  const raw = manifest()
  const badRelease = validateLock(
    { ...raw, packages: { react: { ...raw.packages.react, releaseUrl: 'http://example.com/releases' } } },
    schema,
    ['react'],
  )
  assert.ok(badRelease.some((entry) => /releaseUrl/.test(entry)))

  const badSource = validateLock(
    { ...raw, packages: { react: { ...raw.packages.react, sourceUrl: 'http://example.com/source' } } },
    schema,
    ['react'],
  )
  assert.ok(badSource.some((entry) => /sourceUrl/.test(entry)))
})

test('unknown package entry fields fail schema', () => {
  const raw = manifest()
  const error = { ...raw, packages: { react: { ...raw.packages.react, name: 'react' } } }
  const errors = validateLock(error, schema, ['react'])
  assert.ok(errors.some((entry) => /additional properties/.test(entry)))
})
