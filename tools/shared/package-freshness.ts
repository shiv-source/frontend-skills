import semver from 'semver'
import type { LockPackage } from './version-manifest.ts'

export const UpdateKind = {
  InLine: 'in-line',
  NewLine: 'new-line',
} as const
export type UpdateKind = (typeof UpdateKind)[keyof typeof UpdateKind]

export const FreshnessStatus = {
  Current: 'current',
  Outdated: 'outdated',
} as const
export type FreshnessStatus = (typeof FreshnessStatus)[keyof typeof FreshnessStatus]

export interface FreshnessUpdate {
  line: string
  version: string
  kind: UpdateKind
}

export interface PackageFreshness {
  name: string
  line: string
  verified: string
  verifiedAt: string
  releaseUrl: string
  sourceUrl: string
  skills: string[]
  group?: string
  latest: string | null
  inLineLatest: string | null
  status: FreshnessStatus
  updates: FreshnessUpdate[]
}

/** Keep only exact stable semver strings from a registry version list. */
function filterStableVersions(versions: readonly string[]): string[] {
  return versions.filter((version) => semver.valid(version) === version && semver.prerelease(version) === null)
}

/** Compare a package's verified version against every newer major.minor release line. */
export function analyzePackageFreshness(pkg: LockPackage, versions: readonly string[]): PackageFreshness {
  const stable = filterStableVersions(versions)
  const byLine = new Map<string, string>()
  for (const version of stable) {
    const parsed = semver.parse(version)
    if (parsed === null) continue
    const lineKey = `${parsed.major}.${parsed.minor}`
    const current = byLine.get(lineKey)
    if (current === undefined || semver.gt(version, current)) byLine.set(lineKey, version)
  }

  const updates: FreshnessUpdate[] = []
  for (const [lineKey, version] of byLine) {
    if (!semver.gt(version, pkg.verified)) continue
    updates.push({
      line: `${lineKey}.x`,
      version,
      kind: semver.satisfies(version, pkg.line, { includePrerelease: false }) ? UpdateKind.InLine : UpdateKind.NewLine,
    })
  }
  updates.sort((a, b) => semver.compare(a.version, b.version))

  const latest = stable.length > 0 ? [...stable].sort(semver.rcompare)[0] : null
  const inLineLatest = semver.maxSatisfying(stable, pkg.line, { includePrerelease: false }) ?? null
  return {
    ...pkg,
    latest,
    inLineLatest,
    status: updates.length > 0 ? FreshnessStatus.Outdated : FreshnessStatus.Current,
    updates,
  }
}
