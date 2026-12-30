import assert from 'node:assert/strict'
import { test } from 'node:test'
import { stringify } from 'yaml'
import { validateRootLockfile } from '../deps.ts'

function rootPackage(devDependencies: Record<string, string> = { typescript: '7.1.2', ajv: '8.21.0' }) {
  return { name: 'frontend-skills', private: true, devDependencies }
}

function lockfile(devDependencies: Record<string, string> = { typescript: '7.1.2', ajv: '8.21.0' }) {
  return stringify({
    lockfileVersion: '9.0',
    importers: {
      '.': {
        devDependencies: Object.fromEntries(
          Object.entries(devDependencies).map(([name, version]) => [name, { specifier: version, version }]),
        ),
      },
    },
  })
}

test('matching root package devDependencies and pnpm importer pass', () => {
  assert.deepEqual(validateRootLockfile(rootPackage(), lockfile()), [])
})

test('root importer version mismatch fails', () => {
  const lock = lockfile({ typescript: '7.1.1', ajv: '8.21.0' })
  const errors = validateRootLockfile(rootPackage(), lock)
  assert.ok(errors.some((error) => /typescript/.test(error) && /7\.1\.1/.test(error) && /7\.1\.2/.test(error)))
})

test('missing root importer fails', () => {
  const errors = validateRootLockfile(rootPackage(), stringify({ lockfileVersion: '9.0', importers: {} }))
  assert.ok(errors.some((error) => /root importer/.test(error)))
})

test('extra root importer dependency fails', () => {
  const lock = lockfile({ typescript: '7.1.2', ajv: '8.21.0', extra: '1.0.0' })
  const errors = validateRootLockfile(rootPackage(), lock)
  assert.ok(errors.some((error) => /extra/.test(error) && /unexpected/.test(error)))
})

test('malformed pnpm lockfile fails', () => {
  const errors = validateRootLockfile(rootPackage(), 'not: [valid')
  assert.ok(errors.some((error) => /pnpm-lock\.yaml/.test(error)))
})
