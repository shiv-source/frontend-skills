import assert from 'node:assert/strict'
import { test } from 'node:test'
import { expectedDepsPackageJson, validateDepsWorkspace } from '../deps.ts'
import { depsWorkspace, expectedLockfile, testLock } from './fixtures.ts'

test('expected deps package uses exact manifest versions sorted by name', () => {
  const pkg = expectedDepsPackageJson(testLock)
  assert.deepEqual(pkg.dependencies, { '@types/react': '19.3.4', react: '19.3.1' })
  assert.deepEqual(Object.keys(pkg.dependencies), ['@types/react', 'react'])
  assert.equal(pkg.private, true)
})

test('missing package in generated package.json reports drift', (t) => {
  const good = expectedDepsPackageJson(testLock)
  const pkg = { ...good, dependencies: { react: '19.3.1' } }
  const root = depsWorkspace(t, pkg, expectedLockfile(good.dependencies))
  const errors = validateDepsWorkspace(root, testLock)
  assert.ok(errors.some((error) => /@types\/react/.test(error)))
})
