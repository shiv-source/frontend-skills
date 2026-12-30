import fs from 'node:fs'
import path from 'node:path'

/** One tracked package in frontend-skills-lock.json. */
export interface LockPackage {
  name: string
  line: string
  verified: string
  verifiedAt: string
  releaseUrl: string
  sourceUrl: string
  skills: string[]
  group?: string
}

/** Parsed frontend-skills-lock.json manifest. */
export interface FrontendSkillsLock {
  schemaVersion: 1
  description: string
  packages: LockPackage[]
}

interface RawPackageEntry {
  line: string
  verified: string
  verifiedAt: string
  releaseUrl: string
  sourceUrl: string
  skills: string[]
  group?: string
}

interface RawFrontendSkillsLock {
  schemaVersion: 1
  description: string
  packages: Record<string, RawPackageEntry>
}

const ROOT_KEYS = new Set(['$schema', 'schemaVersion', 'description', 'packages'])
const PACKAGE_KEYS = new Set(['line', 'verified', 'verifiedAt', 'releaseUrl', 'sourceUrl', 'skills', 'group'])

/** True when a value has the manifest's object-keyed package shape. */
function isRawLock(value: unknown): value is RawFrontendSkillsLock {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  if (Object.keys(record).some((key) => !ROOT_KEYS.has(key))) return false
  if (record.schemaVersion !== 1 || typeof record.description !== 'string') return false
  if (typeof record.packages !== 'object' || record.packages === null || Array.isArray(record.packages)) return false
  return Object.values(record.packages as Record<string, unknown>).every((entry) => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return false
    const pkg = entry as Record<string, unknown>
    if (Object.keys(pkg).some((key) => !PACKAGE_KEYS.has(key))) return false
    return (
      typeof pkg.line === 'string' &&
      typeof pkg.verified === 'string' &&
      typeof pkg.verifiedAt === 'string' &&
      typeof pkg.releaseUrl === 'string' &&
      typeof pkg.sourceUrl === 'string' &&
      Array.isArray(pkg.skills) &&
      pkg.skills.every((skill) => typeof skill === 'string') &&
      (pkg.group === undefined || typeof pkg.group === 'string')
    )
  })
}

/** Read the root manifest and normalize object-keyed packages into a sorted array. */
export function loadLock(root: string): FrontendSkillsLock {
  const file = path.join(root, 'frontend-skills-lock.json')
  const value: unknown = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (!isRawLock(value)) throw new Error(`${file} does not match the frontend skills lock shape`)
  const packages = Object.entries(value.packages)
    .map(([name, entry]) => ({ ...entry, name }))
    .sort((a, b) => a.name.localeCompare(b.name))
  return {
    schemaVersion: value.schemaVersion,
    description: value.description,
    packages,
  }
}
