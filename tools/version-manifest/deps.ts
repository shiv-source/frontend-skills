import fs from 'node:fs'
import path from 'node:path'
import { parseAllDocuments } from 'yaml'
import type { FrontendSkillsLock } from '../shared/version-manifest.ts'

export interface DepsPackageJson {
  name: 'frontend-skills-example-deps'
  version: '0.0.0'
  private: true
  dependencies: Record<string, string>
}

/** Build the generated example dependency package from the manifest. */
export function expectedDepsPackageJson(lock: FrontendSkillsLock): DepsPackageJson {
  const dependencies: Record<string, string> = {}
  for (const pkg of [...lock.packages].sort((a, b) => a.name.localeCompare(b.name))) {
    dependencies[pkg.name] = pkg.verified
  }
  return { name: 'frontend-skills-example-deps', version: '0.0.0', private: true, dependencies }
}

/** Treat a JSON value as a string-keyed object map when possible. */
function dependencyMap(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

/** Parse pnpm-lock.yaml importers across all documents in the lockfile. */
function parsePnpmImporters(text: string): Record<string, unknown> | null {
  try {
    const importers: Record<string, unknown> = {}
    for (const doc of parseAllDocuments(text)) {
      const value: unknown = doc.toJS()
      if (typeof value !== 'object' || value === null || Array.isArray(value)) continue
      const docImporters = dependencyMap((value as Record<string, unknown>).importers)
      if (docImporters === null) continue
      for (const [name, raw] of Object.entries(docImporters)) {
        const existing = dependencyMap(importers[name]) ?? {}
        const incoming = dependencyMap(raw) ?? {}
        importers[name] = { ...existing, ...incoming }
      }
    }
    return importers
  } catch {
    return null
  }
}

/** Check a frozen lockfile reference version against an exact manifest version. */
function matchesPnpmVersion(value: unknown, version: string): boolean {
  return typeof value === 'string' && (value === version || value.startsWith(`${version}(`))
}

/** Validate root package.json devDependencies against the pnpm root importer. */
export function validateRootLockfile(rootPackage: unknown, lockText: string): string[] {
  const importers = parsePnpmImporters(lockText)
  if (importers === null) return ['pnpm-lock.yaml could not be parsed']
  const importer = dependencyMap(importers['.'])
  if (importer === null) return ['pnpm-lock.yaml has no root importer (.)']

  const rootRecord = dependencyMap(rootPackage)
  const packageDevDeps = rootRecord === null ? null : dependencyMap(rootRecord.devDependencies)
  const lockDevDeps = dependencyMap(importer.devDependencies)
  const errors: string[] = []
  const packageDeps = packageDevDeps ?? {}
  const lockedDeps = lockDevDeps ?? {}
  for (const [name, version] of Object.entries(packageDeps)) {
    const entry = dependencyMap(lockedDeps[name])
    if (entry === null) {
      errors.push(`${name}: missing from pnpm-lock.yaml root importer`)
      continue
    }
    if (entry.specifier !== version) {
      errors.push(`${name}: pnpm lock root specifier expected ${String(version)}, found ${String(entry.specifier)}`)
    }
    if (!matchesPnpmVersion(entry.version, String(version))) {
      errors.push(`${name}: pnpm lock root dependency expected ${String(version)}, found ${String(entry.version)}`)
    }
  }
  for (const name of Object.keys(lockedDeps)) {
    if (!(name in packageDeps)) errors.push(`${name}: unexpected root importer dependency`)
  }
  for (const field of ['dependencies', 'optionalDependencies']) {
    const map = dependencyMap(importer[field])
    if (map !== null) {
      for (const name of Object.keys(map)) errors.push(`${name}: unexpected root importer ${field} dependency`)
    }
  }
  return errors
}

/** Validate generated example dependency package and pnpm workspace lockfile against the manifest. */
export function validateDepsWorkspace(root: string, lock: FrontendSkillsLock): string[] {
  const dir = path.join(root, 'tools/verify-examples/deps')
  const expected = expectedDepsPackageJson(lock)
  const errors: string[] = []
  let packageJson: unknown
  let lockText: string
  try {
    packageJson = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
    lockText = fs.readFileSync(path.join(root, 'pnpm-lock.yaml'), 'utf8')
  } catch (error) {
    return [`Generated example deps are unreadable: ${error instanceof Error ? error.message : String(error)}`]
  }

  const pkgRecord = dependencyMap(packageJson)
  const pkgDeps = pkgRecord === null ? null : dependencyMap(pkgRecord.dependencies)
  if (pkgRecord === null || pkgDeps === null) return ['tools/verify-examples/deps/package.json has no dependencies map']
  const expectedPkgKeys = ['dependencies', 'name', 'private', 'version']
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
  if (pkgRecord.version !== expected.version) {
    errors.push(
      `version: expected ${expected.version} in tools/verify-examples/deps/package.json, found ${String(pkgRecord.version)}`,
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

  const importers = parsePnpmImporters(lockText)
  const importer = importers === null ? null : dependencyMap(importers['tools/verify-examples/deps'])
  const rootDeps = importer === null ? null : dependencyMap(importer.dependencies)
  if (importer === null || rootDeps === null) {
    errors.push('pnpm-lock.yaml has no dependencies map for tools/verify-examples/deps')
    return errors
  }
  for (const key of Object.keys(importer)) {
    if (key !== 'dependencies') errors.push(`${key}: unexpected field on pnpm workspace importer`)
  }
  for (const [name, version] of Object.entries(expected.dependencies)) {
    const entry = dependencyMap(rootDeps[name])
    if (entry === null) {
      errors.push(`${name}: missing from pnpm-lock.yaml importer`)
      continue
    }
    if (entry.specifier !== version) {
      errors.push(`${name}: pnpm lock specifier expected ${version}, found ${String(entry.specifier)}`)
    }
    if (!matchesPnpmVersion(entry.version, version)) {
      errors.push(`${name}: pnpm lock dependency expected ${version}, found ${String(entry.version)}`)
    }
  }
  for (const name of Object.keys(rootDeps)) {
    if (!(name in expected.dependencies)) errors.push(`${name}: unexpected pnpm lock dependency`)
  }
  return errors
}
