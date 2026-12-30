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

/** Path to the generated example dependency node_modules directory. */
export function exampleNodeModules(root: string): string {
  return path.join(root, 'tools', 'verify-examples', 'deps', 'node_modules')
}

/** Path to the generated example dependency package.json. */
function exampleDepsPackageJson(root: string): string {
  return path.join(root, 'tools', 'verify-examples', 'deps', 'package.json')
}

/** Read the pinned TypeScript dependency version for the success summary. */
function readTypeScriptVersion(root: string): string {
  let packageVersion = 'unknown'
  try {
    const pkg: unknown = JSON.parse(fs.readFileSync(exampleDepsPackageJson(root), 'utf8'))
    if (typeof pkg === 'object' && pkg !== null && !Array.isArray(pkg)) {
      const record = pkg as Record<string, unknown>
      const dependencies = record.dependencies
      if (typeof dependencies === 'object' && dependencies !== null && !Array.isArray(dependencies)) {
        const version = (dependencies as Record<string, unknown>).typescript
        if (typeof version === 'string') packageVersion = version
      }
    }
  } catch {
    // Keep "unknown" when the generated deps package.json is unavailable.
  }
  return packageVersion
}

/** Check required installations and load the baseline before running workspaces. */
export function loadVerifierContext(root: string, stderr: CliStream): VerifierContext | null {
  const nodeModules = exampleNodeModules(root)
  const tscBin = path.join(nodeModules, 'typescript', 'bin', 'tsc')
  const nextBin = path.join(nodeModules, 'next', 'dist', 'bin', 'next')
  if (!fs.existsSync(tscBin)) {
    stderr.write(`Missing TypeScript installation at ${tscBin}; run npm ci --prefix tools/verify-examples/deps first\n`)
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
