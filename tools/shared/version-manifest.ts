import fs from 'node:fs'
import path from 'node:path'
import { isJsonObject } from './json.ts'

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
  if (!isJsonObject(value)) return false
  if (Object.keys(value).some((key) => !ROOT_KEYS.has(key))) return false
  if (value.schemaVersion !== 1 || typeof value.description !== 'string') return false
  if (!isJsonObject(value.packages)) return false
  return Object.values(value.packages).every((entry) => {
    if (!isJsonObject(entry)) return false
    if (Object.keys(entry).some((key) => !PACKAGE_KEYS.has(key))) return false
    return (
      typeof entry.line === 'string' &&
      typeof entry.verified === 'string' &&
      typeof entry.verifiedAt === 'string' &&
      typeof entry.releaseUrl === 'string' &&
      typeof entry.sourceUrl === 'string' &&
      Array.isArray(entry.skills) &&
      entry.skills.every((skill) => typeof skill === 'string') &&
      (entry.group === undefined || typeof entry.group === 'string')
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
