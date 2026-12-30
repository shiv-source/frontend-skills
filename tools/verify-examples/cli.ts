import type { CliStream } from '../shared/cli.ts'
import { collectConventionDebt } from '../shared/examples.ts'
import { parseVerifyCliArgs } from './args.ts'
import { sortWorkspaceFailures, updateBaselineOrFail } from './baseline.ts'
import { loadVerifierContext } from './context.ts'
import { collectRecords } from './records.ts'
import type { WorkspaceFailure, WorkspaceIssue } from './types.ts'
import { runOptionalFixtures } from './optional-fixtures.ts'
import { reportVerificationResult } from './report.ts'
import { verifyWorkspacesOutsideRepo } from './runner.ts'

export interface VerifyExamplesOptions {
  cwd?: string
  stdout?: CliStream
  stderr?: CliStream
}

/** Execute the example verifier CLI and return its process exit code. */
export function runVerifyExamples(argv: string[], options: VerifyExamplesOptions = {}): number {
  const root = options.cwd ?? process.cwd()
  const stdout = options.stdout ?? process.stdout
  const stderr = options.stderr ?? process.stderr

  const parsed = parseVerifyCliArgs(argv, stderr)
  if (!parsed) return 1
  const context = loadVerifierContext(root, stderr)
  if (!context) return 1

  const groups = collectRecords(root)
  const failing = new Map<string, WorkspaceFailure>()
  const workspaceIssues: WorkspaceIssue[] = []
  const workspaceCount = verifyWorkspacesOutsideRepo(groups, root, context, failing, workspaceIssues, stderr)
  if (workspaceCount === null) return 1

  runOptionalFixtures(groups, root, workspaceIssues, stdout)
  const currentDebt = collectConventionDebt(root)
  const sortedFailures = sortWorkspaceFailures(failing)
  if (parsed.updateBaseline) {
    return updateBaselineOrFail(root, workspaceIssues, currentDebt, sortedFailures, stdout, stderr)
  }
  return reportVerificationResult({
    groups,
    workspaceCount,
    packageVersion: context.packageVersion,
    baseline: context.baseline,
    currentDebt,
    failing,
    workspaceIssues,
    stdout,
    stderr,
  })
}
