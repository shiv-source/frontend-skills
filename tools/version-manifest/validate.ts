import { Ajv2020 } from 'ajv/dist/2020.js'
import semver from 'semver'
import { isJsonObject } from '../shared/json.ts'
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
  'husky',
  'yaml',
  '@types/node',
])

/** Validate root tooling allowlist and versions shared with the manifest. */
export function validateRootTooling(rootPackage: unknown, lock: FrontendSkillsLock): string[] {
  const errors: string[] = []
  if (!isJsonObject(rootPackage)) return ['package.json must be a JSON object']
  const devDependencies = rootPackage.devDependencies
  if (!isJsonObject(devDependencies)) return ['package.json has no devDependencies map']
  const manifest = new Map(lock.packages.map((pkg) => [pkg.name, pkg]))
  for (const [name, version] of Object.entries(devDependencies)) {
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
  for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    const map = rootPackage[field]
    if (map === undefined) continue
    if (!isJsonObject(map)) {
      errors.push(`package.json ${field} must be an empty object`)
      continue
    }
    for (const name of Object.keys(map)) {
      errors.push(`${name}: not allowed in root ${field}; use devDependencies for repository tooling`)
    }
  }
  return errors
}

type PackageEntry = Omit<LockPackage, 'name'>

/** True when a value has all required fields of a manifest package entry. */
function isPackageEntry(value: unknown): value is PackageEntry {
  if (!isJsonObject(value)) return false
  return (
    typeof value.line === 'string' &&
    typeof value.verified === 'string' &&
    typeof value.verifiedAt === 'string' &&
    typeof value.releaseUrl === 'string' &&
    typeof value.sourceUrl === 'string' &&
    Array.isArray(value.skills) &&
    value.skills.every((skill) => typeof skill === 'string') &&
    (value.group === undefined || typeof value.group === 'string')
  )
}

/** Return normalized manifest packages when packages is an object map. */
function readPackages(data: unknown): LockPackage[] | null {
  if (!isJsonObject(data) || !isJsonObject(data.packages)) return null
  const packages: LockPackage[] = []
  for (const [name, entry] of Object.entries(data.packages)) {
    if (!isPackageEntry(entry)) return null
    packages.push({ name, ...entry })
  }
  return packages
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
      } else if (Date.parse(pkg.verifiedAt) > Date.now()) {
        errors.push(`${pkg.name}: verifiedAt ${pkg.verifiedAt} is in the future`)
      }
    }
    if (!isHttpsUrl(pkg.releaseUrl)) {
      errors.push(`${pkg.name}: releaseUrl ${pkg.releaseUrl} is not a valid HTTPS URL`)
    }
    if (!isHttpsUrl(pkg.sourceUrl)) {
      errors.push(`${pkg.name}: sourceUrl ${pkg.sourceUrl} is not a valid HTTPS URL`)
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
