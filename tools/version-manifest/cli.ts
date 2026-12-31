import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import type { CliOptions, CliStream } from '../shared/cli.ts'
import { createIssue, ensureLabel, listExistingIssues } from '../shared/github-issues.ts'
import { fetchPackageVersions } from '../shared/npm-registry.ts'
import { analyzePackageFreshness, FreshnessStatus, type PackageFreshness } from '../shared/package-freshness.ts'
import { issueMarker, planFreshnessIssues, type ExistingIssue } from '../shared/release-issues.ts'
import { loadLock, type FrontendSkillsLock } from '../shared/version-manifest.ts'
import { expectedDepsPackageJson, validateDepsWorkspace, validateRootLockfile } from './deps.ts'
import { validateDocDrift } from './drift.ts'
import { createErrorReport, formatManifestTextReport, type ManifestReport } from './report.ts'
import { validateLock, validateRootTooling } from './validate.ts'

interface ParsedArgs {
  write: boolean
  textOutput: boolean
  failOnOutdated: boolean
  createIssues: boolean
  help: boolean
}

const USAGE = `Usage: pnpm run validate:manifest -- [--text] [--fail-on-outdated] [--create-issues] [--write]

Options:
  --text              Print a human-readable checklist instead of JSON
  --fail-on-outdated  Exit 1 when tracked packages are behind npm
  --create-issues     Open deduplicated GitHub issues for detected updates
  --write             Regenerate tools/verify-examples/deps/ and reinstall the workspace
  --help              Show this help message
`

/** Parse CLI flags; return null after reporting an invalid argument. */
function parseCliArgs(argv: string[], stderr: CliStream): ParsedArgs | null {
  const parsed: ParsedArgs = {
    write: false,
    textOutput: false,
    failOnOutdated: false,
    createIssues: false,
    help: false,
  }
  for (const arg of argv) {
    if (arg === '--write') parsed.write = true
    else if (arg === '--text') parsed.textOutput = true
    else if (arg === '--fail-on-outdated') parsed.failOnOutdated = true
    else if (arg === '--create-issues') parsed.createIssues = true
    else if (arg === '--help') parsed.help = true
    else if (arg.startsWith('-')) {
      stderr.write(`Unknown flag: ${arg}\n`)
      return null
    } else {
      stderr.write(`Unexpected argument: ${arg}\n`)
      return null
    }
  }
  return parsed
}

export interface CommandResult {
  status: number | null
  stdout?: string | null
  stderr?: string | null
}

export type CommandRunner = (args: string[], cwd: string) => CommandResult

/** Run pnpm with the given arguments using the platform executable. */
function runPnpmCommand(args: string[], cwd: string): CommandResult {
  const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
  const result = spawnSync(pnpm, args, { cwd, encoding: 'utf8' })
  return { status: result.status, stdout: result.stdout, stderr: result.stderr ?? result.error?.message }
}

/** Write the generated deps package, refresh its lockfile, and install the workspace. */
export function writeDepsWorkspace(
  cwd: string,
  lock: FrontendSkillsLock,
  stderr: CliStream,
  runCommand: CommandRunner = runPnpmCommand,
): boolean {
  const depsDir = path.join(cwd, 'tools/verify-examples/deps')
  fs.mkdirSync(depsDir, { recursive: true })
  fs.writeFileSync(path.join(depsDir, 'package.json'), `${JSON.stringify(expectedDepsPackageJson(lock), null, 2)}\n`)
  const workspaceCommands: Array<{ label: string; args: string[] }> = [
    {
      label: 'refresh example dependency lockfile',
      args: ['install', '--lockfile-only', '--ignore-scripts', '--no-frozen-lockfile'],
    },
    { label: 'install example dependencies', args: ['install', '--frozen-lockfile'] },
  ]
  for (const { label, args } of workspaceCommands) {
    const result = runCommand(args, cwd)
    if (result.status !== 0) {
      const detail = `${result.stderr ?? ''}${result.stdout ?? ''}`.trim()
      stderr.write(`Failed to ${label}: ${detail || 'unknown error'}\n`)
      return false
    }
  }
  return true
}

export interface ManifestCliOptions extends CliOptions {
  fetchImpl?: typeof fetch
  timeoutMs?: number
  runPnpm?: CommandRunner
  env?: Record<string, string | undefined>
}

function writeReport(report: ManifestReport, useTextOutput: boolean, stdout: CliStream): void {
  stdout.write(useTextOutput ? formatManifestTextReport(report) : `${JSON.stringify(report, null, 2)}\n`)
}

/** Collect markers for candidate updates that already have an issue body. */
function collectSkippedMarkers(packages: readonly PackageFreshness[], existing: readonly ExistingIssue[]): string[] {
  const existingBodies = existing.map((issue) => issue.body ?? '')
  const markers = new Set<string>()
  for (const pkg of packages) {
    const key = pkg.group === undefined ? `pkg:${pkg.name}` : `group:${pkg.group}`
    for (const update of pkg.updates) markers.add(issueMarker(key, update.version))
  }
  return [...markers].filter((marker) => existingBodies.some((body) => body.includes(marker))).sort()
}

