import type { CliStream } from '../shared/cli.ts'

export interface VerifyCliArgs {
  updateBaseline: boolean
}

/** Parse verifier flags; return null after reporting the first invalid argument. */
export function parseVerifyCliArgs(argv: string[], stderr: CliStream): VerifyCliArgs | null {
  const parsed: VerifyCliArgs = { updateBaseline: false }
  for (const arg of argv) {
    if (arg === '--update-baseline') parsed.updateBaseline = true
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
