import { FreshnessStatus, type PackageFreshness } from '../shared/package-freshness.ts'

export interface CheckResult {
  ok: boolean
  errors: string[]
}

export interface ManifestChecks {
  schema: CheckResult
  deps: CheckResult
  root: CheckResult
  drift: CheckResult
  freshness: CheckResult
}

export interface IssueRunResult {
  created: number[]
  skipped: string[]
}

export interface ManifestReport {
  schemaVersion: 1
  command: 'validate:manifest'
  manifest: 'frontend-skills-lock.json'
  valid: boolean
  upToDate: boolean
  packageCount: number
  outdatedCount: number
  checks: ManifestChecks
  packages: PackageFreshness[]
  errors: string[]
  issues?: IssueRunResult
}

const CHECK_LABELS: Array<[keyof ManifestChecks, string]> = [
  ['schema', 'Schema and metadata'],
  ['deps', 'Generated example deps and pnpm lockfile importer'],
  ['root', 'Root tooling and pnpm root importer'],
  ['drift', 'Skill, reference, and docs drift'],
  ['freshness', 'npm freshness'],
]

/** Build a report for failures that happen before validation can run. */
export function createErrorReport(message: string): ManifestReport {
  const failed = { ok: false, errors: [] }
  return {
    schemaVersion: 1,
    command: 'validate:manifest',
    manifest: 'frontend-skills-lock.json',
    valid: false,
    upToDate: false,
    packageCount: 0,
    outdatedCount: 0,
    checks: {
      schema: { ...failed },
      deps: { ...failed },
      root: { ...failed },
      drift: { ...failed },
      freshness: { ...failed },
    },
    packages: [],
    errors: [message],
  }
}

/** Format the human-readable checklist and freshness summary. */
export function formatManifestTextReport(report: ManifestReport): string {
  const lines: string[] = []
  lines.push(
    report.valid && report.checks.freshness.ok
      ? `Manifest valid: ${report.packageCount} packages`
      : `Manifest validation failed: ${report.errors.length + report.checks.freshness.errors.length} error(s)`,
  )
  for (const [key, label] of CHECK_LABELS) {
    const check = report.checks[key]
    if (!check.ok) {
      lines.push(`  ✗ ${label}`)
      for (const error of check.errors) lines.push(`      ${error}`)
      continue
    }
    if (key === 'freshness' && report.outdatedCount > 0) {
      lines.push(`  ⚠ npm freshness: ${report.outdatedCount} package(s) behind`)
      for (const packageEntry of report.packages.filter((entry) => entry.status === FreshnessStatus.Outdated)) {
        const inLine =
          packageEntry.inLineLatest !== null && packageEntry.inLineLatest !== packageEntry.verified
            ? `; in-line ${packageEntry.inLineLatest}`
            : ''
        lines.push(
          `    ${packageEntry.name}: verified ${packageEntry.verified} (line ${packageEntry.line})${inLine}; latest ${packageEntry.latest ?? 'unknown'}`,
        )
      }
      continue
    }
    lines.push(`  ✓ ${label}`)
  }
  for (const error of report.errors) lines.push(`  ✗ ${error}`)
  return `${lines.join('\n')}\n`
}
