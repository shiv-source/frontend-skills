import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { failureKey } from './baseline-keys.ts'
import type { ExampleRecord, WorkspaceFailure, WorkspaceIssue } from './types.ts'

/** Select `ts test` fences that should run under Vitest. */
export function findTestRecords(records: ExampleRecord[]): ExampleRecord[] {
  return records.filter(
    (record) => /(?:^|\s)test(?:\s|$)/i.test(record.info) && /\.test\.(?:ts|tsx)$/.test(record.segment.path),
  )
}

/** Invoke Vitest on test records and return a failure reason, or null on success. */
export function invokeVitest(workspace: string, vitestBin: string, testRecords: ExampleRecord[]): string | null {
  try {
    execFileSync(
      process.execPath,
      [
        vitestBin,
        'run',
        ...testRecords.map((record) => record.segment.path),
        '--environment',
        'node',
        '--reporter',
        'dot',
      ],
      {
        cwd: workspace,
        env: { ...process.env, CI: '1' },
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 120_000,
        maxBuffer: 10 * 1024 * 1024,
      },
    )
    return null
  } catch (error) {
    const failure = error as { stdout?: unknown; stderr?: unknown; message?: string }
    // Pick the most useful line from Vitest output before falling back to the error message.
    const detail = `${String(failure.stderr ?? '')}${String(failure.stdout ?? '')}`
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => /FAIL|AssertionError|Error:/.test(line))
    return `Vitest failed: ${detail ?? failure.message ?? 'unknown error'}`
  }
}

/** Attach one Vitest failure reason to every test record in the workspace. */
export function recordVitestFailures(
  testRecords: ExampleRecord[],
  reason: string,
  failing: Map<string, WorkspaceFailure>,
): void {
  for (const record of testRecords) {
    const key = failureKey({
      file: record.mdFile,
      path: record.segment.path,
      hash: record.segment.hash,
    })
    const existing = failing.get(key)
    if (existing) existing.errors.push(reason)
    else
      failing.set(key, {
        file: record.mdFile,
        line: record.segment.pathLine,
        path: record.segment.path,
        hash: record.segment.hash,
        errors: [reason],
      })
  }
}

/** Run Vitest on test records when present and record any failures. */
export function runWorkspaceTests(
  workspace: string,
  nodeModules: string,
  records: ExampleRecord[],
  testRecords: ExampleRecord[],
  failing: Map<string, WorkspaceFailure>,
  workspaceIssues: WorkspaceIssue[],
): void {
  const vitestBin = path.join(nodeModules, 'vitest', 'vitest.mjs')
  if (!fs.existsSync(vitestBin)) {
    workspaceIssues.push({
      label: records[0].mdFile,
      detail: `Missing Vitest installation at ${vitestBin}; run npm ci --prefix tools/verify-examples/deps first`,
    })
    return
  }
  const reason = invokeVitest(workspace, vitestBin, testRecords)
  if (reason !== null) recordVitestFailures(testRecords, reason, failing)
}
