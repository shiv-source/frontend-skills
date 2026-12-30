import { Ajv2020 } from 'ajv/dist/2020.js'
import semver from 'semver'
import type { LockPackage } from '../shared/version-manifest.ts'

export type { LockPackage } from '../shared/version-manifest.ts'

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
