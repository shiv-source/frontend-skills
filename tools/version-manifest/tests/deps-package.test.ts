import assert from 'node:assert/strict'
import { test } from 'node:test'
import { expectedDepsPackageJson, validateDepsWorkspace } from '../deps.ts'
import { depsWorkspace, expectedLockfile, testLock } from './fixtures.ts'

test('expected deps package uses exact manifest versions sorted by name', () => {
  const pkg = expectedDepsPackageJson(testLock)
  assert.deepEqual(pkg.dependencies, { '@types/react': '19.3.4', react: '19.3.1' })
  assert.deepEqual(Object.keys(pkg.dependencies), ['@types/react', 'react'])
  assert.equal(pkg.private, true)
  assert.equal(pkg.version, '0.0.0')
})

test('missing package in generated package.json reports drift', (t) => {
  const good = expectedDepsPackageJson(testLock)
  const pkg = { ...good, dependencies: { react: '19.3.1' } }
  const root = depsWorkspace(t, pkg, expectedLockfile(good.dependencies))
  const errors = validateDepsWorkspace(root, testLock)
  assert.ok(errors.some((error) => /@types\/react/.test(error)))
})

test('extra top-level keys in generated package.json are rejected', (t) => {
  const good = expectedDepsPackageJson(testLock)
  const pkg = { ...good, scripts: { postinstall: 'echo unsafe' } }
  const root = depsWorkspace(t, pkg, expectedLockfile(good.dependencies))
  const errors = validateDepsWorkspace(root, testLock)
  assert.ok(errors.some((error) => /scripts/.test(error)))
})

test('private false in generated package.json is rejected', (t) => {
  const good = expectedDepsPackageJson(testLock)
  const pkg = { ...good, private: false }
  const root = depsWorkspace(t, pkg, expectedLockfile(good.dependencies))
  const errors = validateDepsWorkspace(root, testLock)
  assert.ok(errors.some((error) => /private/.test(error)))
})

test('wrong package version in generated package.json is rejected', (t) => {
  const good = expectedDepsPackageJson(testLock)
  const pkg = { ...good, version: '1.0.0' }
  const root = depsWorkspace(t, pkg, expectedLockfile(good.dependencies))
  const errors = validateDepsWorkspace(root, testLock)
  assert.ok(errors.some((error) => /version/.test(error)))
})

test('wrong package name in generated package.json is rejected', (t) => {
  const good = expectedDepsPackageJson(testLock)
  const pkg = { ...good, name: 'other-package' }
  const root = depsWorkspace(t, pkg, expectedLockfile(good.dependencies))
  const errors = validateDepsWorkspace(root, testLock)
  assert.ok(errors.some((error) => /name/.test(error)))
})
