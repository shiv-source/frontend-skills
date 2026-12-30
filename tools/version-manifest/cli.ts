import fs from 'node:fs'
import path from 'node:path'
import type { CliOptions, CliStream } from '../shared/cli.ts'
import { loadLock } from '../shared/version-manifest.ts'
import { validateLock } from './validate.ts'

/** Reject unexpected CLI arguments before validating the manifest. */
function validateCliArgs(argv: string[], stderr: CliStream): boolean {
  for (const arg of argv) {
    if (arg.startsWith('-')) {
      stderr.write(`Unknown flag: ${arg}\n`)
      return false
    }
    stderr.write(`Unexpected argument: ${arg}\n`)
    return false
  }
  return true
}

/** Execute the manifest validator CLI and return its process exit code. */
export function runCli(argv: string[], options: CliOptions = {}): number {
  const cwd = options.cwd ?? process.cwd()
  const stdout = options.stdout ?? process.stdout
  const stderr = options.stderr ?? process.stderr
  if (!validateCliArgs(argv, stderr)) return 1

  let lock
  let schema: unknown
  try {
    lock = loadLock(cwd)
    schema = JSON.parse(fs.readFileSync(path.join(cwd, 'schemas/frontend-skills-lock.schema.json'), 'utf8'))
  } catch (error) {
    stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    return 1
  }
  const skillsRoot = path.join(cwd, 'skills')
  const skillNames = fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
  const errors = validateLock(lock, schema, skillNames)
  if (errors.length > 0) {
    for (const error of errors) stderr.write(`${error}\n`)
    stdout.write(`Manifest validation failed with ${errors.length} error(s)\n`)
    return 1
  }
  stdout.write(`Manifest valid: ${lock.packages.length} packages\n`)
  return 0
}
