import fs from 'node:fs'
import path from 'node:path'
import {
  extractExampleSegments,
  isRunnableExampleFence,
  type BaselineFailureEntry,
  type ExampleSegment,
} from '../shared/examples.ts'
import { extractCodeFences } from '../shared/markdown.ts'

/** A labeled example segment together with the Markdown location it came from. */
export interface ExampleRecord {
  mdFile: string
  fenceLine: number
  info: string
  segment: ExampleSegment
}

/** An example compilation failure attributed to a source segment. */
export interface WorkspaceFailure {
  file: string
  line: number
  path: string
  hash: string
  errors: string[]
}

/** A failure not attributable to a single example segment. */
export interface WorkspaceIssue {
  label: string
  detail: string
}

/** Recursively list Markdown files under a directory in sorted order. */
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

/** Collect runnable labeled segments grouped by `skill:markdown-file`. */
export function collectRecords(root: string): Map<string, ExampleRecord[]> {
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

/** Build the strict tsconfig used for temporary example workspaces. */
export function buildTsconfig(files: string[]): string {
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

/** Ambient module declarations for CSS imports in example workspaces. */
export const GLOBALS_DTS = `declare module '*.module.css' {
  const classes: Record<string, string>
  export default classes
}
declare module '*.css';
`

/** Next.js ambient references needed by generated route types. */
export const NEXT_ENV_DTS = `/// <reference types="next" />
/// <reference types="next/image-types/global" />
`

/** Stable identity for an attributed example failure. */
export function failureKey(entry: { file: string; path: string; hash: string }): string {
  return `${entry.file}|${entry.path}|${entry.hash}`
}

/** Stable identity for an unlabeled fence baseline entry. */
export function unlabeledKey(entry: { file: string; hash: string }): string {
  return `${entry.file}|${entry.hash}`
}

/** Stable identity for a deprecated-API fence baseline entry. */
export function deprecatedKey(entry: { file: string; pattern: string; hash: string }): string {
  return `${entry.file}|${entry.pattern}|${entry.hash}`
}

/** Convert observed failures to sorted, compact baseline entries. */
export function sortFailures(entries: WorkspaceFailure[]): BaselineFailureEntry[] {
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
