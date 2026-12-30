import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import type { CliOptions, CliStream } from '../shared/cli.ts'
import { loadLock, type FrontendSkillsLock } from '../shared/version-manifest.ts'
import { expectedDepsPackageJson, validateDepsWorkspace, validateRootLockfile } from './deps.ts'
import { validateDocDrift } from './drift.ts'
import { validateLock, validateRootTooling } from './validate.ts'

interface ParsedArgs {
  write: boolean
  help: boolean
}

const USAGE = `Usage: pnpm run validate:manifest -- [--write]

Options:
  --write   Regenerate tools/verify-examples/deps/ from frontend-skills-lock.json
  --help    Show this help message
`

/** Parse CLI flags; return null after reporting an invalid argument. */
function parseCliArgs(argv: string[], stderr: CliStream): ParsedArgs | null {
  const parsed: ParsedArgs = { write: false, help: false }
  for (const arg of argv) {
    if (arg === '--write') parsed.write = true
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
function runPnpm(args: string[], cwd: string): CommandResult {
  const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
  const result = spawnSync(pnpm, args, { cwd, encoding: 'utf8' })
  return { status: result.status, stdout: result.stdout, stderr: result.stderr ?? result.error?.message }
}

/** Write the generated deps package, refresh its lockfile, and install the workspace. */
export function writeDepsWorkspace(
  cwd: string,
  lock: FrontendSkillsLock,
  stderr: CliStream,
  run: CommandRunner = runPnpm,
): boolean {
  const dir = path.join(cwd, 'tools/verify-examples/deps')
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'package.json'), `${JSON.stringify(expectedDepsPackageJson(lock), null, 2)}\n`)
  const installs: Array<{ label: string; args: string[] }> = [
    {
      label: 'refresh example dependency lockfile',
      args: ['install', '--lockfile-only', '--ignore-scripts', '--no-frozen-lockfile'],
    },
    { label: 'install example dependencies', args: ['install', '--frozen-lockfile'] },
  ]
  for (const { label, args } of installs) {
    const result = run(args, cwd)
    if (result.status !== 0) {
      const detail = `${result.stderr ?? ''}${result.stdout ?? ''}`.trim()
      stderr.write(`Failed to ${label}: ${detail || 'unknown error'}\n`)
      return false
    }
  }
  return true
}

/** Execute the manifest validator and dependency sync CLI. */
export function runCli(argv: string[], options: CliOptions = {}): number {
  const cwd = options.cwd ?? process.cwd()
  const stdout = options.stdout ?? process.stdout
  const stderr = options.stderr ?? process.stderr
  const args = parseCliArgs(argv, stderr)
  if (args === null) return 1
  if (args.help) {
    stdout.write(USAGE)
    return 0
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
    stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    return 1
  }
  if (args.write && !writeDepsWorkspace(cwd, lock, stderr)) return 1

  const skillsRoot = path.join(cwd, 'skills')
  const skillNames = fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
  const errors = [
    ...validateLock(rawLock, schema, skillNames),
    ...validateDepsWorkspace(cwd, lock),
    ...validateRootTooling(rootPackage, lock),
    ...validateRootLockfile(rootPackage, pnpmLockText),
    ...validateDocDrift(cwd, lock),
  ]
  if (errors.length > 0) {
    for (const error of errors) stderr.write(`${error}\n`)
    stdout.write(`Manifest validation failed with ${errors.length} error(s)\n`)
    return 1
  }
  stdout.write(`Manifest valid: ${lock.packages.length} packages\n`)
  return 0
}
