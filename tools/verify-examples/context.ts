import fs from 'node:fs'
import path from 'node:path'
import type { CliStream } from '../shared/cli.ts'
import { loadBaseline, type ExampleBaseline } from '../shared/examples.ts'

export interface VerifierContext {
  nodeModules: string
  tscBin: string
  nextBin: string
  baseline: ExampleBaseline
  packageVersion: string
}

/** Read the pinned TypeScript devDependency version for the success summary. */
function readTypeScriptVersion(root: string): string {
  let packageVersion = 'unknown'
  try {
    const pkg: unknown = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
    if (typeof pkg === 'object' && pkg !== null && !Array.isArray(pkg)) {
      const record = pkg as Record<string, unknown>
      const devDependencies = record.devDependencies
      if (typeof devDependencies === 'object' && devDependencies !== null && !Array.isArray(devDependencies)) {
        const version = (devDependencies as Record<string, unknown>).typescript
        if (typeof version === 'string') packageVersion = version
      }
    }
  } catch {
    // Keep "unknown" when package.json is unavailable.
  }
  return packageVersion
}

/** Check required installations and load the baseline before running workspaces. */
export function loadVerifierContext(root: string, stderr: CliStream): VerifierContext | null {
  const nodeModules = path.join(root, 'node_modules')
  const tscBin = path.join(nodeModules, 'typescript', 'bin', 'tsc')
  const nextBin = path.join(nodeModules, 'next', 'dist', 'bin', 'next')
  if (!fs.existsSync(tscBin)) {
    stderr.write(`Missing TypeScript installation at ${tscBin}; run npm ci first\n`)
    return null
  }
  let baseline: ExampleBaseline
  try {
    baseline = loadBaseline(root)
  } catch (error) {
    stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    return null
  }
  return { nodeModules, tscBin, nextBin, baseline, packageVersion: readTypeScriptVersion(root) }
}
