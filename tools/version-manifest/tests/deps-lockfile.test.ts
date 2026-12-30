import assert from 'node:assert/strict'
import { test } from 'node:test'
import { expectedDepsPackageJson, validateDepsWorkspace } from '../deps.ts'
import { depsWorkspace, expectedLockfile, testLock } from './fixtures.ts'

test('stale lockfile version reports drift', (t) => {
  const good = expectedDepsPackageJson(testLock)
  const lockfile = expectedLockfile(good.dependencies)
  lockfile.packages['node_modules/react'] = { version: '19.3.0' }
  const root = depsWorkspace(t, good, lockfile)
  const errors = validateDepsWorkspace(root, testLock)
  assert.ok(errors.some((error) => /react/.test(error) && /19\.3\.1/.test(error)))
})

test('extra top-level lockfile dependency reports drift', (t) => {
  const good = expectedDepsPackageJson(testLock)
  const lockfile = expectedLockfile({ ...good.dependencies, next: '16.5.3' })
  const root = depsWorkspace(t, good, lockfile)
  const errors = validateDepsWorkspace(root, testLock)
  assert.ok(errors.some((error) => /next/.test(error)))
})

test('extra fields on the lockfile root package entry report drift', (t) => {
  const good = expectedDepsPackageJson(testLock)
  const lockfile = expectedLockfile(good.dependencies)
  const rootEntry = lockfile.packages[''] as Record<string, unknown>
  lockfile.packages[''] = { ...rootEntry, devDependencies: { evil: '1.0.0' } }
  const root = depsWorkspace(t, good, lockfile)
  const errors = validateDepsWorkspace(root, testLock)
  assert.ok(errors.some((error) => /devDependencies|unexpected/.test(error)))
})
