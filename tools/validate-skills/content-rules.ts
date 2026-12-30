import { extractExampleSegments, sha256Short, validateExamplePath, type ExampleBaseline } from '../shared/examples.ts'
import { FENCE_RE, type CodeFence, type Heading } from '../shared/markdown.ts'
import {
  ASCII_DIAGRAM_RE,
  BOX_DRAWING_RE,
  DEPRECATED_API_PATTERNS,
  EXEMPT_FENCE_INFO_RE,
  GENERIC_HEADING_RE,
  SKIP_EXTRACTION_INFO_RE,
  type ValidationError,
} from '../shared/skill-contract.ts'

/** Per-skill baseline state used while validating content rules. */
export interface BaselineUsage {
  skillPath: string
  baseline: ExampleBaseline
  usedUnlabeled: Set<string>
  usedDeprecated: Set<string>
}

/** Safety patterns forbidden in ordinary TypeScript fences. */
const TS_SAFETY_CHECKS: ReadonlyArray<[RegExp, string]> = [
  [/:\s*any\b/, 'TypeScript fence uses ": any"'],
  [/\bas\s+any\b/, 'TypeScript fence uses "as any"'],
  [/<any>/, 'TypeScript fence uses "<any>"'],
  [/@ts-ignore\b/, 'TypeScript fence uses "@ts-ignore"'],
  [/@ts-expect-error\b/, 'TypeScript fence uses "@ts-expect-error"'],
]

