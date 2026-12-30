import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { CliStream } from '../shared/cli.ts'
import {
  collectConventionDebt,
  loadBaseline,
  type BaselineDeprecatedEntry,
  type BaselineFailureEntry,
  type BaselineUnlabeledEntry,
  type ConventionDebt,
  type ExampleBaseline,
} from '../shared/examples.ts'
import { hasNextDependency, runNextFixture, runTailwindFixture } from './fixtures.ts'
import {
  buildTsconfig,
  collectGeneratedTypes,
  collectRecords,
  deprecatedKey,
  failureKey,
  GLOBALS_DTS,
  NEXT_ENV_DTS,
  parseTscErrors,
  sortFailures,
  unlabeledKey,
  writeWorkspaceFile,
  type ExampleRecord,
  type WorkspaceFailure,
  type WorkspaceIssue,
} from './harness.ts'

/** CLI options for the example verifier, with injectable streams for tests. */
export interface VerifyExamplesOptions {
  cwd?: string
  stdout?: CliStream
  stderr?: CliStream
}

interface VerifyCliArgs {
  updateBaseline: boolean
}

/** Keyed views of current and baselined convention debt. */
interface BaselineMaps {
  currentUnlabeled: Map<string, BaselineUnlabeledEntry>
  currentDeprecated: Map<string, BaselineDeprecatedEntry>
  baselineUnlabeled: Map<string, BaselineUnlabeledEntry>
  baselineDeprecated: Map<string, BaselineDeprecatedEntry>
  baselineFailures: Map<string, BaselineFailureEntry>
}

