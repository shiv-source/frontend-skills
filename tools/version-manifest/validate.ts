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

/** Return the manifest packages when the value has the minimal package shape. */
function readPackages(data: unknown): LockPackage[] | null {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null
  const packages = (data as Record<string, unknown>).packages
  if (!Array.isArray(packages)) return null
  const valid = packages.every((entry) => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return false
    const pkg = entry as Record<string, unknown>
    return (
      typeof pkg.name === 'string' &&
      typeof pkg.line === 'string' &&
      typeof pkg.verified === 'string' &&
      Array.isArray(pkg.skills) &&
      pkg.skills.every((skill) => typeof skill === 'string')
    )
  })
  return valid ? (packages as LockPackage[]) : null
}

/** Validate manifest schema, semver lines, unique names, and skill references. */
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

  const seen = new Set<string>()
  const knownSkills = new Set(skillNames)
  for (const pkg of packages) {
    if (seen.has(pkg.name)) errors.push(`${pkg.name}: duplicate package name`)
    seen.add(pkg.name)
    if (
      semver.valid(pkg.verified) !== pkg.verified ||
      !semver.satisfies(pkg.verified, pkg.line, { includePrerelease: false })
    ) {
      errors.push(`${pkg.name}: verified ${pkg.verified} does not satisfy line ${pkg.line}`)
    }
    for (const skill of pkg.skills) {
      if (!knownSkills.has(skill)) errors.push(`${pkg.name}: unknown skill ${skill}`)
    }
  }
  return errors
}
