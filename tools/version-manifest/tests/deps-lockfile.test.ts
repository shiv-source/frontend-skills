import assert from 'node:assert/strict'
import { test } from 'node:test'
import { expectedDepsPackageJson, validateDepsWorkspace } from '../deps.ts'
import { depsWorkspace, expectedLockfile, testLock } from './fixtures.ts'

test('stale lockfile version reports drift', (t) => {
  const good = expectedDepsPackageJson(testLock)
  const lockfile = expectedLockfile(good.dependencies)
  lockfile.importers['tools/verify-examples/deps'].dependencies.react = { specifier: '19.3.1', version: '19.3.0' }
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

test('extra fields on the deps lockfile importer report drift', (t) => {
  const good = expectedDepsPackageJson(testLock)
  const lockfile = expectedLockfile(good.dependencies)
  const importer = lockfile.importers['tools/verify-examples/deps'] as Record<string, unknown>
  lockfile.importers['tools/verify-examples/deps'] = {
    ...importer,
    devDependencies: { evil: { specifier: '1.0.0', version: '1.0.0' } },
  } as unknown as (typeof lockfile.importers)['tools/verify-examples/deps']
  const root = depsWorkspace(t, good, lockfile)
  const errors = validateDepsWorkspace(root, testLock)
  assert.ok(errors.some((error) => /devDependencies|unexpected/.test(error)))
})
