import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { extractCodeFences, type CodeFence } from './markdown.ts'
import {
  CAMEL_RE,
  CONFIG_MODULE_RE,
  DEPRECATED_API_PATTERNS,
  DYNAMIC_SEGMENT_RE,
  EXEMPT_FENCE_INFO_RE,
  HOOK_RE,
  KEBAB_RE,
  KEBAB_TSX_RE,
  NEXT_FRAMEWORK_STEMS,
  PARALLEL_SLOT_RE,
  PATH_LABEL_RE,
  PASCAL_RE,
  PRIVATE_SEGMENT_RE,
  ROUTE_GROUP_RE,
  SKIP_EXTRACTION_INFO_RE,
} from './skill-contract.ts'

/** Baseline entry for a TS/TSX fence that still lacks a path label. */
export interface BaselineUnlabeledEntry {
  file: string
  line: number
  info?: string
  hash: string
}

/** Baseline entry for a fence that still contains a deprecated API. */
export interface BaselineDeprecatedEntry {
  file: string
  line: number
  pattern: string
  hash: string
}

/** Baseline entry for a runnable example that still fails compilation. */
export interface BaselineFailureEntry {
  file: string
  line: number
  path: string
  hash: string
  reason?: string
}

/** Known-failure baseline persisted at `tools/verify-examples/verify-examples-baseline.json`. */
export interface ExampleBaseline {
  version: number
  generated?: string
  unlabeledFences: BaselineUnlabeledEntry[]
  deprecatedApiFences: BaselineDeprecatedEntry[]
  exampleFailures: BaselineFailureEntry[]
}

/** One path-labeled example segment inside a code fence. */
export interface ExampleSegment {
  path: string
  body: string
  hash: string
  pathLine: number
}

/** Parsed result for a TS/TSX fence and its labeled segments. */
export interface ParsedExampleFence {
  labeled: boolean
  segments: ExampleSegment[]
  contentHash: string
}

/** Current convention debt found across all skill Markdown files. */
export interface ConventionDebt {
  unlabeledFences: BaselineUnlabeledEntry[]
  deprecatedApiFences: BaselineDeprecatedEntry[]
}

/** Stable short content hash used by baselines and duplicate detection. */
export function sha256Short(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, 12)
}

/** True for TS/TSX fences that should be extracted as runnable examples. */
export function isRunnableExampleFence(info: string): boolean {
  const language = (info.split(/\s+/)[0] ?? '').toLowerCase()
  if (!['ts', 'tsx', 'typescript'].includes(language)) return false
  return !SKIP_EXTRACTION_INFO_RE.test(info)
}

/** Create an empty baseline in the format `loadBaseline` expects. */
export function createEmptyBaseline(): ExampleBaseline {
  return {
    version: 1,
    unlabeledFences: [],
    deprecatedApiFences: [],
    exampleFailures: [],
  }
}

/** Validate that a baseline field is an array, defaulting missing fields to []. */
function parseBaselineEntries(raw: unknown, field: string, file: string): unknown[] {
  if (raw === undefined) return []
  if (!Array.isArray(raw)) throw new Error(`Invalid baseline: "${field}" in ${file} must be an array`)
  return raw
}

