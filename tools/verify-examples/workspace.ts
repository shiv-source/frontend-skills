import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { CliStream } from '../shared/cli.ts'
import { failureKey } from './baseline-keys.ts'
import type { ExampleRecord, WorkspaceFailure } from './types.ts'
import { GLOBALS_DTS } from './workspace-config.ts'

/** Write an example segment inside a temporary workspace, rejecting escapes. */
export function writeWorkspaceFile(workspace: string, relativePath: string, content: string): string | null {
  const normalized = relativePath.replace(/\\/g, '/')
  if (
    normalized.startsWith('/') ||
    normalized.split('/').some((part) => part === '' || part === '.' || part === '..')
  ) {
    return `Invalid example path "${relativePath}"`
  }
  const destination = path.resolve(workspace, normalized)
  const workspacePrefix = `${path.resolve(workspace)}${path.sep}`
  if (!destination.startsWith(workspacePrefix)) {
    return `Example path "${relativePath}" escapes the workspace`
  }
  fs.mkdirSync(path.dirname(destination), { recursive: true })
  fs.writeFileSync(destination, content)
  return null
}

/** Create a temp workspace root outside the repository, or report and return null. */
export function createWorkspaceRoot(root: string, stderr: CliStream): string | null {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-examples-'))
  const tempRelative = path.relative(path.resolve(root), path.resolve(tempRoot))
  // Never assemble example workspaces inside the repository; they could pollute git status.
  if (!tempRelative.startsWith('..') && !path.isAbsolute(tempRelative)) {
    fs.rmSync(tempRoot, { recursive: true, force: true })
    stderr.write('Refusing to create example workspace inside the repository\n')
    return null
  }
  return tempRoot
}

/** Find records whose path has exactly one hash across a skill's examples. */
export function buildFallbackByPath(allRecords: ExampleRecord[]): Map<string, ExampleRecord> {
  const pathHashes = new Map<string, Map<string, ExampleRecord>>()
  for (const record of allRecords) {
    const hashes = pathHashes.get(record.segment.path) ?? new Map<string, ExampleRecord>()
    if (!hashes.has(record.segment.hash)) hashes.set(record.segment.hash, record)
    pathHashes.set(record.segment.path, hashes)
  }
  const fallbackByPath = new Map<string, ExampleRecord>()
  for (const [examplePath, hashes] of pathHashes) {
    // Ambiguous duplicates (different content) cannot be used as shared fallback files.
    if (hashes.size === 1) fallbackByPath.set(examplePath, [...hashes.values()][0])
  }
  return fallbackByPath
}

/** Create a workspace directory with shared node_modules and ambient CSS types. */
export function createExampleWorkspace(workspace: string, nodeModules: string): void {
  fs.mkdirSync(workspace, { recursive: true })
  fs.symlinkSync(nodeModules, path.join(workspace, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir')
  fs.writeFileSync(path.join(workspace, 'globals.d.ts'), GLOBALS_DTS)
}

/** Write the file's own segments and shared fallback files into a workspace. */
export function writeWorkspaceSegments(
  workspace: string,
  records: ExampleRecord[],
  fallbackByPath: Map<string, ExampleRecord>,
): { ownByPath: Map<string, ExampleRecord>; localIssues: WorkspaceFailure[] } {
  const ownByPath = new Map<string, ExampleRecord>()
  const localIssues: WorkspaceFailure[] = []
  for (const record of records) {
    const existing = ownByPath.get(record.segment.path)
    if (existing) {
      if (existing.segment.hash !== record.segment.hash) {
        localIssues.push({
          file: record.mdFile,
          line: record.segment.pathLine,
          path: record.segment.path,
          hash: record.segment.hash,
          errors: [`Duplicate path "${record.segment.path}" in this reference with different content`],
        })
      }
      continue
    }
    ownByPath.set(record.segment.path, record)
    const writeError = writeWorkspaceFile(workspace, record.segment.path, `${record.segment.body}\n`)
    if (writeError) {
      localIssues.push({
        file: record.mdFile,
        line: record.segment.pathLine,
        path: record.segment.path,
        hash: record.segment.hash,
        errors: [writeError],
      })
    }
  }
  const ownPaths = new Set(ownByPath.keys())
  for (const [examplePath, fallback] of fallbackByPath) {
    if (ownPaths.has(examplePath)) continue
    const writeError = writeWorkspaceFile(workspace, examplePath, `${fallback.segment.body}\n`)
    if (writeError) {
      localIssues.push({
        file: fallback.mdFile,
        line: fallback.segment.pathLine,
        path: fallback.segment.path,
        hash: fallback.segment.hash,
        errors: [writeError],
      })
    }
  }
  return { ownByPath, localIssues }
}

/** Merge workspace-local issues into the shared failure map. */
export function mergeLocalFailures(failing: Map<string, WorkspaceFailure>, localIssues: WorkspaceFailure[]): void {
  for (const issue of localIssues) {
    const key = failureKey(issue)
    const existing = failing.get(key)
    if (existing) existing.errors.push(...issue.errors)
    else failing.set(key, issue)
  }
}
