import fs from 'node:fs'
import path from 'node:path'
import { parseAllDocuments } from 'yaml'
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

/** Parse pnpm-lock.yaml importers across all documents in the lockfile. */
function parsePnpmImporters(text: string): Record<string, unknown> | null {
  try {
    const importers: Record<string, unknown> = {}
    for (const doc of parseAllDocuments(text)) {
      const value: unknown = doc.toJS()
      if (typeof value !== 'object' || value === null || Array.isArray(value)) continue
      const docImporters = dependencyMap((value as Record<string, unknown>).importers)
      if (docImporters !== null) Object.assign(importers, docImporters)
    }
    return importers
  } catch {
    return null
  }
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
    const resolved = entry.version
    if (typeof resolved !== 'string' || (resolved !== version && !resolved.startsWith(`${version}(`))) {
      errors.push(`${name}: pnpm lock dependency expected ${version}, found ${String(resolved)}`)
    }
  }
  for (const name of Object.keys(rootDeps)) {
    if (!(name in expected.dependencies)) errors.push(`${name}: unexpected pnpm lock dependency`)
  }
  return errors
}