/** Load the checked-in example baseline, or return an empty baseline if absent. */
export function loadBaseline(root: string): ExampleBaseline {
  const file = path.join(root, 'tools', 'verify-examples', 'verify-examples-baseline.json')
  if (!fs.existsSync(file)) return createEmptyBaseline()
  let parsed: unknown
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    throw new Error(`Invalid baseline ${file}: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`Invalid baseline ${file}: expected a JSON object`)
  }
  const record = parsed as Record<string, unknown>
  const version = typeof record.version === 'number' ? record.version : 1
  return {
    version,
    generated: typeof record.generated === 'string' ? record.generated : undefined,
    unlabeledFences: parseBaselineEntries(record.unlabeledFences, 'unlabeledFences', file) as BaselineUnlabeledEntry[],
    deprecatedApiFences: parseBaselineEntries(
      record.deprecatedApiFences,
      'deprecatedApiFences',
      file,
    ) as BaselineDeprecatedEntry[],
    exampleFailures: parseBaselineEntries(record.exampleFailures, 'exampleFailures', file) as BaselineFailureEntry[],
  }
}

/** Normalize leading/trailing blank lines out of a segment body. */
function normalizeSegmentBody(lines: string[]): string {
  return lines.join('\n').replace(/^\n+|\n+$/g, '')
}

/**
 * Split a fence into path-labeled segments. The first non-empty line must be a
 * `// path/to/File.tsx` comment; further labels start new segments.
 */
export function extractExampleSegments(fence: CodeFence): ParsedExampleFence {
  const contentHash = sha256Short(fence.body.join('\n'))
  const firstContentIndex = fence.body.findIndex((line) => line.trim().length > 0)
  if (firstContentIndex === -1 || !PATH_LABEL_RE.test(fence.body[firstContentIndex].trim())) {
    return { labeled: false, segments: [], contentHash }
  }
  const segments: ExampleSegment[] = []
  let current: { path: string; lines: string[]; pathLine: number } | null = null
  for (let index = 0; index < fence.body.length; index += 1) {
    const line = fence.body[index]
    const match = PATH_LABEL_RE.exec(line.trim())
    if (match) {
      if (current) {
        const body = normalizeSegmentBody(current.lines)
        segments.push({ path: current.path, body, hash: sha256Short(body), pathLine: current.pathLine })
      }
      current = { path: match[1], lines: [], pathLine: fence.startLine + index + 1 }
      continue
    }
    if (current) current.lines.push(line)
  }
  if (current) {
    const body = normalizeSegmentBody(current.lines)
    segments.push({ path: current.path, body, hash: sha256Short(body), pathLine: current.pathLine })
  }
  return { labeled: true, segments, contentHash }
}

/** True when a TS/TSX body exports a declaration with the expected component name. */
function hasMatchingExport(body: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`export\\s+(?:default\\s+)?(?:async\\s+)?(?:function|const|class)\\s+${escaped}\\b`).test(body)
}

/** Check the relative POSIX path and .ts/.tsx extension of an example path. */
function validateExamplePathShape(target: string): string[] {
  if (
    target.includes('\\') ||
    target.startsWith('/') ||
    target.split('/').some((part) => part === '' || part === '.' || part === '..')
  ) {
    return [`Example path "${target}" must be a relative POSIX path without "." or ".." segments`]
  }
  if (!/\.(?:ts|tsx)$/.test(target)) {
    return [`Example path "${target}" must end in .ts or .tsx`]
  }
  return []
}

/** Check directory naming rules, including Next.js route syntax. */
function validateExampleDirectories(dirs: string[], target: string, errors: string[]): void {
  for (const dir of dirs) {
    if (dir === '_components' || dir === '_lib') continue
    if (
      KEBAB_RE.test(dir) ||
      ROUTE_GROUP_RE.test(dir) ||
      PARALLEL_SLOT_RE.test(dir) ||
      DYNAMIC_SEGMENT_RE.test(dir) ||
      PRIVATE_SEGMENT_RE.test(dir)
    ) {
      continue
    }
    errors.push(
      `Directory "${dir}" in "${target}" must use lowercase kebab-case, a route group, a parallel slot, or a dynamic segment`,
    )
  }
}

/** Inputs needed to check one example segment's file and folder naming. */
interface ExampleFileNameContext {
  target: string
  dirs: string[]
  file: string
  stem: string
  extension: string
  isTest: boolean
  body: string
}

/** Check file and folder naming rules for hooks, components, pages, and modules. */
function validateExampleFileName(context: ExampleFileNameContext, errors: string[]): void {
  const { target, dirs, file, stem, extension, isTest, body } = context
  const isNextAppPath = target.startsWith('app/')
  const isNextFrameworkFile = isNextAppPath && NEXT_FRAMEWORK_STEMS.has(stem)
  const inComponents = dirs.includes('components') || dirs.includes('_components')
  const inPages = dirs[0] === 'pages'

  if (dirs.includes('hooks')) {
    if (!HOOK_RE.test(stem)) {
      errors.push(`Hook file "${target}" must be named use<Name>.ts or use<Name>.tsx`)
    }
  } else if (!isNextFrameworkFile && (inComponents || inPages)) {
    // Component folders require PascalCase .tsx files exporting the same name.
    if (extension === '.tsx') {
      if (!PASCAL_RE.test(stem)) {
        errors.push(`Component file "${target}" must be PascalCase`)
      } else if (!isTest && !hasMatchingExport(body, stem)) {
        errors.push(`Component file "${target}" must export "${stem}"`)
      }
    } else if (!CAMEL_RE.test(stem)) {
      errors.push(`Component helper module "${target}" must be camelCase`)
    }
    if (inPages) {
      if (dirs[dirs.length - 1] === 'pages') {
        errors.push(`Page file "${target}" must live under a pages/<route>/ folder`)
      }
    } else if (!dirs.includes('_components') && dirs[dirs.length - 1] === 'components') {
      errors.push(
        `Component file "${target}" must live in a kebab-case component folder (components/<name>/<Component>.tsx)`,
      )
    }
  } else if (!isNextFrameworkFile) {
    // Framework files (page.tsx, route.ts, ...) are exempt from generic module naming.
    if (extension === '.ts') {
      if (!CAMEL_RE.test(stem) && !CONFIG_MODULE_RE.test(file)) {
        errors.push(`TypeScript module "${target}" must be camelCase (or a *.config.ts file)`)
      }
    } else if (!PASCAL_RE.test(stem) && !KEBAB_TSX_RE.test(file)) {
      errors.push(`TSX module "${target}" must be PascalCase or a lowercase kebab-case entry file`)
    }
  }
}

/** Validate an example segment path against repository naming conventions. */
export function validateExamplePath(segment: { path: string; body: string }): string[] {
  const errors: string[] = []
  const target = segment.path
  const shapeErrors = validateExamplePathShape(target)
  if (shapeErrors.length > 0) return shapeErrors

  const parts = target.split('/')
  const file = parts[parts.length - 1]
  const dirs = parts.slice(0, -1)
  const extension = file.endsWith('.tsx') ? '.tsx' : '.ts'
  const base = file.slice(0, -extension.length)
  const isTest = base.endsWith('.test')
  const stem = isTest ? base.slice(0, -'.test'.length) : base

  validateExampleDirectories(dirs, target, errors)
  validateExampleFileName({ target, dirs, file, stem, extension, isTest, body: segment.body }, errors)
  return errors
}

/** Record a single Markdown file's unlabeled and deprecated-API fences. */
function collectFileConventionDebt(
  fullPath: string,
  root: string,
  unlabeled: Map<string, BaselineUnlabeledEntry>,
  deprecated: Map<string, BaselineDeprecatedEntry>,
): void {
  const relFile = path.relative(root, fullPath).split(path.sep).join('/')
  const content = fs.readFileSync(fullPath, 'utf8')
  const { fences } = extractCodeFences(content)
  for (const fence of fences) {
    const contentHash = sha256Short(fence.body.join('\n'))
    const language = (fence.info.split(/\s+/)[0] ?? '').toLowerCase()
    if (
      ['ts', 'tsx', 'typescript'].includes(language) &&
      !SKIP_EXTRACTION_INFO_RE.test(fence.info) &&
      !extractExampleSegments(fence).labeled
    ) {
      unlabeled.set(`${relFile}|${contentHash}`, {
        file: relFile,
        line: fence.startLine,
        info: fence.info,
        hash: contentHash,
      })
    }
    if (!EXEMPT_FENCE_INFO_RE.test(fence.info)) {
      const body = fence.body.join('\n')
      for (const { id, pattern } of DEPRECATED_API_PATTERNS) {
        if (pattern.test(body)) {
          deprecated.set(`${relFile}|${id}|${contentHash}`, {
            file: relFile,
            line: fence.startLine,
            pattern: id,
            hash: contentHash,
          })
        }
      }
    }
  }
}

/** Walk every Markdown file under `skills/` and collect current convention debt. */
export function collectConventionDebt(root: string): ConventionDebt {
  const skillsRoot = path.join(root, 'skills')
  const unlabeled = new Map<string, BaselineUnlabeledEntry>()
  const deprecated = new Map<string, BaselineDeprecatedEntry>()
  const walk = (dir: string): string[] => {
    if (!fs.existsSync(dir)) return []
    const files: string[] = []
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) files.push(...walk(full))
      else if (entry.isFile() && entry.name.endsWith('.md')) files.push(full)
    }
    return files
  }
  for (const fullPath of walk(skillsRoot).sort()) {
    collectFileConventionDebt(fullPath, root, unlabeled, deprecated)
  }
  return {
    unlabeledFences: [...unlabeled.values()].sort(
      (a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.hash.localeCompare(b.hash),
    ),
    deprecatedApiFences: [...deprecated.values()].sort(
      (a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.pattern.localeCompare(b.pattern),
    ),
  }
}
