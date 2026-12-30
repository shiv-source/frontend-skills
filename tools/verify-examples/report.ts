import type { CliStream } from '../shared/cli.ts'
import type { ExampleBaseline } from '../shared/examples.ts'
import { buildBaselineMaps, collectVerificationIssues } from './baseline.ts'
import type { ConventionDebt, ExampleRecord, WorkspaceFailure, WorkspaceIssue } from './types.ts'

/** Print baseline/diagnostic results and return the verification exit code. */
export function reportVerificationResult(params: {
  groups: Map<string, ExampleRecord[]>
  workspaceCount: number
  packageVersion: string
  baseline: ExampleBaseline
  currentDebt: ConventionDebt
  failing: Map<string, WorkspaceFailure>
  workspaceIssues: WorkspaceIssue[]
  stdout: CliStream
  stderr: CliStream
}): number {
  const { groups, workspaceCount, packageVersion, baseline, currentDebt, failing, workspaceIssues, stdout, stderr } =
    params
  const maps = buildBaselineMaps(currentDebt, baseline)
  const { issues, baselinedMessages, baselinedFailures } = collectVerificationIssues({
    workspaceIssues,
    maps,
    failing,
  })
  // Baselined failure lines are informative and appear before the summary.
  for (const message of baselinedMessages) stdout.write(`${message}\n`)
  stdout.write(
    `Known-failure baseline: ${maps.baselineUnlabeled.size} unlabeled fence(s), ${maps.baselineDeprecated.size} deprecated-API fence(s), ${maps.baselineFailures.size} example failure(s); ${baselinedFailures} example failure(s) currently observed\n`,
  )
  if (issues.length > 0) {
    for (const issue of issues) stderr.write(`${issue}\n`)
    stdout.write(`Example verification failed with ${issues.length} issue(s)\n`)
    return 1
  }
  const skillCount = new Set([...groups.keys()].map((key) => key.split(':')[0])).size
  stdout.write(
    `Verified ${workspaceCount} example workspace(s) across ${skillCount} skill(s) with strict TypeScript ${packageVersion}\n`,
  )
  return 0
}
