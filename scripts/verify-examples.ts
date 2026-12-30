#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { extractCodeFences } from './lib/markdown.ts'
import {
  collectConventionDebt,
  extractExampleSegments,
  isRunnableExampleFence,
  loadBaseline,
  type BaselineFailureEntry,
  type ExampleBaseline,
  type ExampleSegment,
} from './validate-skills.ts'

export interface CliStream {
  write(chunk: string): unknown
}

export interface VerifyExamplesOptions {
  cwd?: string
  stdout?: CliStream
  stderr?: CliStream
}

interface ExampleRecord {
  mdFile: string
  fenceLine: number
  info: string
  segment: ExampleSegment
}

interface WorkspaceFailure {
  file: string
  line: number
  path: string
  hash: string
  errors: string[]
}

interface WorkspaceIssue {
  label: string
  detail: string
}

function walkMarkdownFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return []
  const files: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...walkMarkdownFiles(full))
    else if (entry.isFile() && entry.name.endsWith('.md')) files.push(full)
  }
  return files.sort()
}

function collectRecords(root: string): Map<string, ExampleRecord[]> {
  const skillsRoot = path.join(root, 'skills')
  const bySkill = new Map<string, Map<string, ExampleRecord[]>>()
  for (const fullPath of walkMarkdownFiles(skillsRoot)) {
    const mdFile = path.relative(root, fullPath).split(path.sep).join('/')
    const parts = mdFile.split('/')
    const skill = parts[1]
    if (!skill) continue
    const content = fs.readFileSync(fullPath, 'utf8')
    const { fences } = extractCodeFences(content)
    const perFile = new Map<string, ExampleRecord[]>()
    for (const fence of fences) {
      if (!isRunnableExampleFence(fence.info)) continue
      const parsed = extractExampleSegments(fence)
      if (!parsed.labeled || parsed.segments.length === 0) continue
      for (const segment of parsed.segments) {
        perFile.set(mdFile, [
          ...(perFile.get(mdFile) ?? []),
          { mdFile, fenceLine: fence.startLine, info: fence.info, segment },
        ])
      }
    }
    if (perFile.size === 0) continue
    const skillMap = bySkill.get(skill) ?? new Map<string, ExampleRecord[]>()
    for (const [file, records] of perFile) skillMap.set(file, records)
    bySkill.set(skill, skillMap)
  }
  const result = new Map<string, ExampleRecord[]>()
  for (const [skill, fileMap] of bySkill) {
    for (const [file, records] of fileMap) result.set(`${skill}:${file}`, records)
  }
  return result
}

