import type { CliOptions } from '../shared/cli.ts'
import { loadLock } from '../shared/version-manifest.ts'
import { analyzePackage, type PackageUpdate } from './analyze.ts'
import { createIssue, ensureLabel, listExistingIssues } from './github.ts'
import { planIssues } from './issues.ts'
import { fetchPackageVersions } from './registry.ts'

export interface CheckReleasesOptions extends CliOptions {
  env?: Record<string, string | undefined>
  fetchImpl?: typeof fetch
  timeoutMs?: number
}

interface ParsedArgs {
  createIssues: boolean
  help: boolean
  repo?: string
}

const USAGE = `Usage: pnpm run check:releases -- [--create-issues] [--repo owner/name]

Options:
  --create-issues   Open deduplicated GitHub issues for detected updates
  --repo OWNER/NAME Repository for issues (defaults to GITHUB_REPOSITORY)
  --help            Show this help message
`

/** Parse CLI flags; return null after reporting an invalid argument. */
function parseCliArgs(argv: string[], stderr: { write(chunk: string): unknown }): ParsedArgs | null {
  const parsed: ParsedArgs = { createIssues: false, help: false }
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--create-issues') parsed.createIssues = true
    else if (arg === '--help') parsed.help = true
    else if (arg === '--repo') {
      const repo = argv[index + 1]
      if (repo === undefined || repo.startsWith('-')) {
        stderr.write('Missing value for --repo\n')
        return null
      }
      parsed.repo = repo
      index += 1
    } else if (arg.startsWith('-')) {
      stderr.write(`Unknown flag: ${arg}\n`)
      return null
    } else {
      stderr.write(`Unexpected argument: ${arg}\n`)
      return null
    }
  }
  return parsed
}

/** Print the detected updates in a stable package order. */
function printUpdates(updates: PackageUpdate[], stdout: { write(chunk: string): unknown }): void {
  for (const update of [...updates].sort((a, b) => a.name.localeCompare(b.name))) {
    stdout.write(`${update.name}: ${update.kind} ${update.verified} -> ${update.targetVersion} (line ${update.line})\n`)
  }
}

/** Run the release check and optionally create deduplicated GitHub issues. */
export async function runCli(argv: string[], options: CheckReleasesOptions = {}): Promise<number> {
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
    repo = args.repo ?? env.GITHUB_REPOSITORY
    if (token === undefined || token === '') {
      stderr.write('GITHUB_TOKEN is required with --create-issues\n')
      return 1
    }
    if (repo === undefined || repo === '') {
      stderr.write('GITHUB_REPOSITORY or --repo is required with --create-issues\n')
      return 1
    }
  }

  let lock
  try {
    lock = loadLock(cwd)
  } catch (error) {
    stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    return 1
  }

  const updates: PackageUpdate[] = []
  try {
    const versionLists = await Promise.all(
      lock.packages.map((pkg) => fetchPackageVersions(pkg.name, options.fetchImpl, options.timeoutMs)),
    )
    lock.packages.forEach((pkg, index) => {
      updates.push(...analyzePackage(pkg, versionLists[index]))
    })
  } catch (error) {
    const prefix = args.createIssues ? 'Release check failed before creating issues' : 'Release check failed'
    stderr.write(`${prefix}: ${error instanceof Error ? error.message : String(error)}\n`)
    return 1
  }

  if (updates.length === 0) {
    stdout.write('No newer package versions found\n')
    return 0
  }
  printUpdates(updates, stdout)
  if (!args.createIssues) return 0

  try {
    const existing = await listExistingIssues(repo as string, token as string, options.fetchImpl, options.timeoutMs)
    const plans = planIssues(updates, existing)
    if (plans.length === 0) {
      stdout.write('No new issues to create\n')
      return 0
    }
    await ensureLabel(repo as string, token as string, options.fetchImpl, options.timeoutMs)
    for (const plan of plans) {
      const number = await createIssue(repo as string, token as string, plan, options.fetchImpl, options.timeoutMs)
      stdout.write(`Created issue #${number}: ${plan.title}\n`)
    }
  } catch (error) {
    stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    return 1
  }
  return 0
}
