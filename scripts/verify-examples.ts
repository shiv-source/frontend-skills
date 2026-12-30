#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { collectConventionDebt, loadBaseline, type ExampleBaseline } from './lib/examples.ts'
import { hasNextDependency, runNextFixture, runTailwindFixture } from './lib/example-fixtures.ts'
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
} from './lib/example-harness.ts'

export interface CliStream {
  write(chunk: string): unknown
}

export interface VerifyExamplesOptions {
  cwd?: string
  stdout?: CliStream
  stderr?: CliStream
}

export function runVerifyExamples(argv: string[], options: VerifyExamplesOptions = {}): number {
  const root = options.cwd ?? process.cwd()
  const stdout = options.stdout ?? process.stdout
  const stderr = options.stderr ?? process.stderr
  let updateBaseline = false
  for (const arg of argv) {
    if (arg === '--update-baseline') {
      updateBaseline = true
    } else if (arg.startsWith('-')) {
      stderr.write(`Unknown flag: ${arg}\n`)
      return 1
    } else {
      stderr.write(`Unexpected argument: ${arg}\n`)
      return 1
    }
  }

  const nodeModules = path.join(root, 'node_modules')
  const tscBin = path.join(nodeModules, 'typescript', 'bin', 'tsc')
  const nextBin = path.join(nodeModules, 'next', 'dist', 'bin', 'next')
  if (!fs.existsSync(tscBin)) {
    stderr.write(`Missing TypeScript installation at ${tscBin}; run npm ci first\n`)
    return 1
  }

  let baseline: ExampleBaseline
  try {
    baseline = loadBaseline(root)
  } catch (error) {
    stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    return 1
  }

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

  const groups = collectRecords(root)
  const failing = new Map<string, WorkspaceFailure>()
  const workspaceIssues: WorkspaceIssue[] = []
  let workspaceCount = 0
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-examples-'))
  const tempRelative = path.relative(path.resolve(root), path.resolve(tempRoot))
  if (!tempRelative.startsWith('..') && !path.isAbsolute(tempRelative)) {
    fs.rmSync(tempRoot, { recursive: true, force: true })
    stderr.write('Refusing to create example workspace inside the repository\n')
    return 1
  }

  try {
    const skillIds = [...new Set([...groups.keys()].map((key) => key.split(':')[0]))].sort()
    let workspaceIndex = 0
    for (const skill of skillIds) {
      const fileEntries = [...groups.entries()]
        .filter(([key]) => key.startsWith(`${skill}:`))
        .map(([, records]) => records)
      const allRecords = fileEntries.flat()
      const pathHashes = new Map<string, Map<string, ExampleRecord>>()
      for (const record of allRecords) {
        const hashes = pathHashes.get(record.segment.path) ?? new Map<string, ExampleRecord>()
        if (!hashes.has(record.segment.hash)) hashes.set(record.segment.hash, record)
        pathHashes.set(record.segment.path, hashes)
      }
      const fallbackByPath = new Map<string, ExampleRecord>()
      for (const [examplePath, hashes] of pathHashes) {
        if (hashes.size === 1) fallbackByPath.set(examplePath, [...hashes.values()][0])
      }

      for (const records of fileEntries) {
        workspaceIndex += 1
        workspaceCount += 1
        const workspace = path.join(tempRoot, `workspace-${workspaceIndex}`)
        fs.mkdirSync(workspace, { recursive: true })
        fs.symlinkSync(
          nodeModules,
          path.join(workspace, 'node_modules'),
          process.platform === 'win32' ? 'junction' : 'dir',
        )
        fs.writeFileSync(path.join(workspace, 'globals.d.ts'), GLOBALS_DTS)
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
        for (const issue of localIssues) {
          const key = failureKey(issue)
          const existing = failing.get(key)
          if (existing) existing.errors.push(...issue.errors)
          else failing.set(key, issue)
        }

        const usesNext = skill === 'nextjs'
        const files = ['globals.d.ts', ...ownByPath.keys()]
        const tsconfigPath = path.join(workspace, 'tsconfig.json')
        if (usesNext) {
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
        fs.writeFileSync(tsconfigPath, buildTsconfig(files))

        let tscOutput = ''
        try {
          tscOutput = execFileSync(process.execPath, [tscBin, '--noEmit', '-p', 'tsconfig.json'], {
            cwd: workspace,
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'pipe'],
            timeout: 120_000,
            maxBuffer: 10 * 1024 * 1024,
          })
        } catch (error) {
          const failure = error as { stdout?: unknown; stderr?: unknown }
          tscOutput = `${String(failure.stdout ?? '')}${String(failure.stderr ?? '')}`
        }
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

        const testRecords = records.filter(
          (record) => /(?:^|\s)test(?:\s|$)/i.test(record.info) && /\.test\.(?:ts|tsx)$/.test(record.segment.path),
        )
        if (testRecords.length > 0 && errors.length === 0) {
          const vitestBin = path.join(nodeModules, 'vitest', 'vitest.mjs')
          if (!fs.existsSync(vitestBin)) {
            workspaceIssues.push({
              label: records[0].mdFile,
              detail: `Missing Vitest installation at ${vitestBin}; run npm ci first`,
            })
          } else {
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
            } catch (error) {
              const failure = error as { stdout?: unknown; stderr?: unknown; message?: string }
              const detail = `${String(failure.stderr ?? '')}${String(failure.stdout ?? '')}`
                .split(/\r?\n/)
                .map((line) => line.trim())
                .find((line) => /FAIL|AssertionError|Error:/.test(line))
              for (const record of testRecords) {
                const key = failureKey({
                  file: record.mdFile,
                  path: record.segment.path,
                  hash: record.segment.hash,
                })
                const existing = failing.get(key)
                const reason = `Vitest failed: ${detail ?? failure.message ?? 'unknown error'}`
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
          }
        }
      }
    }
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true })
  }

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

  const currentDebt = collectConventionDebt(root)
  const currentUnlabeled = new Map(currentDebt.unlabeledFences.map((entry) => [unlabeledKey(entry), entry]))
  const currentDeprecated = new Map(currentDebt.deprecatedApiFences.map((entry) => [deprecatedKey(entry), entry]))
  const baselineUnlabeled = new Map(baseline.unlabeledFences.map((entry) => [unlabeledKey(entry), entry]))
  const baselineDeprecated = new Map(baseline.deprecatedApiFences.map((entry) => [deprecatedKey(entry), entry]))
  const baselineFailures = new Map(baseline.exampleFailures.map((entry) => [failureKey(entry), entry]))

  const sortedFailures = [...failing.values()].sort(
    (a, b) =>
      a.file.localeCompare(b.file) || a.line - b.line || a.path.localeCompare(b.path) || a.hash.localeCompare(b.hash),
  )

  if (updateBaseline) {
    if (workspaceIssues.length > 0) {
      for (const issue of workspaceIssues) {
        stderr.write(`Workspace failure (${issue.label}): ${issue.detail}\n`)
      }
      stdout.write(`Cannot update baseline with ${workspaceIssues.length} unattributed workspace failure(s)\n`)
      return 1
    }
    const nextBaseline: ExampleBaseline = {
      version: 1,
      generated: new Date().toISOString().slice(0, 10),
      unlabeledFences: currentDebt.unlabeledFences,
      deprecatedApiFences: currentDebt.deprecatedApiFences,
      exampleFailures: sortFailures(sortedFailures),
    }
    const baselinePath = path.join(root, 'scripts', 'verify-examples-baseline.json')
    fs.mkdirSync(path.dirname(baselinePath), { recursive: true })
    fs.writeFileSync(baselinePath, `${JSON.stringify(nextBaseline, null, 2)}\n`)
    stdout.write(
      `Updated baseline: ${nextBaseline.unlabeledFences.length} unlabeled fence(s), ${nextBaseline.deprecatedApiFences.length} deprecated-API fence(s), ${nextBaseline.exampleFailures.length} example failure(s)\n`,
    )
    return 0
  }

  const issues: string[] = []
  for (const issue of workspaceIssues) {
    issues.push(`Workspace failure (${issue.label}): ${issue.detail}`)
  }
  for (const [key, entry] of currentUnlabeled) {
    if (!baselineUnlabeled.has(key)) {
      issues.push(`Unbaselined unlabeled TS/TSX fence: ${entry.file}:${entry.line} (${entry.info ?? 'ts'})`)
    }
  }
  for (const [key, entry] of baselineUnlabeled) {
    if (!currentUnlabeled.has(key)) {
      issues.push(
        `Stale baseline entry: unlabeled fence ${entry.file}:${entry.line} (${entry.hash}) — remove or update scripts/verify-examples-baseline.json`,
      )
    }
  }
  for (const [key, entry] of currentDeprecated) {
    if (!baselineDeprecated.has(key)) {
      issues.push(`Unbaselined deprecated-API fence: ${entry.file}:${entry.line} (${entry.pattern})`)
    }
  }
  for (const [key, entry] of baselineDeprecated) {
    if (!currentDeprecated.has(key)) {
      issues.push(
        `Stale baseline entry: deprecated-API fence ${entry.file}:${entry.line} (${entry.pattern}, ${entry.hash}) — remove or update scripts/verify-examples-baseline.json`,
      )
    }
  }
  for (const [key, failure] of failing) {
    const baselined = baselineFailures.get(key)
    if (baselined) {
      stdout.write(
        `Baselined example failure: ${failure.file}:${failure.line} ${failure.path} — ${failure.errors[0] ?? 'type error'}\n`,
      )
    } else {
      issues.push(
        `Unbaselined example failure: ${failure.file}:${failure.line} ${failure.path} — ${failure.errors.join(' | ')}`,
      )
    }
  }
  for (const [key, entry] of baselineFailures) {
    if (!failing.has(key)) {
      issues.push(
        `Stale baseline entry: example failure ${entry.file}:${entry.line} ${entry.path} (${entry.hash}) — remove or update scripts/verify-examples-baseline.json`,
      )
    }
  }

  const baselinedFailures = [...failing.keys()].filter((key) => baselineFailures.has(key)).length
  stdout.write(
    `Known-failure baseline: ${baselineUnlabeled.size} unlabeled fence(s), ${baselineDeprecated.size} deprecated-API fence(s), ${baselineFailures.size} example failure(s); ${baselinedFailures} example failure(s) currently observed\n`,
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

const isEntryPoint =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href

if (isEntryPoint) {
  process.exitCode = runVerifyExamples(process.argv.slice(2))
}
