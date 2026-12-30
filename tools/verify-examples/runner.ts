import fs from 'node:fs'
import path from 'node:path'
import type { CliStream } from '../shared/cli.ts'
import type { VerifierContext } from './context.ts'
import type { ExampleRecord, WorkspaceFailure, WorkspaceIssue } from './types.ts'
import { prepareNextTypegen, recordTscDiagnostics, runTypecheck } from './typecheck.ts'
import { findTestRecords, runWorkspaceTests } from './vitest.ts'
import {
  buildFallbackByPath,
  createExampleWorkspace,
  createWorkspaceRoot,
  mergeLocalFailures,
  writeWorkspaceSegments,
} from './workspace.ts'
import { buildTsconfig } from './workspace-config.ts'

/** Build, typecheck, and test one temporary workspace for a reference file. */
export function verifyWorkspace(params: {
  workspace: string
  skill: string
  records: ExampleRecord[]
  fallbackByPath: Map<string, ExampleRecord>
  nodeModules: string
  tscBin: string
  nextBin: string
  failing: Map<string, WorkspaceFailure>
  workspaceIssues: WorkspaceIssue[]
}): void {
  const { workspace, skill, records, fallbackByPath, nodeModules, tscBin, nextBin, failing, workspaceIssues } = params
  createExampleWorkspace(workspace, nodeModules)
  const { ownByPath, localIssues } = writeWorkspaceSegments(workspace, records, fallbackByPath)
  mergeLocalFailures(failing, localIssues)

  const files = ['globals.d.ts', ...ownByPath.keys()]
  const tsconfigPath = path.join(workspace, 'tsconfig.json')
  if (skill === 'nextjs') prepareNextTypegen(workspace, files, records, nextBin, workspaceIssues)
  fs.writeFileSync(tsconfigPath, buildTsconfig(files))

  const tscOutput = runTypecheck(workspace, tscBin)
  const tscErrorCount = recordTscDiagnostics({
    tscOutput,
    records,
    ownByPath,
    fallbackByPath,
    failing,
    workspaceIssues,
  })
  const testRecords = findTestRecords(records)
  if (testRecords.length > 0 && tscErrorCount === 0) {
    runWorkspaceTests(workspace, nodeModules, records, testRecords, failing, workspaceIssues)
  }
}

/** Verify every skill's example workspaces and return how many were built. */
export function verifySkillGroups(
  groups: Map<string, ExampleRecord[]>,
  tempRoot: string,
  nodeModules: string,
  tscBin: string,
  nextBin: string,
  failing: Map<string, WorkspaceFailure>,
  workspaceIssues: WorkspaceIssue[],
): number {
  const skillIds = [...new Set([...groups.keys()].map((key) => key.split(':')[0]))].sort()
  let workspaceCount = 0
  let workspaceIndex = 0
  for (const skill of skillIds) {
    const fileEntries = [...groups.entries()]
      .filter(([key]) => key.startsWith(`${skill}:`))
      .map(([, records]) => records)
    const allRecords = fileEntries.flat()
    const fallbackByPath = buildFallbackByPath(allRecords)
    for (const records of fileEntries) {
      workspaceIndex += 1
      workspaceCount += 1
      const workspace = path.join(tempRoot, `workspace-${workspaceIndex}`)
      verifyWorkspace({
        workspace,
        skill,
        records,
        fallbackByPath,
        nodeModules,
        tscBin,
        nextBin,
        failing,
        workspaceIssues,
      })
    }
  }
  return workspaceCount
}

/** Run all skill workspaces in one temp root and always clean it up. */
export function verifyWorkspacesOutsideRepo(
  groups: Map<string, ExampleRecord[]>,
  root: string,
  context: VerifierContext,
  failing: Map<string, WorkspaceFailure>,
  workspaceIssues: WorkspaceIssue[],
  stderr: CliStream,
): number | null {
  const tempRoot = createWorkspaceRoot(root, stderr)
  if (!tempRoot) return null
  try {
    return verifySkillGroups(
      groups,
      tempRoot,
      context.nodeModules,
      context.tscBin,
      context.nextBin,
      failing,
      workspaceIssues,
    )
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true })
  }
}
