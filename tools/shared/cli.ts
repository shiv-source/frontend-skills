import path from 'node:path'
import { pathToFileURL } from 'node:url'

/** Minimal writable stream surface used by CLI runners and tests. */
export interface CliStream {
  write(chunk: string): unknown
}

/** Shared CLI options for injectable working directory and output streams. */
export interface CliOptions {
  cwd?: string
  stdout?: CliStream
  stderr?: CliStream
}

/** True only when the module URL matches the script being executed. */
export function isEntryPoint(moduleUrl: string): boolean {
  return process.argv[1] !== undefined && moduleUrl === pathToFileURL(path.resolve(process.argv[1])).href
}
