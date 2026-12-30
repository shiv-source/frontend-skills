import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { failureKey } from './baseline-keys.ts'
import type { ExampleRecord, WorkspaceFailure, WorkspaceIssue } from './types.ts'
import { buildTsconfig, NEXT_ENV_DTS } from './workspace-config.ts'

/** Parse TypeScript compiler diagnostics into attributed and unattributed lines. */
export function parseTscErrors(output: string): {
  errors: Array<{ filePath: string; error: string }>
  unattributed: string[]
} {
  const errors: Array<{ filePath: string; error: string }> = []
  const unattributed: string[] = []
  for (const rawLine of output.split(/\r?\n/)) {
    const line = rawLine.trimEnd()
    if (!/error TS\d+/.test(line)) continue
    const match = /^(.+?)\((\d+),(\d+)\):\s+error (TS\d+: .*)$/.exec(line)
    if (match) {
      errors.push({ filePath: match[1].replace(/^\.\//, ''), error: match[4] })
    } else {
      unattributed.push(line.trim())
    }
  }
  return { errors, unattributed }
}

/** Collect Next.js generated declaration files from `.next` after typegen. */
export function collectGeneratedTypes(workspace: string): string[] {
  const generated: string[] = []
  for (const dirName of ['.next/types', '.next/dev/types']) {
    const dir = path.join(workspace, dirName)
    if (!fs.existsSync(dir)) continue
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile()) continue
      if (!entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) continue
      generated.push(path.posix.join(dirName, entry.name))
    }
  }
  return generated.sort()
}

/** Run Next.js typegen when a skill's workspace needs generated route types. */
export function prepareNextTypegen(
  workspace: string,
  files: string[],
  records: ExampleRecord[],
  nextBin: string,
  workspaceIssues: WorkspaceIssue[],
): void {
  const tsconfigPath = path.join(workspace, 'tsconfig.json')
  fs.writeFileSync(path.join(workspace, 'next-env.d.ts'), NEXT_ENV_DTS)
  fs.writeFileSync(tsconfigPath, buildTsconfig([...files, 'next-env.d.ts']))
  if (!fs.existsSync(nextBin)) {
    workspaceIssues.push({
      label: records[0].mdFile,
      detail: `Missing Next.js installation at ${nextBin}; run npm ci --prefix tools/verify-examples/deps first`,
    })
  } else {
    try {
      execFileSync(process.execPath, [nextBin, 'typegen', '.'], {
        cwd: workspace,
        env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 120_000,
        maxBuffer: 10 * 1024 * 1024,
      })
    } catch (error) {
      const failure = error as { stdout?: unknown; stderr?: unknown; message?: string }
      const detail = `${String(failure.stdout ?? '')}${String(failure.stderr ?? '')}`.trim()
      workspaceIssues.push({
        label: records[0].mdFile,
        detail: `next typegen failed: ${detail || failure.message || 'unknown error'}`,
      })
    }
  }
  files.push('next-env.d.ts', ...collectGeneratedTypes(workspace))
}

/** Run strict TypeScript checking in a workspace and return combined output. */
export function runTypecheck(workspace: string, tscBin: string): string {
  try {
    return execFileSync(process.execPath, [tscBin, '--noEmit', '-p', 'tsconfig.json'], {
      cwd: workspace,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 120_000,
      maxBuffer: 10 * 1024 * 1024,
    })
  } catch (error) {
    const failure = error as { stdout?: unknown; stderr?: unknown }
    return `${String(failure.stdout ?? '')}${String(failure.stderr ?? '')}`
  }
}

export interface TscDiagnosticsContext {
  tscOutput: string
  records: ExampleRecord[]
  ownByPath: Map<string, ExampleRecord>
  fallbackByPath: Map<string, ExampleRecord>
  failing: Map<string, WorkspaceFailure>
  workspaceIssues: WorkspaceIssue[]
}

/** Attribute tsc diagnostics to example records and return the diagnostic count. */
export function recordTscDiagnostics(context: TscDiagnosticsContext): number {
  const { tscOutput, records, ownByPath, fallbackByPath, failing, workspaceIssues } = context
  const { errors, unattributed } = parseTscErrors(tscOutput)
  for (const entry of errors) {
    const origin = ownByPath.get(entry.filePath) ?? fallbackByPath.get(entry.filePath)
    if (!origin) {
      workspaceIssues.push({
        label: records[0].mdFile,
        detail: `${entry.filePath}: ${entry.error}`,
      })
      continue
    }
    const key = failureKey({
      file: origin.mdFile,
      path: origin.segment.path,
      hash: origin.segment.hash,
    })
    const existing = failing.get(key)
    if (existing) {
      if (!existing.errors.includes(entry.error)) existing.errors.push(entry.error)
    } else {
      failing.set(key, {
        file: origin.mdFile,
        line: origin.segment.pathLine,
        path: origin.segment.path,
        hash: origin.segment.hash,
        errors: [entry.error],
      })
    }
  }
  for (const line of unattributed) {
    workspaceIssues.push({ label: records[0].mdFile, detail: line })
  }
  return errors.length
}