function writeWorkspaceFile(workspace: string, relativePath: string, content: string): string | null {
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

function parseTscErrors(output: string): {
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

function collectGeneratedTypes(workspace: string): string[] {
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

function buildTsconfig(files: string[]): string {
  return `${JSON.stringify(
    {
      compilerOptions: {
        target: 'ES2024',
        lib: ['ES2024', 'DOM', 'DOM.Iterable'],
        module: 'ESNext',
        moduleResolution: 'Bundler',
        jsx: 'react-jsx',
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        resolveJsonModule: true,
        isolatedModules: true,
        forceConsistentCasingInFileNames: true,
        types: ['node'],
      },
      files,
    },
    null,
    2,
  )}\n`
}

const GLOBALS_DTS = `declare module '*.module.css' {
  const classes: Record<string, string>
  export default classes
}
declare module '*.css';
`

const NEXT_ENV_DTS = `/// <reference types="next" />
/// <reference types="next/image-types/global" />
`

function failureKey(entry: { file: string; path: string; hash: string }): string {
  return `${entry.file}|${entry.path}|${entry.hash}`
}

function unlabeledKey(entry: { file: string; hash: string }): string {
  return `${entry.file}|${entry.hash}`
}

function deprecatedKey(entry: { file: string; pattern: string; hash: string }): string {
  return `${entry.file}|${entry.pattern}|${entry.hash}`
}

function sortFailures(entries: WorkspaceFailure[]): BaselineFailureEntry[] {
  return entries
    .map((failure) => ({
      file: failure.file,
      line: failure.line,
      path: failure.path,
      hash: failure.hash,
      ...(failure.errors[0] ? { reason: failure.errors[0].slice(0, 200) } : {}),
    }))
    .sort(
      (a, b) =>
        a.file.localeCompare(b.file) || a.line - b.line || a.path.localeCompare(b.path) || a.hash.localeCompare(b.hash),
    )
}

function runTailwindFixture(root: string): string | null {
  const nodeModules = path.join(root, 'node_modules')
  const cli = path.join(nodeModules, '@tailwindcss', 'cli', 'dist', 'index.mjs')
  if (!fs.existsSync(cli)) return null
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-tailwind-'))
  try {
    fs.symlinkSync(nodeModules, path.join(tempDir, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir')
    fs.writeFileSync(
      path.join(tempDir, 'input.css'),
      `@import 'tailwindcss' source(none);\n@source './index.html';\n@theme { --color-brand-500: oklch(0.62 0.17 250); --color-brand-700: oklch(0.5 0.19 250); }\n@utility indent-* { text-indent: --value(integer, --default(4)); }\n`,
    )
    fs.writeFileSync(
      path.join(tempDir, 'index.html'),
      '<div class="@container-size h-48 bg-brand-500 hover:bg-brand-700 focus-visible:outline-brand-700 aria-invalid:border-red-700 outline-hidden forced-colors:bg-black indent-2 inset-s-4"></div>\n',
    )
    execFileSync(process.execPath, [cli, '-i', 'input.css', '-o', 'out.css'], {
      cwd: tempDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60_000,
    })
    const css = fs.readFileSync(path.join(tempDir, 'out.css'), 'utf8')
    const expected = [
      '.bg-brand-500',
      '.hover\\:bg-brand-700',
      '.focus-visible\\:outline-brand-700',
      '.aria-invalid\\:border-red-700',
      '.outline-hidden',
      '.forced-colors\\:bg-black',
      '.indent-2',
      '.inset-s-4',
      '.\\@container-size',
    ]
    const missing = expected.filter((selector) => !css.includes(selector))
    return missing.length > 0 ? `missing emitted selectors: ${missing.join(', ')}` : null
  } catch (error) {
    const failure = error as { stdout?: unknown; stderr?: unknown; message?: string }
    return `${String(failure.stdout ?? '')}${String(failure.stderr ?? '')}`.trim() || failure.message || 'unknown error'
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true })
  }
}

function runNextFixture(root: string): string | null {
  const nodeModules = path.join(root, 'node_modules')
  const nextBin = path.join(nodeModules, 'next', 'dist', 'bin', 'next')
  if (!fs.existsSync(nextBin)) return null
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-next-fixture-'))
  try {
    fs.symlinkSync(nodeModules, path.join(tempDir, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir')
    fs.mkdirSync(path.join(tempDir, 'app'), { recursive: true })
    fs.writeFileSync(
      path.join(tempDir, 'app', 'layout.tsx'),
      'import type { ReactNode } from \'react\'\nexport default function RootLayout({ children }: { children: ReactNode }) {\n  return (<html lang="en"><body>{children}</body></html>)\n}\n',
    )
    fs.writeFileSync(
      path.join(tempDir, 'app', 'page.tsx'),
      'export default function HomePage() {\n  return <main>Minimal fixture</main>\n}\n',
    )
    fs.writeFileSync(
      path.join(tempDir, 'next.config.ts'),
      "import type { NextConfig } from 'next'\nconst config: NextConfig = {}\nexport default config\n",
    )
    fs.writeFileSync(
      path.join(tempDir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'ES2024',
          lib: ['ES2024', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          moduleResolution: 'Bundler',
          jsx: 'preserve',
          strict: true,
          noEmit: true,
          skipLibCheck: true,
          esModuleInterop: true,
          allowSyntheticDefaultImports: true,
          resolveJsonModule: true,
          isolatedModules: true,
          incremental: true,
          plugins: [{ name: 'next' }],
        },
        include: ['next-env.d.ts', '.next/types/**/*.ts', '**/*.ts', '**/*.tsx'],
        exclude: ['node_modules'],
      }),
    )
    execFileSync(process.execPath, [nextBin, 'build', '--webpack', '.'], {
      cwd: tempDir,
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 180_000,
      maxBuffer: 10 * 1024 * 1024,
    })
    return null
  } catch (error) {
    const failure = error as { stdout?: unknown; stderr?: unknown; message?: string }
    const detail = `${String(failure.stdout ?? '')}${String(failure.stderr ?? '')}`.trim()
    return detail.slice(-1000) || failure.message || 'unknown error'
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true })
  }
}

function hasNextDependency(root: string): boolean {
  try {
    const pkg: unknown = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
    if (typeof pkg !== 'object' || pkg === null || Array.isArray(pkg)) return false
    const devDependencies = (pkg as Record<string, unknown>).devDependencies
    return (
      typeof devDependencies === 'object' &&
      devDependencies !== null &&
      !Array.isArray(devDependencies) &&
      typeof (devDependencies as Record<string, unknown>).next === 'string'
    )
  } catch {
    return false
  }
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
