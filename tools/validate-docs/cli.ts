import type { CliOptions, CliStream } from '../shared/cli.ts'
import { validateDocs } from './validator.ts'

/** Reject unexpected CLI arguments before running docs validation. */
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

/** Execute the docs validator CLI and return its process exit code. */
export function runCli(argv: string[], options: CliOptions = {}): number {
  const cwd = options.cwd ?? process.cwd()
  const stdout = options.stdout ?? process.stdout
  const stderr = options.stderr ?? process.stderr
  if (!validateCliArgs(argv, stderr)) return 1

  const { files, errors } = validateDocs(cwd)
  if (errors.length > 0) {
    for (const error of errors) {
      stderr.write(`${error.file}: [${error.rule}] ${error.message}\n`)
    }
    stdout.write(`Documentation validation failed with ${errors.length} error(s) in ${files.length} file(s)\n`)
    return 1
  }
  stdout.write(`Validated ${files.length} documentation file(s): no issues\n`)
  return 0
}