/** Parse verifier flags; return null after reporting the first invalid argument. */
function parseVerifyCliArgs(argv: string[], stderr: CliStream): VerifyCliArgs | null {
  const parsed: VerifyCliArgs = { updateBaseline: false }
  for (const arg of argv) {
    if (arg === '--update-baseline') parsed.updateBaseline = true
    else if (arg.startsWith('-')) {
      stderr.write(`Unknown flag: ${arg}\n`)
      return null
    } else {
      stderr.write(`Unexpected argument: ${arg}\n`)
      return null
    }
  }
  return parsed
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

/** Create a temp workspace root outside the repository, or report and return null. */
function createWorkspaceRoot(root: string, stderr: CliStream): string | null {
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
function buildFallbackByPath(allRecords: ExampleRecord[]): Map<string, ExampleRecord> {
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
function createExampleWorkspace(workspace: string, nodeModules: string): void {
  fs.mkdirSync(workspace, { recursive: true })
  fs.symlinkSync(nodeModules, path.join(workspace, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir')
  fs.writeFileSync(path.join(workspace, 'globals.d.ts'), GLOBALS_DTS)
}

/** Write the file's own segments and shared fallback files into a workspace. */
function writeWorkspaceSegments(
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
function mergeLocalFailures(failing: Map<string, WorkspaceFailure>, localIssues: WorkspaceFailure[]): void {
  for (const issue of localIssues) {
    const key = failureKey(issue)
    const existing = failing.get(key)
    if (existing) existing.errors.push(...issue.errors)
    else failing.set(key, issue)
  }
}

/** Run Next.js typegen when a skill's workspace needs generated route types. */
function prepareNextTypegen(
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
      detail: `Missing Next.js installation at ${nextBin}; run npm ci first`,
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
function runTypecheck(workspace: string, tscBin: string): string {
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

interface TscDiagnosticsContext {
  tscOutput: string
  records: ExampleRecord[]
  ownByPath: Map<string, ExampleRecord>
  fallbackByPath: Map<string, ExampleRecord>
  failing: Map<string, WorkspaceFailure>
  workspaceIssues: WorkspaceIssue[]
}

/** Attribute tsc diagnostics to example records and return the diagnostic count. */
function recordTscDiagnostics(context: TscDiagnosticsContext): number {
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

/** Select `ts test` fences that should run under Vitest. */
function findTestRecords(records: ExampleRecord[]): ExampleRecord[] {
  return records.filter(
    (record) => /(?:^|\s)test(?:\s|$)/i.test(record.info) && /\.test\.(?:ts|tsx)$/.test(record.segment.path),
  )
}

/** Invoke Vitest on test records and return a failure reason, or null on success. */
function invokeVitest(workspace: string, vitestBin: string, testRecords: ExampleRecord[]): string | null {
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
function recordVitestFailures(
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
function runWorkspaceTests(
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
      detail: `Missing Vitest installation at ${vitestBin}; run npm ci first`,
    })
    return
  }
  const reason = invokeVitest(workspace, vitestBin, testRecords)
  if (reason !== null) recordVitestFailures(testRecords, reason, failing)
}

/** Build, typecheck, and test one temporary workspace for a reference file. */
function verifyWorkspace(params: {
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
function verifySkillGroups(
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

/** Run optional Tailwind and Next.js fixture builds for present skills. */
function runOptionalFixtures(
  groups: Map<string, ExampleRecord[]>,
  root: string,
  workspaceIssues: WorkspaceIssue[],
  stdout: CliStream,
): void {
  const skillSet = new Set([...groups.keys()].map((key) => key.split(':')[0]))
  if (skillSet.has('tailwind-css')) {
    const tailwindIssue = runTailwindFixture(root)
    if (tailwindIssue) workspaceIssues.push({ label: 'tailwind-css fixture', detail: tailwindIssue })
    else stdout.write('Verified Tailwind 4.3.5 compile fixture\n')
  }
  if (skillSet.has('nextjs') && hasNextDependency(root)) {
    const nextIssue = runNextFixture(root)
    if (nextIssue) workspaceIssues.push({ label: 'nextjs minimal build fixture', detail: nextIssue })
    else stdout.write('Verified Next.js minimal build fixture\n')
  }
}

/** Build keyed baseline lookups from current debt and the stored baseline. */
function buildBaselineMaps(currentDebt: ConventionDebt, baseline: ExampleBaseline): BaselineMaps {
  return {
    currentUnlabeled: new Map(currentDebt.unlabeledFences.map((entry) => [unlabeledKey(entry), entry])),
    currentDeprecated: new Map(currentDebt.deprecatedApiFences.map((entry) => [deprecatedKey(entry), entry])),
    baselineUnlabeled: new Map(baseline.unlabeledFences.map((entry) => [unlabeledKey(entry), entry])),
    baselineDeprecated: new Map(baseline.deprecatedApiFences.map((entry) => [deprecatedKey(entry), entry])),
    baselineFailures: new Map(baseline.exampleFailures.map((entry) => [failureKey(entry), entry])),
  }
}

/** Write the updated baseline JSON file and its confirmation message. */
function writeUpdatedBaseline(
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
function collectConventionIssues(maps: BaselineMaps): string[] {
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
function collectFailureIssues(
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
function collectVerificationIssues(params: {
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

/** Resolved paths, baseline, and TypeScript version shared by the verifier phases. */
interface VerifierContext {
  nodeModules: string
  tscBin: string
  nextBin: string
  baseline: ExampleBaseline
  packageVersion: string
}

/** Check required installations and load the baseline before running workspaces. */
function loadVerifierContext(root: string, stderr: CliStream): VerifierContext | null {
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

/** Run all skill workspaces in one temp root and always clean it up. */
function verifyWorkspacesOutsideRepo(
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

/** Sort observed failures in the same order used for baseline entries. */
function sortWorkspaceFailures(failing: Map<string, WorkspaceFailure>): WorkspaceFailure[] {
  return [...failing.values()].sort(
    (a, b) =>
      a.file.localeCompare(b.file) || a.line - b.line || a.path.localeCompare(b.path) || a.hash.localeCompare(b.hash),
  )
}

/** Update the checked-in baseline, refusing when unattributed workspace failures exist. */
function updateBaselineOrFail(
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

/** Print baseline/diagnostic results and return the verification exit code. */
function reportVerificationResult(params: {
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
