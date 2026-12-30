import { Ajv2020 } from 'ajv/dist/2020.js'
import semver from 'semver'
import type { FrontendSkillsLock, LockPackage } from '../shared/version-manifest.ts'

export type { LockPackage } from '../shared/version-manifest.ts'

/** Repository tooling allowed in the root package.json devDependencies. */
export const ROOT_TOOLING = new Set([
  'ajv',
  'semver',
  '@types/semver',
  'typescript',
  'tsx',
  'prettier',
  'markdownlint-cli2',
  'yaml',
  '@types/node',
])

/** Validate root tooling allowlist and versions shared with the manifest. */
export function validateRootTooling(rootPackage: unknown, lock: FrontendSkillsLock): string[] {
  const errors: string[] = []
  if (typeof rootPackage !== 'object' || rootPackage === null || Array.isArray(rootPackage)) {
    return ['package.json must be a JSON object']
  }
  const devDependencies = (rootPackage as Record<string, unknown>).devDependencies
  if (typeof devDependencies !== 'object' || devDependencies === null || Array.isArray(devDependencies)) {
    return ['package.json has no devDependencies map']
  }
  const manifest = new Map(lock.packages.map((pkg) => [pkg.name, pkg]))
  for (const [name, version] of Object.entries(devDependencies as Record<string, unknown>)) {
    if (!ROOT_TOOLING.has(name)) {
      errors.push(
        `${name}: not allowed in root devDependencies; tracked skill packages belong in frontend-skills-lock.json`,
      )
      continue
    }
    const tracked = manifest.get(name)
    if (tracked !== undefined && version !== tracked.verified) {
      errors.push(
        `${name}: root devDependencies version ${String(version)} does not match manifest verified ${tracked.verified}`,
      )
    }
  }
  return errors
}

/** Return normalized manifest packages when packages is an object map. */
function readPackages(data: unknown): LockPackage[] | null {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null
  const packages = (data as Record<string, unknown>).packages
  if (typeof packages !== 'object' || packages === null || Array.isArray(packages)) return null
  const entries = Object.entries(packages as Record<string, unknown>)
  const valid = entries.every(([, entry]) => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return false
    const pkg = entry as Record<string, unknown>
    return (
      typeof pkg.line === 'string' &&
      typeof pkg.verified === 'string' &&
      typeof pkg.verifiedAt === 'string' &&
      typeof pkg.releaseUrl === 'string' &&
      Array.isArray(pkg.skills) &&
      pkg.skills.every((skill) => typeof skill === 'string')
    )
  })
  if (!valid) return null
  return entries.map(([name, entry]) => ({ name, ...(entry as Omit<LockPackage, 'name'>) }))
}

/** True when a value is a real UTC ISO timestamp in toISOString() form. */
function isIsoTimestamp(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false
  const time = Date.parse(value)
  return !Number.isNaN(time) && new Date(time).toISOString() === value
}

/** True when a value parses as an HTTPS URL. */
function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname.length > 0
  } catch {
    return false
  }
}

/** Validate manifest schema, metadata, semver lines, and skill references. */
export function validateLock(data: unknown, schema: unknown, skillNames: readonly string[]): string[] {
  const errors: string[] = []
  const ajv = new Ajv2020({ allErrors: true, strict: false })
  const validate = ajv.compile(schema as object)
  if (!validate(data)) {
    for (const issue of validate.errors ?? []) {
      errors.push(`${issue.instancePath || '/'} ${issue.message ?? 'is invalid'}`)
    }
  }

  let updatedAtMs: number | null = null
  if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
    const updatedAt = (data as Record<string, unknown>).updatedAt
    if (typeof updatedAt === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(updatedAt)) {
      if (!isIsoTimestamp(updatedAt)) errors.push(`updatedAt ${updatedAt} is not a valid timestamp`)
      else {
        updatedAtMs = Date.parse(updatedAt)
        if (updatedAtMs > Date.now()) errors.push(`updatedAt ${updatedAt} is in the future`)
      }
    }
  }

  const packages = readPackages(data)
  if (packages === null) return errors

  const knownSkills = new Set(skillNames)
  for (const pkg of packages) {
    if (
      semver.valid(pkg.verified) !== pkg.verified ||
      !semver.satisfies(pkg.verified, pkg.line, { includePrerelease: false })
    ) {
      errors.push(`${pkg.name}: verified ${pkg.verified} does not satisfy line ${pkg.line}`)
    }
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(pkg.verifiedAt)) {
      if (!isIsoTimestamp(pkg.verifiedAt)) {
        errors.push(`${pkg.name}: verifiedAt ${pkg.verifiedAt} is not a valid timestamp`)
      } else {
        const verifiedAtMs = Date.parse(pkg.verifiedAt)
        if (verifiedAtMs > Date.now()) errors.push(`${pkg.name}: verifiedAt ${pkg.verifiedAt} is in the future`)
        if (updatedAtMs !== null && verifiedAtMs > updatedAtMs) {
          errors.push(`${pkg.name}: verifiedAt ${pkg.verifiedAt} is later than updatedAt`)
        }
      }
    }
    if (!isHttpsUrl(pkg.releaseUrl)) {
      errors.push(`${pkg.name}: releaseUrl ${pkg.releaseUrl} is not a valid HTTPS URL`)
    }
    for (const skill of pkg.skills) {
      if (!knownSkills.has(skill)) errors.push(`${pkg.name}: unknown skill ${skill}`)
    }
  }

  const groups = new Map<string, LockPackage[]>()
  for (const pkg of packages) {
    if (pkg.group === undefined) continue
    groups.set(pkg.group, [...(groups.get(pkg.group) ?? []), pkg])
  }
  for (const [group, members] of groups) {
    const first = members[0]
    for (const member of members.slice(1)) {
      if (member.line !== first.line) {
        errors.push(`group ${group}: ${member.name} line ${member.line} differs from ${first.name} line ${first.line}`)
      }
      if (member.verified !== first.verified) {
        errors.push(
          `group ${group}: ${member.name} verified ${member.verified} differs from ${first.name} verified ${first.verified}`,
        )
      }
    }
  }
  return errors
}
