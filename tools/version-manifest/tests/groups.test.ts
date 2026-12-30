import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { validateLock } from '../validate.ts'
import { manifest } from './fixtures.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const schema: unknown = JSON.parse(fs.readFileSync(path.join(root, 'schemas/frontend-skills-lock.schema.json'), 'utf8'))

function pkg(name: string, line: string, verified: string, group?: string) {
  return {
    name,
    line,
    verified,
    verifiedAt: '2026-12-30T00:00:00.000Z',
    releaseUrl: 'https://example.com/releases',
    sourceUrl: 'https://example.com/source',
    skills: ['react'],
    ...(group === undefined ? {} : { group }),
  }
}

test('grouped packages with matching line and verified version pass', () => {
  const errors = validateLock(
    manifest([pkg('tailwindcss', '4.3.x', '4.3.5', 'tailwind'), pkg('@tailwindcss/cli', '4.3.x', '4.3.5', 'tailwind')]),
    schema,
    ['react'],
  )
  assert.deepEqual(errors, [])
})

test('grouped packages with differing verified versions fail', () => {
  const errors = validateLock(
    manifest([pkg('tailwindcss', '4.3.x', '4.3.5', 'tailwind'), pkg('@tailwindcss/cli', '4.3.x', '4.3.6', 'tailwind')]),
    schema,
    ['react'],
  )
  assert.ok(errors.some((error) => /tailwind/.test(error) && /4\.3\.6/.test(error) && /4\.3\.5/.test(error)))
})

test('grouped packages with differing compatibility lines fail', () => {
  const errors = validateLock(
    manifest([pkg('next', '16.5.x', '16.5.3', 'next'), pkg('@next/playwright', '16.6.x', '16.6.0', 'next')]),
    schema,
    ['react'],
  )
  assert.ok(errors.some((error) => /next/.test(error) && /16\.6\.x/.test(error) && /16\.5\.x/.test(error)))
})

test('ungrouped packages with different versions pass', () => {
  const errors = validateLock(manifest([pkg('react', '19.3.x', '19.3.1'), pkg('next', '16.5.x', '16.5.3')]), schema, [
    'react',
  ])
  assert.deepEqual(errors, [])
})
