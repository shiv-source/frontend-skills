import semver from 'semver'
import type { LockPackage } from '../shared/version-manifest.ts'

export type UpdateKind = 'in-line' | 'new-line'

export interface PackageUpdate {
  name: string
  line: string
  verified: string
  targetVersion: string
  kind: UpdateKind
  skills: string[]
  releaseUrl: string
  group?: string
}

/** Keep only exact stable versions from a registry version list. */
function stableVersions(versions: readonly string[]): string[] {
  return versions.filter((version) => semver.valid(version) === version && semver.prerelease(version) === null)
}

/** Find the newest in-line patch and the newest release beyond the tracked line. */
export function analyzePackage(pkg: LockPackage, versions: readonly string[]): PackageUpdate[] {
  const stable = stableVersions(versions)
  const updates: PackageUpdate[] = []
  const add = (targetVersion: string, kind: UpdateKind): void => {
    updates.push({
      name: pkg.name,
      line: pkg.line,
      verified: pkg.verified,
      targetVersion,
      kind,
      skills: pkg.skills,
      releaseUrl: pkg.releaseUrl,
      group: pkg.group,
    })
  }
  const inLine = semver.maxSatisfying(stable, pkg.line, { includePrerelease: false })
  if (inLine !== null && semver.gt(inLine, pkg.verified)) add(inLine, 'in-line')
  const latest = [...stable].sort(semver.rcompare)[0]
  if (
    latest !== undefined &&
    semver.gt(latest, pkg.verified) &&
    !semver.satisfies(latest, pkg.line, { includePrerelease: false })
  ) {
    add(latest, 'new-line')
  }
  return updates
}
