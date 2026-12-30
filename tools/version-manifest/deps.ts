import fs from 'node:fs'
import path from 'node:path'
import type { FrontendSkillsLock } from '../shared/version-manifest.ts'

export interface DepsPackageJson {
  name: 'frontend-skills-example-deps'
  private: true
  dependencies: Record<string, string>
}

/** Build the generated example dependency package from the manifest. */
export function expectedDepsPackageJson(lock: FrontendSkillsLock): DepsPackageJson {
  const dependencies: Record<string, string> = {}
  for (const pkg of [...lock.packages].sort((a, b) => a.name.localeCompare(b.name))) {
    dependencies[pkg.name] = pkg.verified
  }
  return { name: 'frontend-skills-example-deps', private: true, dependencies }
}

/** Treat a JSON value as a string-keyed object map when possible. */
function dependencyMap(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

/** Validate generated example dependency package and lockfile against the manifest. */
export function validateDepsWorkspace(root: string, lock: FrontendSkillsLock): string[] {
  const dir = path.join(root, 'tools/verify-examples/deps')
  const expected = expectedDepsPackageJson(lock)
  const errors: string[] = []
  let packageJson: unknown
  let lockfile: unknown
  try {
    packageJson = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
    lockfile = JSON.parse(fs.readFileSync(path.join(dir, 'package-lock.json'), 'utf8'))
  } catch (error) {
    return [`Generated example deps are unreadable: ${error instanceof Error ? error.message : String(error)}`]
  }

  const pkgRecord = dependencyMap(packageJson)
  const pkgDeps = pkgRecord === null ? null : dependencyMap(pkgRecord.dependencies)
  if (pkgRecord === null || pkgDeps === null) return ['tools/verify-examples/deps/package.json has no dependencies map']
  const expectedPkgKeys = ['dependencies', 'name', 'private']
  for (const key of Object.keys(pkgRecord)) {
    if (!expectedPkgKeys.includes(key)) {
      errors.push(`${key}: unexpected top-level field in tools/verify-examples/deps/package.json`)
    }
  }
  for (const key of expectedPkgKeys) {
    if (!(key in pkgRecord)) errors.push(`${key}: missing from tools/verify-examples/deps/package.json`)
  }
  if (pkgRecord.name !== expected.name) {
    errors.push(
      `name: expected ${expected.name} in tools/verify-examples/deps/package.json, found ${String(pkgRecord.name)}`,
    )
  }
  if (pkgRecord.private !== true) {
    errors.push(`private: expected true in tools/verify-examples/deps/package.json, found ${String(pkgRecord.private)}`)
  }
  for (const [name, version] of Object.entries(expected.dependencies)) {
    if (!(name in pkgDeps)) errors.push(`${name}: missing from tools/verify-examples/deps/package.json`)
    else if (pkgDeps[name] !== version) {
      errors.push(`${name}: expected ${version} in package.json, found ${String(pkgDeps[name])}`)
    }
  }
  for (const name of Object.keys(pkgDeps)) {
    if (!(name in expected.dependencies)) {
      errors.push(`${name}: unexpected dependency in tools/verify-examples/deps/package.json`)
    }
  }

  const lockRecord = dependencyMap(lockfile)
  const packages = lockRecord === null ? null : dependencyMap(lockRecord.packages)
  const rootPackage = packages === null ? null : dependencyMap(packages[''])
  const rootDeps = rootPackage === null ? null : dependencyMap(rootPackage.dependencies)
  if (packages === null || rootDeps === null) {
    errors.push('tools/verify-examples/deps/package-lock.json has no root dependencies map')
    return errors
  }
  for (const key of Object.keys(rootPackage ?? {})) {
    if (key !== 'name' && key !== 'dependencies') {
      errors.push(`${key}: unexpected field on lockfile root package entry`)
    }
  }
  if (rootPackage?.name !== expected.name) {
    errors.push(`name: lockfile root package expected ${expected.name}, found ${String(rootPackage?.name)}`)
  }
  for (const [name, version] of Object.entries(expected.dependencies)) {
    if (rootDeps[name] !== version) {
      errors.push(`${name}: lockfile root dependency expected ${version}, found ${String(rootDeps[name])}`)
    }
    const entry = dependencyMap(packages[`node_modules/${name}`])
    if (entry === null) errors.push(`${name}: missing from lockfile packages`)
    else if (entry.version !== version) {
      errors.push(`${name}: lockfile package expected ${version}, found ${String(entry.version)}`)
    }
  }
  for (const name of Object.keys(rootDeps)) {
    if (!(name in expected.dependencies)) errors.push(`${name}: unexpected lockfile root dependency`)
  }
  return errors
}