/** Check that `'use server'` modules only export async functions or types. */
function validateUseServerExports(file: string, fence: CodeFence, errors: ValidationError[]): void {
  const isUseServer = fence.body.some((line) => /^\s*['"]use server['"]\s*;?\s*$/.test(line))
  if (!isUseServer) return
  for (const [index, line] of fence.body.entries()) {
    if (!/^\s*export\b/.test(line)) continue
    if (/^\s*export\s+(?:type|interface|async\s+function)\b/.test(line)) continue
    errors.push({
      file,
      rule: 'use-server-safety',
      message: `'use server' module exports a non-async value at line ${fence.startLine + index + 1}`,
    })
  }
}

/** Validate TypeScript safety rules across all non-exempt fences. */
export function validateTypeScriptFences(file: string, fences: CodeFence[]): ValidationError[] {
  const errors: ValidationError[] = []
  for (const fence of fences) {
    const tokens = fence.info.split(/\s+/)
    const language = (tokens[0] ?? '').toLowerCase()
    if (!['ts', 'tsx', 'typescript'].includes(language)) continue
    if (/anti-pattern|migration/i.test(fence.info)) continue
    const body = fence.body.join('\n')
    for (const [pattern, message] of TS_SAFETY_CHECKS) {
      if (pattern.test(body)) {
        errors.push({ file, rule: 'typescript-safety', message: `${message} at line ${fence.startLine}` })
      }
    }
    validateUseServerExports(file, fence, errors)
  }
  return errors
}

/** True when a fence mentions any deprecated API pattern. */
function fenceHasDeprecatedApi(body: string): { id: string; pattern: RegExp }[] {
  return DEPRECATED_API_PATTERNS.filter(({ pattern }) => pattern.test(body))
}

/** Require path labels or an explicit fragment marker on runnable TS/TSX fences. */
function validateExamplePaths(
  file: string,
  fences: CodeFence[],
  errors: ValidationError[],
  usage: BaselineUsage,
): void {
  const fullFile = `${usage.skillPath}/${file}`
  for (const fence of fences) {
    const language = (fence.info.split(/\s+/)[0] ?? '').toLowerCase()
    if (!['ts', 'tsx', 'typescript'].includes(language)) continue
    if (SKIP_EXTRACTION_INFO_RE.test(fence.info)) continue
    const parsed = extractExampleSegments(fence)
    if (!parsed.labeled) {
      const key = `${fullFile}|${parsed.contentHash}`
      const baselined = usage.baseline.unlabeledFences.some(
        (entry) => entry.file === fullFile && entry.hash === parsed.contentHash,
      )
      if (baselined) {
        usage.usedUnlabeled.add(key)
      } else {
        errors.push({
          file,
          rule: 'path-label',
          message: `TS/TSX fence at line ${fence.startLine} is missing a leading path comment (// path/to/File.tsx) or an explicit fragment marker`,
        })
      }
      continue
    }
    for (const segment of parsed.segments) {
      for (const message of validateExamplePath(segment)) {
        errors.push({ file, rule: 'path-label', message: `${message} (fence at line ${fence.startLine})` })
      }
    }
  }
}

/** Require anti-pattern/migration labels around deprecated API patterns. */
function validateDeprecatedApis(
  file: string,
  fences: CodeFence[],
  errors: ValidationError[],
  usage: BaselineUsage,
): void {
  const fullFile = `${usage.skillPath}/${file}`
  for (const fence of fences) {
    if (EXEMPT_FENCE_INFO_RE.test(fence.info)) continue
    const body = fence.body.join('\n')
    const contentHash = sha256Short(body)
    for (const { id } of fenceHasDeprecatedApi(body)) {
      const key = `${fullFile}|${id}|${contentHash}`
      const baselined = usage.baseline.deprecatedApiFences.some(
        (entry) => entry.file === fullFile && entry.pattern === id && entry.hash === contentHash,
      )
      if (baselined) {
        usage.usedDeprecated.add(key)
      } else {
        errors.push({
          file,
          rule: 'deprecated-api',
          message: `Deprecated or removed API pattern "${id}" appears in a code fence at line ${fence.startLine}; label the fence with anti-pattern or migration`,
        })
      }
    }
  }
}

/** Marker rules that apply outside code fences. */
const PROSE_MARKER_RULES: ReadonlyArray<[RegExp, string]> = [
  [/\bTODO:/, 'Contains forbidden marker "TODO:"'],
  [/\bTBD\b/, 'Contains forbidden marker "TBD"'],
  [/\bFIXME\b/, 'Contains forbidden marker "FIXME"'],
  [/\[PLACEHOLDER\]/, 'Contains forbidden marker "[PLACEHOLDER]"'],
  [/\{\{\s*[A-Za-z_][A-Za-z0-9_.\-\s]*\s*\}\}/, 'Contains forbidden marker "{{...}}"'],
]

/** Marker rules that remain forbidden inside code fences. */
const CODE_MARKER_RULES: ReadonlyArray<[RegExp, string]> = [
  [/\[PLACEHOLDER\]/, 'Contains forbidden marker "[PLACEHOLDER]"'],
  [/\{\{\s*[A-Za-z_][A-Za-z0-9_.\-\s]*\s*\}\}/, 'Contains forbidden marker "{{...}}"'],
]

/** Find forbidden TODO/TBD/FIXME/placeholder markers, reporting each once. */
export function validateMarkerRules(file: string, content: string): ValidationError[] {
  const errors: ValidationError[] = []
  const lines = content.split(/\r?\n/)
  let fence: { char: string; length: number } | null = null
  const reported = new Set<string>()
  for (const line of lines) {
    const fenceMatch = FENCE_RE.exec(line)
    if (fenceMatch) {
      const marker = fenceMatch[2]
      if (!fence) {
        fence = { char: marker[0], length: marker.length }
        continue
      }
      if (marker[0] === fence.char && marker.length >= fence.length && fenceMatch[3].trim() === '') {
        fence = null
        continue
      }
    }
    const rules = fence ? CODE_MARKER_RULES : PROSE_MARKER_RULES
    for (const [pattern, message] of rules) {
      if (pattern.test(line) && !reported.has(message)) {
        errors.push({ file, rule: 'forbidden-marker', message })
        reported.add(message)
      }
    }
  }
  return errors
}

/** Strip HTML comments and inline code before checking ASCII-art heuristics. */
function stripHtmlCommentsAndInlineCode(line: string): string {
  return line.replace(/<!--[\s\S]*?-->/g, '').replace(/`[^`]*`/g, '')
}

/** True when a line contains box drawing or arrow-based ASCII art. */
function isAsciiDiagramLine(line: string): boolean {
  if (BOX_DRAWING_RE.test(line)) return true
  const cleaned = stripHtmlCommentsAndInlineCode(line)
  return ASCII_DIAGRAM_RE.test(cleaned)
}

/** Check non-Mermaid fenced blocks for ASCII-art diagram content. */
function validateFencedDiagramContent(
  file: string,
  fences: CodeFence[],
  fenceLineSet: Set<number>,
  errors: ValidationError[],
): void {
  for (const fence of fences) {
    const language = (fence.info.split(/\s+/)[0] ?? '').toLowerCase()
    if (language === 'mermaid') continue
    for (let index = 0; index < fence.body.length; index += 1) {
      const lineNumber = fence.startLine + index + 1
      fenceLineSet.add(lineNumber)
      if (isAsciiDiagramLine(fence.body[index])) {
        errors.push({
          file,
          rule: 'diagram',
          message: `ASCII-art diagram content in a "${language || 'fenced'}" fence at line ${lineNumber}; use a Mermaid fence instead`,
        })
      }
    }
  }
}

/** Check prose lines outside fences for ASCII-art diagram content. */
function validateProseDiagramContent(
  file: string,
  content: string,
  fenceLineSet: Set<number>,
  errors: ValidationError[],
): void {
  const lines = content.split(/\r?\n/)
  let inFence = false
  let fenceChar = ''
  let fenceLength = 0
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    const fenceMatch = FENCE_RE.exec(line)
    if (fenceMatch) {
      const marker = fenceMatch[2]
      if (!inFence) {
        inFence = true
        fenceChar = marker[0]
        fenceLength = marker.length
        continue
      }
      if (marker[0] === fenceChar && marker.length >= fenceLength && fenceMatch[3].trim() === '') {
        inFence = false
        continue
      }
    }
    if (inFence || fenceLineSet.has(index + 1)) continue
    if (isAsciiDiagramLine(line)) {
      errors.push({
        file,
        rule: 'diagram',
        message: `ASCII-art diagram content at line ${index + 1}; use a Mermaid fence instead`,
      })
    }
  }
}

/** Reject ASCII-art diagrams; Mermaid fences are the supported format. */
export function validateDiagramRules(
  file: string,
  content: string,
  fences: CodeFence[],
  errors: ValidationError[],
): void {
  const fenceLineSet = new Set<number>()
  validateFencedDiagramContent(file, fences, fenceLineSet, errors)
  validateProseDiagramContent(file, content, fenceLineSet, errors)
}

/** Reject vague headings such as "Notes" or "Misc". */
export function validateGenericHeadings(file: string, headings: Heading[]): ValidationError[] {
  const errors: ValidationError[] = []
  for (const heading of headings) {
    if (heading.level < 2 || heading.level > 4) continue
    const normalized = heading.text.replace(/[:\d.]+$/g, '').trim()
    if (GENERIC_HEADING_RE.test(normalized)) {
      errors.push({
        file,
        rule: 'heading',
        message: `Generic heading "## ${heading.text}" must describe a user task or concept`,
      })
    }
  }
  return errors
}

/** Run all content-level checks shared by SKILL.md and reference files. */
export function validateCommonContent(
  file: string,
  content: string,
  errors: ValidationError[],
  usage: BaselineUsage,
  fences: CodeFence[],
  headings: Heading[],
): void {
  errors.push(...validateTypeScriptFences(file, fences))
  validateExamplePaths(file, fences, errors, usage)
  validateDeprecatedApis(file, fences, errors, usage)
  errors.push(...validateMarkerRules(file, content))
  validateDiagramRules(file, content, fences, errors)
  errors.push(...validateGenericHeadings(file, headings))
}

/** Report baseline entries that no longer match any current fence. */
export function validateStaleBaseline(usage: BaselineUsage, errors: ValidationError[]): void {
  const prefix = `${usage.skillPath}/`
  // Baseline entries use skill-relative file paths; strip the skill prefix for display.
  const displayFile = (fullFile: string): string =>
    fullFile.startsWith(prefix) ? fullFile.slice(prefix.length) : fullFile
  for (const entry of usage.baseline.unlabeledFences) {
    if (!entry.file.startsWith(prefix)) continue
    const key = `${entry.file}|${entry.hash}`
    // Any unused baseline entry means the fence changed or was fixed; stale entries must fail.
    if (!usage.usedUnlabeled.has(key)) {
      errors.push({
        file: displayFile(entry.file),
        rule: 'baseline',
        message: `Stale baseline entry for fence at line ${entry.line} (${entry.hash}); the fence changed or was fixed — remove or update tools/verify-examples/verify-examples-baseline.json`,
      })
    }
  }
  for (const entry of usage.baseline.deprecatedApiFences) {
    if (!entry.file.startsWith(prefix)) continue
    const key = `${entry.file}|${entry.pattern}|${entry.hash}`
    if (!usage.usedDeprecated.has(key)) {
      errors.push({
        file: displayFile(entry.file),
        rule: 'baseline',
        message: `Stale deprecated-API baseline entry "${entry.pattern}" for fence at line ${entry.line} (${entry.hash}); remove or update tools/verify-examples/verify-examples-baseline.json`,
      })
    }
  }
}
