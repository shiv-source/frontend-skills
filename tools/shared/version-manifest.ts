import fs from 'node:fs'
import path from 'node:path'

/** One tracked package in frontend-skills-lock.json. */
export interface LockPackage {
  name: string
  line: string
  verified: string
  skills: string[]
  group?: string
}

/** Parsed frontend-skills-lock.json manifest. */
export interface FrontendSkillsLock {
  schemaVersion: 1
  packages: LockPackage[]
}

/** True when a value has the manifest's top-level and package shapes. */
function isLock(value: unknown): value is FrontendSkillsLock {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  if (record.schemaVersion !== 1 || !Array.isArray(record.packages)) return false
  return record.packages.every((entry) => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return false
    const pkg = entry as Record<string, unknown>
    return (
      typeof pkg.name === 'string' &&
      typeof pkg.line === 'string' &&
      typeof pkg.verified === 'string' &&
      Array.isArray(pkg.skills) &&
      pkg.skills.every((skill) => typeof skill === 'string') &&
      (pkg.group === undefined || typeof pkg.group === 'string')
    )
  })
}

/** Read and shape-check the root manifest. */
export function loadLock(root: string): FrontendSkillsLock {
  const file = path.join(root, 'frontend-skills-lock.json')
  const value: unknown = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (!isLock(value)) throw new Error(`${file} does not match the frontend skills lock shape`)
  return value
}