/** Execute the manifest validator and dependency sync CLI. */
export async function runCli(argv: string[], options: ManifestCliOptions = {}): Promise<number> {
  const cwd = options.cwd ?? process.cwd()
  const stdout = options.stdout ?? process.stdout
  const stderr = options.stderr ?? process.stderr
  const env = options.env ?? process.env
  const args = parseCliArgs(argv, stderr)
  if (args === null) return 1
  if (args.help) {
    stdout.write(USAGE)
    return 0
  }

  let repo: string | undefined
  let token: string | undefined
  if (args.createIssues) {
    token = env.GITHUB_TOKEN
    repo = env.GITHUB_REPOSITORY
    const missing =
      token === undefined || token === ''
        ? 'GITHUB_TOKEN is required with --create-issues'
        : repo === undefined || repo === ''
          ? 'GITHUB_REPOSITORY is required with --create-issues'
          : null
    if (missing !== null) {
      const report = createErrorReport(missing)
      report.issues = { created: [], skipped: [] }
      writeReport(report, args.textOutput, stdout)
      return 1
    }
  }

  let lock: FrontendSkillsLock
  let schema: unknown
  let rootPackage: unknown
  let rawLock: unknown
  let pnpmLockText: string
  try {
    lock = loadLock(cwd)
    schema = JSON.parse(fs.readFileSync(path.join(cwd, 'schemas/frontend-skills-lock.schema.json'), 'utf8'))
    rootPackage = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'))
    rawLock = JSON.parse(fs.readFileSync(path.join(cwd, 'frontend-skills-lock.json'), 'utf8'))
    pnpmLockText = fs.readFileSync(path.join(cwd, 'pnpm-lock.yaml'), 'utf8')
  } catch (error) {
    const report = createErrorReport(error instanceof Error ? error.message : String(error))
    writeReport(report, args.textOutput, stdout)
    return 1
  }

  if (args.write) {
    let writeError = ''
    const ok = writeDepsWorkspace(cwd, lock, { write: (chunk: string) => (writeError += chunk) }, options.runPnpm)
    if (!ok) {
      writeReport(createErrorReport(writeError.trim()), args.textOutput, stdout)
      return 1
    }
  }

  const skillsRoot = path.join(cwd, 'skills')
  const skillNames = fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)

  const schemaErrors = validateLock(rawLock, schema, skillNames)
  const depsErrors = validateDepsWorkspace(cwd, lock)
  const rootErrors = [...validateRootTooling(rootPackage, lock), ...validateRootLockfile(rootPackage, pnpmLockText)]
  const driftErrors = validateDocDrift(cwd, lock)

  let packages: PackageFreshness[] = []
  let freshnessErrors: string[] = []
  try {
    const versionLists = await Promise.all(
      lock.packages.map((pkg) => fetchPackageVersions(pkg.name, options.fetchImpl, options.timeoutMs)),
    )
    packages = lock.packages.map((pkg, index) => analyzePackageFreshness(pkg, versionLists[index]))
  } catch (error) {
    freshnessErrors = [error instanceof Error ? error.message : String(error)]
  }

  const errors = [...schemaErrors, ...depsErrors, ...rootErrors, ...driftErrors]
  const valid =
    schemaErrors.length === 0 && depsErrors.length === 0 && rootErrors.length === 0 && driftErrors.length === 0
  const outdatedCount = packages.filter((pkg) => pkg.status === FreshnessStatus.Outdated).length
  const freshnessOk = freshnessErrors.length === 0
  const report: ManifestReport = {
    schemaVersion: 1,
    command: 'validate:manifest',
    manifest: 'frontend-skills-lock.json',
    valid,
    upToDate: freshnessOk && outdatedCount === 0,
    packageCount: lock.packages.length,
    outdatedCount,
    checks: {
      schema: { ok: schemaErrors.length === 0, errors: schemaErrors },
      deps: { ok: depsErrors.length === 0, errors: depsErrors },
      root: { ok: rootErrors.length === 0, errors: rootErrors },
      drift: { ok: driftErrors.length === 0, errors: driftErrors },
      freshness: { ok: freshnessOk, errors: freshnessErrors },
    },
    packages,
    errors,
  }

  if (args.createIssues) {
    const created: number[] = []
    const skipped: string[] = []
    report.issues = { created, skipped }
    if (valid && freshnessOk) {
      try {
        const existing = await listExistingIssues(repo as string, token as string, options.fetchImpl, options.timeoutMs)
        skipped.push(...collectSkippedMarkers(packages, existing))
        const plans = planFreshnessIssues(packages, existing)
        if (plans.length > 0) {
          await ensureLabel(repo as string, token as string, options.fetchImpl, options.timeoutMs)
          for (const plan of plans) {
            const number = await createIssue(
              repo as string,
              token as string,
              plan,
              options.fetchImpl,
              options.timeoutMs,
            )
            created.push(number)
          }
        }
      } catch (error) {
        report.errors.push(error instanceof Error ? error.message : String(error))
        writeReport(report, args.textOutput, stdout)
        return 1
      }
    }
  }

  writeReport(report, args.textOutput, stdout)
  if (!valid || !freshnessOk) return 1
  if (args.failOnOutdated && outdatedCount > 0) return 1
  return 0
}
