import fs from 'node:fs'
import path from 'node:path'
import type { CliStream } from '../shared/cli.ts'
import type {
  BaselineDeprecatedEntry,
  BaselineFailureEntry,
  BaselineUnlabeledEntry,
  ConventionDebt,
  ExampleBaseline,
} from '../shared/examples.ts'
import { deprecatedKey, failureKey, sortFailures, unlabeledKey } from './baseline-keys.ts'
import type { WorkspaceFailure, WorkspaceIssue } from './types.ts'

/** Keyed views of current and baselined convention debt. */
export interface BaselineMaps {
  currentUnlabeled: Map<string, BaselineUnlabeledEntry>
  currentDeprecated: Map<string, BaselineDeprecatedEntry>
  baselineUnlabeled: Map<string, BaselineUnlabeledEntry>
  baselineDeprecated: Map<string, BaselineDeprecatedEntry>
  baselineFailures: Map<string, BaselineFailureEntry>
}

/** Build keyed baseline lookups from current debt and the stored baseline. */
export function buildBaselineMaps(currentDebt: ConventionDebt, baseline: ExampleBaseline): BaselineMaps {
  return {
    currentUnlabeled: new Map(currentDebt.unlabeledFences.map((entry) => [unlabeledKey(entry), entry])),
    currentDeprecated: new Map(currentDebt.deprecatedApiFences.map((entry) => [deprecatedKey(entry), entry])),
    baselineUnlabeled: new Map(baseline.unlabeledFences.map((entry) => [unlabeledKey(entry), entry])),
    baselineDeprecated: new Map(baseline.deprecatedApiFences.map((entry) => [deprecatedKey(entry), entry])),
    baselineFailures: new Map(baseline.exampleFailures.map((entry) => [failureKey(entry), entry])),
  }
}

/** Write the updated baseline JSON file and its confirmation message. */
export function writeUpdatedBaseline(
  root: string,
  currentDebt: ConventionDebt,
  sortedFailures: WorkspaceFailure[],
  stdout: CliStream,
): void {
  const nextBaseline: ExampleBaseline = {
    version: 1,
    generated: new Date().toISOString().slice(0, 10),
    unlabeledFences: currentDebt.unlabeledFences,
    deprecatedApiFences: currentDebt.deprecatedApiFences,
    exampleFailures: sortFailures(sortedFailures),
  }
  const baselinePath = path.join(root, 'tools', 'verify-examples', 'verify-examples-baseline.json')
  fs.mkdirSync(path.dirname(baselinePath), { recursive: true })
  fs.writeFileSync(baselinePath, `${JSON.stringify(nextBaseline, null, 2)}\n`)
  stdout.write(
    `Updated baseline: ${nextBaseline.unlabeledFences.length} unlabeled fence(s), ${nextBaseline.deprecatedApiFences.length} deprecated-API fence(s), ${nextBaseline.exampleFailures.length} example failure(s)\n`,
  )
}

/** Build unlabeled and deprecated-API baseline issues in stable output order. */
export function collectConventionIssues(maps: BaselineMaps): string[] {
  const issues: string[] = []
  for (const [key, entry] of maps.currentUnlabeled) {
    if (!maps.baselineUnlabeled.has(key)) {
      issues.push(`Unbaselined unlabeled TS/TSX fence: ${entry.file}:${entry.line} (${entry.info ?? 'ts'})`)
    }
  }
  for (const [key, entry] of maps.baselineUnlabeled) {
    if (!maps.currentUnlabeled.has(key)) {
      issues.push(
        `Stale baseline entry: unlabeled fence ${entry.file}:${entry.line} (${entry.hash}) — remove or update tools/verify-examples/verify-examples-baseline.json`,
      )
    }
  }
  for (const [key, entry] of maps.currentDeprecated) {
    if (!maps.baselineDeprecated.has(key)) {
      issues.push(`Unbaselined deprecated-API fence: ${entry.file}:${entry.line} (${entry.pattern})`)
    }
  }
  for (const [key, entry] of maps.baselineDeprecated) {
    if (!maps.currentDeprecated.has(key)) {
      issues.push(
        `Stale baseline entry: deprecated-API fence ${entry.file}:${entry.line} (${entry.pattern}, ${entry.hash}) — remove or update tools/verify-examples/verify-examples-baseline.json`,
      )
    }
  }
  return issues
}

/** Classify example failures as baselined messages or new/stale issues. */
export function collectFailureIssues(
  failing: Map<string, WorkspaceFailure>,
  maps: BaselineMaps,
): { issues: string[]; baselinedMessages: string[]; baselinedFailures: number } {
  const issues: string[] = []
  const baselinedMessages: string[] = []
  for (const [key, failure] of failing) {
    const baselined = maps.baselineFailures.get(key)
    if (baselined) {
      baselinedMessages.push(
        `Baselined example failure: ${failure.file}:${failure.line} ${failure.path} — ${failure.errors[0] ?? 'type error'}`,
      )
    } else {
      issues.push(
        `Unbaselined example failure: ${failure.file}:${failure.line} ${failure.path} — ${failure.errors.join(' | ')}`,
      )
    }
  }
  for (const [key, entry] of maps.baselineFailures) {
    if (!failing.has(key)) {
      issues.push(
        `Stale baseline entry: example failure ${entry.file}:${entry.line} ${entry.path} (${entry.hash}) — remove or update tools/verify-examples/verify-examples-baseline.json`,
      )
    }
  }
  const baselinedFailures = [...failing.keys()].filter((key) => maps.baselineFailures.has(key)).length
  return { issues, baselinedMessages, baselinedFailures }
}

/** Build the ordered issue list and baselined failure messages without writing output. */
export function collectVerificationIssues(params: {
  workspaceIssues: WorkspaceIssue[]
  maps: BaselineMaps
  failing: Map<string, WorkspaceFailure>
}): { issues: string[]; baselinedMessages: string[]; baselinedFailures: number } {
  const { workspaceIssues, maps, failing } = params
  // Keep section order stable: workspace issues, convention debt, then example failures.
  const issues = workspaceIssues.map((issue) => `Workspace failure (${issue.label}): ${issue.detail}`)
  issues.push(...collectConventionIssues(maps))
  const failures = collectFailureIssues(failing, maps)
  issues.push(...failures.issues)
  return {
    issues,
    baselinedMessages: failures.baselinedMessages,
    baselinedFailures: failures.baselinedFailures,
  }
}

/** Sort observed failures in the same order used for baseline entries. */
export function sortWorkspaceFailures(failing: Map<string, WorkspaceFailure>): WorkspaceFailure[] {
  return [...failing.values()].sort(
    (a, b) =>
      a.file.localeCompare(b.file) || a.line - b.line || a.path.localeCompare(b.path) || a.hash.localeCompare(b.hash),
  )
}

/** Update the checked-in baseline, refusing when unattributed workspace failures exist. */
export function updateBaselineOrFail(
  root: string,
  workspaceIssues: WorkspaceIssue[],
  currentDebt: ConventionDebt,
  sortedFailures: WorkspaceFailure[],
  stdout: CliStream,
  stderr: CliStream,
): number {
  if (workspaceIssues.length > 0) {
    for (const issue of workspaceIssues) {
      stderr.write(`Workspace failure (${issue.label}): ${issue.detail}\n`)
    }
    stdout.write(`Cannot update baseline with ${workspaceIssues.length} unattributed workspace failure(s)\n`)
    return 1
  }
  writeUpdatedBaseline(root, currentDebt, sortedFailures, stdout)
  return 0
}
