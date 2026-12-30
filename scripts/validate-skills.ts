#!/usr/bin/env node
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseDocument } from 'yaml'

export interface ValidationError {
  file: string
  rule: string
  message: string
}

export interface SkillValidationResult {
  dir: string
  errors: ValidationError[]
}

export interface CodeFence {
  char: string
  length: number
  info: string
  startLine: number
  body: string[]
}

export interface ParsedFrontmatter {
  data: Record<string, unknown>
  errors: string[]
}

export interface FenceError {
  rule: string
  message: string
}

export interface CliStream {
  write(chunk: string): unknown
}

export interface CliOptions {
  cwd?: string
  stdout?: CliStream
  stderr?: CliStream
}

export interface BaselineUnlabeledEntry {
  file: string
  line: number
  info?: string
  hash: string
}

export interface BaselineDeprecatedEntry {
  file: string
  line: number
  pattern: string
  hash: string
}

export interface BaselineFailureEntry {
  file: string
  line: number
  path: string
  hash: string
  reason?: string
}

export interface ExampleBaseline {
  version: number
  generated?: string
  unlabeledFences: BaselineUnlabeledEntry[]
  deprecatedApiFences: BaselineDeprecatedEntry[]
  exampleFailures: BaselineFailureEntry[]
}

export interface ExampleSegment {
  path: string
  body: string
  hash: string
  pathLine: number
}

export interface ParsedExampleFence {
  labeled: boolean
  segments: ExampleSegment[]
  contentHash: string
}

export interface ConventionDebt {
  unlabeledFences: BaselineUnlabeledEntry[]
  deprecatedApiFences: BaselineDeprecatedEntry[]
}

export interface ValidateSkillOptions {
  baseline?: ExampleBaseline
  skillPath?: string
  now?: Date
}

export const SKILL_MANIFEST: readonly string[] = Object.freeze([
  'react',
  'nextjs',
  'accessibility',
  'web-performance',
  'redux-toolkit',
  'rtk-query',
  'tailwind-css',
  'debugging',
])

export const PRIMARY_SOURCE_HOSTS: readonly string[] = Object.freeze([
  'react.dev',
  'nextjs.org',
  'redux.js.org',
  'tailwindcss.com',
  'w3.org',
  'whatwg.org',
  'html.spec.whatwg.org',
  'web.dev',
  'testing-library.com',
  'vitest.dev',
  'playwright.dev',
  'eslint.org',
  'developer.mozilla.org',
  'developer.chrome.com',
  'react-redux.js.org',
  'firefox-source-docs.mozilla.org',
  'source.firefox.dev',
  'typescriptlang.org',
  'npmjs.com',
  'agentskills.io',
])

export const OFFICIAL_GITHUB_REPOS: readonly string[] = Object.freeze([
  'react/react',
  'vercel/next.js',
  'reduxjs/redux-toolkit',
  'reduxjs/redux-devtools',
  'dequelabs/axe-core',
  'tailwindlabs/tailwindcss',
])

const ALLOWED_FRONTMATTER_KEYS = new Set([
  'name',
  'description',
  'license',
  'compatibility',
  'metadata',
  'allowed-tools',
])

const REQUIRED_SECTIONS = ['Project check', 'Route the task', 'Scope and fallback', 'Validation']

const MAX_CHARS = 9500
const MAX_LINES = 500
export const TARGET_CHARS = 8800
const MAX_DESCRIPTION = 1024
const MAX_COMPATIBILITY = 500

const LINK_RE = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g
const FENCE_RE = /^(\s*)(`{3,}|~{3,})(.*)$/
const PATH_LABEL_RE = /^\/\/\s+([A-Za-z0-9_@()[\]\-./]+\.(?:tsx?))(?:\s+.*)?$/

const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const PASCAL_RE = /^[A-Z][A-Za-z0-9]*$/
const CAMEL_RE = /^[a-z][A-Za-z0-9]*$/
const HOOK_RE = /^use[A-Z][A-Za-z0-9]*$/
const CONFIG_MODULE_RE = /^[a-z][a-z0-9-]*\.config\.ts$/
const KEBAB_TSX_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.tsx$/
const ROUTE_GROUP_RE = /^\([a-z0-9]+(?:-[a-z0-9]+)*\)$/
const PARALLEL_SLOT_RE = /^@[a-z0-9]+(?:-[a-z0-9]+)*$/
const DYNAMIC_SEGMENT_RE = /^\[{1,2}(?:\.\.\.)?[A-Za-z0-9_-]+\]{1,2}$/
const PRIVATE_SEGMENT_RE = /^_[a-z0-9]+(?:-[a-z0-9]+)*$/
const NEXT_FRAMEWORK_STEMS = new Set([
  'page',
  'layout',
  'route',
  'error',
  'global-error',
  'loading',
  'not-found',
  'global-not-found',
  'template',
  'default',
  'opengraph-image',
  'twitter-image',
  'icon',
  'apple-icon',
  'sitemap',
  'robots',
  'manifest',
])
const EXEMPT_FENCE_INFO_RE = /anti-pattern|migration/i
const SKIP_EXTRACTION_INFO_RE = /anti-pattern|migration|fragment|text/i
const GENERIC_HEADING_RE = /^(?:notes?|misc(?:ellaneous)?|other|additional notes?|todo|tbd)$/i
const BOX_DRAWING_RE = /[\u2500-\u257F]/
const ASCII_DIAGRAM_RE = /(?:^|\s)(?:-->|<--|==>)(?:\s|$)|^\s*\+[-+]{3,}\+/

export const DEPRECATED_API_PATTERNS: readonly { id: string; pattern: RegExp }[] = Object.freeze([
  { id: 'next-lint', pattern: /\bnext lint\b/ },
  {
    id: 'next-middleware',
    pattern: /\bmiddleware\.ts\b|export\s+(?:default\s+)?(?:async\s+)?function\s+middleware\b/,
  },
  { id: 'force-revalidate', pattern: /['"]force-revalidate['"]/ },
  { id: 'next-redux-wrapper', pattern: /\bnext-redux-wrapper\b/ },
  { id: 'tseslint-config-helper', pattern: /\btseslint\.config\s*\(/ },
  {
    id: 'react-legacy-dom',
    pattern: /\bReactDOM\.render\s*\(|\bunmountComponentAtNode\s*\(|\bfindDOMNode\s*\(/,
  },
  { id: 'react-legacy-lifecycle', pattern: /\bcomponentWill(?:Mount|ReceiveProps|Update)\b/ },
  { id: 'react-default-props', pattern: /\.defaultProps\s*=/ },
  { id: 'tailwind-v3-directives', pattern: /@tailwind\s+(?:base|components|utilities)\b/ },
  { id: 'get-initial-props', pattern: /\bgetInitialProps\b/ },
])

export function sha256Short(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, 12)
}

export function isRunnableExampleFence(info: string): boolean {
  const language = (info.split(/\s+/)[0] ?? '').toLowerCase()
  if (!['ts', 'tsx', 'typescript'].includes(language)) return false
  return !SKIP_EXTRACTION_INFO_RE.test(info)
}

export function createEmptyBaseline(): ExampleBaseline {
  return {
    version: 1,
    unlabeledFences: [],
    deprecatedApiFences: [],
    exampleFailures: [],
  }
}

function parseBaselineEntries(raw: unknown, field: string, file: string): unknown[] {
  if (raw === undefined) return []
  if (!Array.isArray(raw)) throw new Error(`Invalid baseline: "${field}" in ${file} must be an array`)
  return raw
}

export function loadBaseline(root: string): ExampleBaseline {
  const file = path.join(root, 'scripts', 'verify-examples-baseline.json')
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

export function isPrimarySourceUrl(rawUrl: string): boolean {
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    return false
  }
  if (url.protocol !== 'https:') return false
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  if (host === 'github.com') {
    const match = /^\/([^/]+)\/([^/]+)\/(releases|tags|blob|tree)(\/.*)?$/.exec(url.pathname)
    if (!match) return false
    const repo = `${match[1]}/${match[2]}`.toLowerCase()
    if (!OFFICIAL_GITHUB_REPOS.includes(repo)) return false
    if (match[3] === 'blob' || match[3] === 'tree') {
      return /^\/[^/]+\/[^/]+\/(?:blob|tree)\/[^/]+\/.+/.test(url.pathname)
    }
    return true
  }
  return PRIMARY_SOURCE_HOSTS.includes(host)
}

export const SUPPLEMENTAL_SOURCE_RE = /^Supplemental:/i

export interface MarkdownLink {
  text: string
  target: string
}

const LINK_WITH_TEXT_RE = /\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g

export function extractMarkdownLinksWithText(content: string): MarkdownLink[] {
  const links: MarkdownLink[] = []
  LINK_WITH_TEXT_RE.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = LINK_WITH_TEXT_RE.exec(content)) !== null) {
    links.push({ text: match[1], target: match[2] })
  }
  return links
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export function isAllowedSourceLink(link: MarkdownLink): boolean {
  return isPrimarySourceUrl(link.target) || SUPPLEMENTAL_SOURCE_RE.test(link.text.trim())
}

export function collectSourceUrls(content: string): string[] {
  const index = content.lastIndexOf('\n## Sources')
  if (index === -1) return []
  const sources = content.slice(index)
  return extractMarkdownLinksWithText(sources)
    .map((link) => link.target)
    .filter((target) => /^https?:\/\//i.test(target))
}

export function parseFrontmatter(raw: string): ParsedFrontmatter {
  const errors: string[] = []
  const doc = parseDocument(raw, { uniqueKeys: true })
  if (doc.errors.length > 0) {
    for (const error of doc.errors) {
      errors.push(error.message.split('\n')[0] ?? error.message)
    }
    return { data: {}, errors }
  }
  let value: unknown
  try {
    value = doc.toJS()
  } catch (error) {
    errors.push(`Invalid YAML frontmatter: ${error instanceof Error ? error.message : String(error)}`)
    return { data: {}, errors }
  }
  if (value === null || value === undefined) {
    return { data: {}, errors }
  }
  if (typeof value !== 'object' || Array.isArray(value)) {
    errors.push('Frontmatter must be a YAML mapping')
    return { data: {}, errors }
  }
  return { data: value as Record<string, unknown>, errors }
}

function extractMarkdownLinks(content: string): string[] {
  const links: string[] = []
  const lines = content.split(/\r?\n/)
  let fence: { char: string; length: number } | null = null
  for (const line of lines) {
    const fenceMatch = FENCE_RE.exec(line)
    if (fenceMatch) {
      const marker = fenceMatch[2]
      if (!fence) {
        fence = { char: marker[0], length: marker.length }
        continue
      }
      if (marker[0] === fence.char && marker.length >= fence.length) {
        fence = null
        continue
      }
    }
    if (fence) continue
    LINK_RE.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = LINK_RE.exec(line)) !== null) {
      links.push(match[1])
    }
  }
  return links
}

export function extractCodeFences(content: string): { fences: CodeFence[]; errors: FenceError[] } {
  const fences: CodeFence[] = []
  const errors: FenceError[] = []
  const lines = content.split(/\r?\n/)
  let open: CodeFence | null = null
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    const match = FENCE_RE.exec(line)
    if (match) {
      const marker = match[2]
      if (!open) {
        const info = match[3].trim()
        open = { char: marker[0], length: marker.length, info, startLine: index + 1, body: [] }
        if (info === '') {
          errors.push({
            rule: 'code-fence',
            message: `Code fence at line ${index + 1} is missing a language identifier`,
          })
        }
        continue
      }
      if (marker[0] === open.char && marker.length >= open.length && match[3].trim() === '') {
        fences.push(open)
        open = null
        continue
      }
    }
    if (open) open.body.push(line)
  }
  if (open) {
    errors.push({
      rule: 'code-fence',
      message: `Unclosed code fence opened at line ${open.startLine}`,
    })
  }
  return { fences, errors }
}

function normalizeSegmentBody(lines: string[]): string {
  return lines.join('\n').replace(/^\n+|\n+$/g, '')
}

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

function hasMatchingExport(body: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`export\\s+(?:default\\s+)?(?:async\\s+)?(?:function|const|class)\\s+${escaped}\\b`).test(body)
}

export function validateExamplePath(segment: { path: string; body: string }): string[] {
  const errors: string[] = []
  const target = segment.path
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
  const parts = target.split('/')
  const file = parts[parts.length - 1]
  const dirs = parts.slice(0, -1)
  const extension = file.endsWith('.tsx') ? '.tsx' : '.ts'
  const base = file.slice(0, -extension.length)
  const isTest = base.endsWith('.test')
  const stem = isTest ? base.slice(0, -'.test'.length) : base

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

  const isNextAppPath = target.startsWith('app/')
  const isNextFrameworkFile = isNextAppPath && NEXT_FRAMEWORK_STEMS.has(stem)
  const inComponents = dirs.includes('components') || dirs.includes('_components')
  const inPages = dirs[0] === 'pages'

  if (dirs.includes('hooks')) {
    if (!HOOK_RE.test(stem)) {
      errors.push(`Hook file "${target}" must be named use<Name>.ts or use<Name>.tsx`)
    }
  } else if (!isNextFrameworkFile && (inComponents || inPages)) {
    if (extension === '.tsx') {
      if (!PASCAL_RE.test(stem)) {
        errors.push(`Component file "${target}" must be PascalCase`)
      } else if (!isTest && !hasMatchingExport(segment.body, stem)) {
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
    if (extension === '.ts') {
      if (!CAMEL_RE.test(stem) && !CONFIG_MODULE_RE.test(file)) {
        errors.push(`TypeScript module "${target}" must be camelCase (or a *.config.ts file)`)
      }
    } else if (!PASCAL_RE.test(stem) && !KEBAB_TSX_RE.test(file)) {
      errors.push(`TSX module "${target}" must be PascalCase or a lowercase kebab-case entry file`)
    }
  }
  return errors
}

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
  return {
    unlabeledFences: [...unlabeled.values()].sort(
      (a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.hash.localeCompare(b.hash),
    ),
    deprecatedApiFences: [...deprecated.values()].sort(
      (a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.pattern.localeCompare(b.pattern),
    ),
  }
}

function countLines(content: string): number {
  if (content.length === 0) return 0
  const lines = content.split(/\r?\n/)
  return content.endsWith('\n') ? lines.length - 1 : lines.length
}

function extractHeadings(content: string): Array<{ level: number; text: string; lineIndex: number }> {
  const headings: Array<{ level: number; text: string; lineIndex: number }> = []
  const lines = content.split(/\r?\n/)
  let fence: { char: string; length: number } | null = null
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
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
    if (fence) continue
    const headingMatch = /^(#{1,6})\s+(.*)$/.exec(line)
    if (headingMatch) {
      headings.push({ level: headingMatch[1].length, text: headingMatch[2].trim(), lineIndex: index })
    }
  }
  return headings
}

function validateTypeScriptFences(file: string, fences: CodeFence[]): ValidationError[] {
  const errors: ValidationError[] = []
  for (const fence of fences) {
    const tokens = fence.info.split(/\s+/)
    const language = (tokens[0] ?? '').toLowerCase()
    if (!['ts', 'tsx', 'typescript'].includes(language)) continue
    if (/anti-pattern|migration/i.test(fence.info)) continue
    const body = fence.body.join('\n')
    const checks: Array<[RegExp, string]> = [
      [/:\s*any\b/, 'TypeScript fence uses ": any"'],
      [/\bas\s+any\b/, 'TypeScript fence uses "as any"'],
      [/<any>/, 'TypeScript fence uses "<any>"'],
      [/@ts-ignore\b/, 'TypeScript fence uses "@ts-ignore"'],
      [/@ts-expect-error\b/, 'TypeScript fence uses "@ts-expect-error"'],
    ]
    for (const [pattern, message] of checks) {
      if (pattern.test(body)) {
        errors.push({ file, rule: 'typescript-safety', message: `${message} at line ${fence.startLine}` })
      }
    }

    const isUseServer = fence.body.some((line) => /^\s*['"]use server['"]\s*;?\s*$/.test(line))
    if (isUseServer) {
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
  }
  return errors
}

interface BaselineUsage {
  skillPath: string
  baseline: ExampleBaseline
  usedUnlabeled: Set<string>
  usedDeprecated: Set<string>
}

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
    for (const { id, pattern } of DEPRECATED_API_PATTERNS) {
      if (!pattern.test(body)) continue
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

function validateMarkerRules(file: string, content: string): ValidationError[] {
  const errors: ValidationError[] = []
  const proseRules: Array<[RegExp, string]> = [
    [/\bTODO:/, 'Contains forbidden marker "TODO:"'],
    [/\bTBD\b/, 'Contains forbidden marker "TBD"'],
    [/\bFIXME\b/, 'Contains forbidden marker "FIXME"'],
    [/\[PLACEHOLDER\]/, 'Contains forbidden marker "[PLACEHOLDER]"'],
    [/\{\{\s*[A-Za-z_][A-Za-z0-9_.\-\s]*\s*\}\}/, 'Contains forbidden marker "{{...}}"'],
  ]
  const codeRules: Array<[RegExp, string]> = [
    [/\[PLACEHOLDER\]/, 'Contains forbidden marker "[PLACEHOLDER]"'],
    [/\{\{\s*[A-Za-z_][A-Za-z0-9_.\-\s]*\s*\}\}/, 'Contains forbidden marker "{{...}}"'],
  ]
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
    const rules = fence ? codeRules : proseRules
    for (const [pattern, message] of rules) {
      if (pattern.test(line) && !reported.has(message)) {
        errors.push({ file, rule: 'forbidden-marker', message })
        reported.add(message)
      }
    }
  }
  return errors
}

function stripHtmlCommentsAndInlineCode(line: string): string {
  return line.replace(/<!--[\s\S]*?-->/g, '').replace(/`[^`]*`/g, '')
}

function isAsciiDiagramLine(line: string): boolean {
  if (BOX_DRAWING_RE.test(line)) return true
  const cleaned = stripHtmlCommentsAndInlineCode(line)
  return ASCII_DIAGRAM_RE.test(cleaned)
}

function validateDiagramRules(file: string, content: string, fences: CodeFence[], errors: ValidationError[]): void {
  const lines = content.split(/\r?\n/)
  const fenceLineSet = new Set<number>()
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

function validateGenericHeadings(file: string, headings: Array<{ level: number; text: string }>): ValidationError[] {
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

function validateCommonContent(
  file: string,
  content: string,
  errors: ValidationError[],
  usage: BaselineUsage,
  fences: CodeFence[],
  headings: Array<{ level: number; text: string }>,
): void {
  errors.push(...validateTypeScriptFences(file, fences))
  validateExamplePaths(file, fences, errors, usage)
  validateDeprecatedApis(file, fences, errors, usage)
  errors.push(...validateMarkerRules(file, content))
  validateDiagramRules(file, content, fences, errors)
  errors.push(...validateGenericHeadings(file, headings))
}

function isExternalOrAnchor(target: string): boolean {
  return /^(?:https?:\/\/|mailto:|#)/i.test(target)
}

function validateFrontmatter(skillDir: string, data: Record<string, unknown>, errors: ValidationError[]): void {
  const expectedName = path.basename(skillDir)
  for (const key of Object.keys(data)) {
    if (!ALLOWED_FRONTMATTER_KEYS.has(key)) {
      errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: `Unknown frontmatter key "${key}"` })
    }
  }
  if (typeof data.name !== 'string' || data.name.length === 0) {
    errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: 'Missing required "name"' })
  } else {
    if (data.name.length > 64) {
      errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: '"name" must be at most 64 characters' })
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.name)) {
      errors.push({
        file: 'SKILL.md',
        rule: 'frontmatter',
        message: '"name" must be lowercase letters, digits, and single hyphens',
      })
    }
    if (data.name !== expectedName) {
      errors.push({
        file: 'SKILL.md',
        rule: 'frontmatter',
        message: `"name" (${data.name}) must equal directory name (${expectedName})`,
      })
    }
  }
  if (typeof data.description !== 'string' || data.description.length === 0) {
    errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: 'Missing required "description"' })
  } else {
    if (data.description.length > MAX_DESCRIPTION) {
      errors.push({
        file: 'SKILL.md',
        rule: 'frontmatter',
        message: `"description" must be at most ${MAX_DESCRIPTION} characters`,
      })
    }
    if (!/^Use when(?:\s|$)/.test(data.description)) {
      errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: '"description" must start with "Use when"' })
    } else {
      const triggers = data.description.replace(/^Use when\s*/i, '').trim()
      const triggerWords = triggers.split(/\s+/).filter((word) => /[A-Za-z0-9]/.test(word))
      if (triggers.length < 10 || triggerWords.length < 2) {
        errors.push({
          file: 'SKILL.md',
          rule: 'frontmatter',
          message: '"description" must name concrete trigger keywords after "Use when"',
        })
      }
    }
  }
  if (data.license !== undefined && typeof data.license !== 'string') {
    errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: '"license" must be a string' })
  }
  if (data.compatibility !== undefined) {
    if (typeof data.compatibility !== 'string' || data.compatibility.length > MAX_COMPATIBILITY) {
      errors.push({
        file: 'SKILL.md',
        rule: 'frontmatter',
        message: `"compatibility" must be a string of at most ${MAX_COMPATIBILITY} characters`,
      })
    }
  }
  if (data.metadata !== undefined) {
    const metadata = data.metadata
    const valid =
      typeof metadata === 'object' &&
      metadata !== null &&
      !Array.isArray(metadata) &&
      Object.values(metadata).every((value) => typeof value === 'string')
    if (!valid) {
      errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: '"metadata" must be a string-to-string map' })
    }
  }
  if (data['allowed-tools'] !== undefined) {
    const value = data['allowed-tools']
    const values: unknown[] = Array.isArray(value) ? value : [value]
    const valid =
      typeof value === 'string' || (Array.isArray(value) && values.every((item) => typeof item === 'string'))
    if (!valid) {
      errors.push({
        file: 'SKILL.md',
        rule: 'frontmatter',
        message: '"allowed-tools" must be a string or list of strings',
      })
    }
  }
}

function validateSize(file: string, content: string, errors: ValidationError[]): void {
  if (content.length > MAX_CHARS) {
    errors.push({ file, rule: 'budget', message: `Exceeds ${MAX_CHARS} character cap (${content.length})` })
  }
  const lines = countLines(content)
  if (lines > MAX_LINES) {
    errors.push({ file, rule: 'budget', message: `Exceeds ${MAX_LINES} line cap (${lines})` })
  }
}

function stripInlineCode(line: string): string {
  return line.replace(/`[^`]*`/g, '')
}

function extractRelativeLinkOccurrences(content: string): Array<{ target: string; lineIndex: number }> {
  const occurrences: Array<{ target: string; lineIndex: number }> = []
  const lines = content.split(/\r?\n/)
  let fence: { char: string; length: number } | null = null
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    const fenceMatch = FENCE_RE.exec(line)
    if (fenceMatch) {
      const marker = fenceMatch[2]
      if (!fence) {
        fence = { char: marker[0], length: marker.length }
        continue
      }
      if (marker[0] === fence.char && marker.length >= fence.length) {
        fence = null
        continue
      }
    }
    if (fence) continue
    const cleaned = stripInlineCode(line)
    LINK_RE.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = LINK_RE.exec(cleaned)) !== null) {
      const target = match[1]
      if (isExternalOrAnchor(target)) continue
      occurrences.push({ target, lineIndex: index })
    }
  }
  return occurrences
}

function parseTableCells(line: string): string[] | null {
  const trimmed = line.trim()
  if (!trimmed.startsWith('|')) return null
  const inner = trimmed.replace(/^\|/, '').replace(/\|$/, '')
  if (/^\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)*$/.test(inner)) return null
  return inner.split(/(?<!\\)\|/).map((cell) => cell.trim())
}

function linksInCell(cell: string): string[] {
  const targets: string[] = []
  LINK_RE.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = LINK_RE.exec(cell)) !== null) targets.push(match[1])
  return targets
}

function validateRouteTable(
  content: string,
  headings: Array<{ level: number; text: string; lineIndex: number }>,
  referenceFiles: string[],
  errors: ValidationError[],
  file: string,
): Set<number> {
  const routeHeading = headings.find((heading) => heading.level === 2 && heading.text === 'Route the task')
  const tableLines = new Set<number>()
  if (!routeHeading) return tableLines
  const nextHeading = headings.find((heading) => heading.lineIndex > routeHeading.lineIndex && heading.level <= 2)
  const endLine = nextHeading ? nextHeading.lineIndex : content.split(/\r?\n/).length
  const lines = content.split(/\r?\n/)
  const routeCounts = new Map<string, number>()
  let sawHeader = false
  let rowCount = 0

  for (let index = routeHeading.lineIndex + 1; index < endLine; index += 1) {
    const cells = parseTableCells(lines[index])
    if (!cells) continue
    if (!sawHeader) {
      sawHeader = true
      continue
    }
    rowCount += 1
    tableLines.add(index)
    if (cells.length < 2) {
      errors.push({
        file,
        rule: 'route-table',
        message: `Route table row at line ${index + 1} needs task and reference columns`,
      })
      continue
    }
    if (cells[0].length === 0 || !/[\p{L}\p{N}]/u.test(cells[0])) {
      errors.push({ file, rule: 'route-table', message: `Route table row at line ${index + 1} is missing task text` })
    }
    const targets = cells.flatMap(linksInCell)
    if (targets.length < 1 || targets.length > 2) {
      errors.push({
        file,
        rule: 'route-table',
        message: `Route table row at line ${index + 1} must contain one or two reference links (found ${targets.length})`,
      })
    }
    for (const target of targets) {
      if (isExternalOrAnchor(target)) {
        errors.push({
          file,
          rule: 'route-link',
          message: `Route table row at line ${index + 1} must link to a reference file, not "${target}"`,
        })
        continue
      }
      const cleanTarget = target.split('#')[0].split('?')[0]
      if (!cleanTarget.startsWith('references/') || !cleanTarget.endsWith('.md')) {
        errors.push({
          file,
          rule: 'route-link',
          message: `Route table row at line ${index + 1} must link to a references/*.md file ("${target}")`,
        })
        continue
      }
      routeCounts.set(cleanTarget, (routeCounts.get(cleanTarget) ?? 0) + 1)
    }
  }
  if (rowCount === 0) {
    errors.push({ file, rule: 'route-table', message: '"## Route the task" must contain a task-to-reference table' })
  }
  for (const name of referenceFiles) {
    const expected = `references/${name}`
    const count = routeCounts.get(expected) ?? 0
    if (count === 0) {
      errors.push({
        file,
        rule: 'routing',
        message: `Reference "${expected}" is not routed from the "## Route the task" table`,
      })
    } else if (count > 1) {
      errors.push({
        file,
        rule: 'routing',
        message: `Reference "${expected}" is routed ${count} times; route each reference exactly once`,
      })
    }
  }
  return tableLines
}

function validateSkillFile(
  skillDir: string,
  content: string,
  errors: ValidationError[],
  usage: BaselineUsage,
  fences: CodeFence[],
  headings: Array<{ level: number; text: string; lineIndex: number }>,
): void {
  const file = 'SKILL.md'
  validateSize(file, content, errors)
  validateCommonContent(file, content, errors, usage, fences, headings)

  const versionLine = content.split(/\r?\n/).findIndex((line) => /^\*\*Version:\*\*\s+\S/.test(line))
  if (versionLine === -1) {
    errors.push({ file, rule: 'structure', message: 'Missing "**Version:**" line' })
  }
  const h2Headings = headings.filter((heading) => heading.level === 2)
  const sectionIndexes: number[] = []
  for (const section of REQUIRED_SECTIONS) {
    const index = h2Headings.findIndex((heading) => heading.text === section)
    if (index === -1) {
      errors.push({ file, rule: 'structure', message: `Missing required section "## ${section}"` })
      sectionIndexes.push(-1)
      continue
    }
    sectionIndexes.push(index)
  }
  const present = sectionIndexes.filter((index) => index >= 0)
  for (let index = 1; index < present.length; index += 1) {
    if (present[index] <= present[index - 1]) {
      errors.push({
        file,
        rule: 'structure',
        message: `Required sections must appear in order: ${REQUIRED_SECTIONS.map((name) => `## ${name}`).join(', ')}`,
      })
      break
    }
  }
  const firstRequired = h2Headings.find((heading) => REQUIRED_SECTIONS.includes(heading.text))
  if (versionLine !== -1 && firstRequired && versionLine > firstRequired.lineIndex) {
    errors.push({
      file,
      rule: 'structure',
      message: '"**Version:**" must appear before the first required section',
    })
  }
  const lines = content.split(/\r?\n/)
  for (const section of REQUIRED_SECTIONS) {
    const headingIndex = h2Headings.findIndex((heading) => heading.text === section)
    if (headingIndex === -1) continue
    const heading = h2Headings[headingIndex]
    const nextHeading = h2Headings.slice(headingIndex + 1).find((candidate) => candidate.level === 2)
    const endLine = nextHeading ? nextHeading.lineIndex : lines.length
    const body = lines.slice(heading.lineIndex + 1, endLine).join('\n')
    if (body.trim().length === 0) {
      errors.push({ file, rule: 'structure', message: `Required section "## ${section}" must not be empty` })
    }
  }
  if (!/upgrade|migrat|below|older|stay on|version gate|floor/i.test(content)) {
    errors.push({
      file,
      rule: 'upgrade-path',
      message:
        'SKILL.md must document a version gate/upgrade path (for example below-gate guidance or migration notes)',
    })
  }

  const referencesDir = path.join(skillDir, 'references')
  const referenceFiles = fs.existsSync(referencesDir)
    ? fs
        .readdirSync(referencesDir)
        .filter((name) => name.endsWith('.md'))
        .sort()
    : []

  const routeTableLines = validateRouteTable(content, headings, referenceFiles, errors, file)
  const occurrences = extractRelativeLinkOccurrences(content)

  for (const { target, lineIndex } of occurrences) {
    const cleanTarget = target.split('#')[0].split('?')[0]
    if (!cleanTarget) continue
    const resolved = path.resolve(skillDir, cleanTarget)
    const relative = path.relative(skillDir, resolved)
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      errors.push({
        file,
        rule: 'link-boundary',
        message: `Relative link "${target}" leaves the skill directory`,
      })
      continue
    }
    if (!fs.existsSync(resolved)) {
      errors.push({ file, rule: 'broken-link', message: `Relative link "${target}" does not resolve` })
      continue
    }
    if (!routeTableLines.has(lineIndex)) {
      errors.push({
        file,
        rule: 'route-link',
        message: `Relative link "${target}" is allowed only in the "## Route the task" table (line ${lineIndex + 1})`,
      })
    }
  }
}

function validateReferenceFile(
  name: string,
  content: string,
  errors: ValidationError[],
  usage: BaselineUsage,
  fences: CodeFence[],
  headings: Array<{ level: number; text: string; lineIndex: number }>,
  now: Date,
): void {
  const file = `references/${name}`
  validateSize(file, content, errors)
  validateCommonContent(file, content, errors, usage, fences, headings)

  const lines = content.split(/\r?\n/)
  const firstContent = lines.find((line) => line.trim().length > 0) ?? ''
  if (!/^# \S/.test(firstContent.trim())) {
    errors.push({ file, rule: 'structure', message: 'Reference must start with a level-1 title' })
  }
  if (!/^\*\*Version:\*\*\s+\S/m.test(content)) {
    errors.push({ file, rule: 'structure', message: 'Missing "**Version:**" line' })
  }

  const h2Headings = headings.filter((heading) => heading.level === 2)
  const readWhenIndex = h2Headings.findIndex((heading) => heading.text === 'Read this when')
  if (readWhenIndex === -1) {
    errors.push({ file, rule: 'structure', message: 'Missing "## Read this when" section' })
  } else if (readWhenIndex !== 0) {
    errors.push({ file, rule: 'structure', message: '"## Read this when" must be the first level-2 section' })
  } else {
    const heading = h2Headings[0]
    const nextHeading = h2Headings[1]
    const endLine = nextHeading ? nextHeading.lineIndex : lines.length
    if (
      lines
        .slice(heading.lineIndex + 1, endLine)
        .join('\n')
        .trim().length === 0
    ) {
      errors.push({ file, rule: 'structure', message: '"## Read this when" section must not be empty' })
    }
  }
  if (h2Headings[h2Headings.length - 1]?.text !== 'Sources') {
    errors.push({ file, rule: 'sources', message: 'Reference must end with a "## Sources" section' })
  }

  const sourcesIndex = content.lastIndexOf('\n## Sources')
  const sourcesText = sourcesIndex === -1 ? '' : content.slice(sourcesIndex)
  const accessDates = [...sourcesText.matchAll(/\baccessed\s+(\d{4}-\d{2}-\d{2})/gi)].map((match) => match[1])
  if (accessDates.length === 0) {
    errors.push({ file, rule: 'sources', message: 'Sources section must include an "Accessed YYYY-MM-DD" date' })
  }
  const today = now.toISOString().slice(0, 10)
  for (const date of accessDates) {
    if (!isValidIsoDate(date)) {
      errors.push({ file, rule: 'sources', message: `Invalid Accessed date "${date}" (expected valid YYYY-MM-DD)` })
    } else if (date > today) {
      errors.push({ file, rule: 'sources', message: `Accessed date "${date}" is in the future (today: ${today})` })
    }
  }
  const sourceLinks = extractMarkdownLinksWithText(sourcesText)
  for (const link of sourceLinks) {
    if (!/^https:\/\//i.test(link.target)) {
      errors.push({
        file,
        rule: 'sources',
        message: `Sources link "${link.target}" must use https`,
      })
    }
    if (/^https?:\/\/(?:www\.)?unpkg\.com\//i.test(link.target)) {
      errors.push({
        file,
        rule: 'sources',
        message: `Sources link "${link.target}" uses audit-only unpkg.com; cite npmjs.com or official GitHub instead`,
      })
    }
    if (!isAllowedSourceLink(link) && /^https?:\/\//i.test(link.target)) {
      errors.push({
        file,
        rule: 'sources',
        message: `Non-primary source "${link.target}" must be labeled "Supplemental:" (link text) or replaced with an allowlisted primary source`,
      })
    }
  }
  if (!sourceLinks.some((link) => isPrimarySourceUrl(link.target))) {
    errors.push({
      file,
      rule: 'sources',
      message: 'Sources section must include at least one primary-source URL from the allowlist',
    })
  }

  for (const target of extractMarkdownLinks(content)) {
    if (isExternalOrAnchor(target)) continue
    errors.push({
      file,
      rule: 'reference-link',
      message: `References must not link to other files or skills ("${target}")`,
    })
  }
}

function validateStaleBaseline(skillDir: string, usage: BaselineUsage, errors: ValidationError[]): void {
  const prefix = `${usage.skillPath}/`
  const displayFile = (fullFile: string): string =>
    fullFile.startsWith(prefix) ? fullFile.slice(prefix.length) : fullFile
  for (const entry of usage.baseline.unlabeledFences) {
    if (!entry.file.startsWith(prefix)) continue
    const key = `${entry.file}|${entry.hash}`
    if (!usage.usedUnlabeled.has(key)) {
      errors.push({
        file: displayFile(entry.file),
        rule: 'baseline',
        message: `Stale baseline entry for fence at line ${entry.line} (${entry.hash}); the fence changed or was fixed — remove or update scripts/verify-examples-baseline.json`,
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
        message: `Stale deprecated-API baseline entry "${entry.pattern}" for fence at line ${entry.line} (${entry.hash}); remove or update scripts/verify-examples-baseline.json`,
      })
    }
  }
  void skillDir
}

export function validateSkillDir(skillDir: string, options: ValidateSkillOptions = {}): SkillValidationResult {
  const errors: ValidationError[] = []
  const skillFile = path.join(skillDir, 'SKILL.md')
  if (!fs.existsSync(skillDir) || !fs.statSync(skillDir).isDirectory()) {
    return { dir: skillDir, errors: [{ file: '.', rule: 'layout', message: 'Skill directory does not exist' }] }
  }
  const usage: BaselineUsage = {
    skillPath: options.skillPath ?? `skills/${path.basename(skillDir)}`,
    baseline: options.baseline ?? createEmptyBaseline(),
    usedUnlabeled: new Set(),
    usedDeprecated: new Set(),
  }
  if (!fs.existsSync(skillFile)) {
    return { dir: skillDir, errors: [{ file: 'SKILL.md', rule: 'layout', message: 'Missing SKILL.md' }] }
  }
  const content = fs.readFileSync(skillFile, 'utf8')
  if (!content.startsWith('---')) {
    errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: 'Missing YAML frontmatter' })
  } else {
    const endMatch = /\r?\n---\s*(?:\r?\n|$)/.exec(content.slice(3))
    if (!endMatch) {
      errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: 'Unterminated YAML frontmatter' })
    } else {
      const frontmatterRaw = content.slice(3, 3 + endMatch.index)
      const body = content.slice(3 + endMatch.index + endMatch[0].length)
      if (body.trim().length === 0) {
        errors.push({ file: 'SKILL.md', rule: 'structure', message: 'SKILL.md body must not be empty' })
      }
      const parsed = parseFrontmatter(frontmatterRaw)
      for (const message of parsed.errors) {
        errors.push({ file: 'SKILL.md', rule: 'frontmatter', message })
      }
      validateFrontmatter(skillDir, parsed.data, errors)
    }
  }
  const { fences: skillFences, errors: skillFenceErrors } = extractCodeFences(content)
  for (const fenceError of skillFenceErrors) {
    errors.push({ file: 'SKILL.md', rule: fenceError.rule, message: fenceError.message })
  }
  const skillHeadings = extractHeadings(content)
  validateSkillFile(skillDir, content, errors, usage, skillFences, skillHeadings)

  const referencesDir = path.join(skillDir, 'references')
  if (fs.existsSync(referencesDir) && fs.statSync(referencesDir).isDirectory()) {
    const entries = fs.readdirSync(referencesDir).sort()
    for (const name of entries) {
      const fullPath = path.join(referencesDir, name)
      if (!fs.statSync(fullPath).isFile() || !name.endsWith('.md')) continue
      const referenceContent = fs.readFileSync(fullPath, 'utf8')
      const { fences: referenceFences, errors: referenceFenceErrors } = extractCodeFences(referenceContent)
      for (const fenceError of referenceFenceErrors) {
        errors.push({ file: `references/${name}`, rule: fenceError.rule, message: fenceError.message })
      }
      validateReferenceFile(
        name,
        referenceContent,
        errors,
        usage,
        referenceFences,
        extractHeadings(referenceContent),
        options.now ?? new Date(),
      )
    }
  }
  validateStaleBaseline(skillDir, usage, errors)
  return { dir: skillDir, errors }
}

function listSkillDirs(skillsRoot: string): string[] {
  if (!fs.existsSync(skillsRoot)) return []
  return fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => path.join(skillsRoot, entry.name))
    .sort()
}

function copyDir(src: string, dest: string): void {
  fs.cpSync(src, dest, { recursive: true })
}

export interface BudgetTargetWarning {
  file: string
  chars: number
}

export function collectBudgetTargetWarnings(cwd: string, skillDirs: string[]): BudgetTargetWarning[] {
  const warnings: BudgetTargetWarning[] = []
  for (const dir of skillDirs) {
    const skillFile = path.join(dir, 'SKILL.md')
    if (fs.existsSync(skillFile)) {
      const chars = fs.readFileSync(skillFile, 'utf8').length
      if (chars > TARGET_CHARS) {
        warnings.push({ file: path.relative(cwd, skillFile).split(path.sep).join('/'), chars })
      }
    }
    const referencesDir = path.join(dir, 'references')
    if (!fs.existsSync(referencesDir)) continue
    for (const name of fs
      .readdirSync(referencesDir)
      .filter((entry) => entry.endsWith('.md'))
      .sort()) {
      const full = path.join(referencesDir, name)
      if (!fs.statSync(full).isFile()) continue
      const chars = fs.readFileSync(full, 'utf8').length
      if (chars > TARGET_CHARS) {
        warnings.push({ file: path.relative(cwd, full).split(path.sep).join('/'), chars })
      }
    }
  }
  return warnings.sort((a, b) => b.chars - a.chars || a.file.localeCompare(b.file))
}

export interface SourceFreshnessReport {
  references: number
  datedReferences: number
  oldest?: string
  newest?: string
  stale: number
}

export function collectSourceFreshness(
  skillDirs: string[],
  now: Date = new Date(),
  maxAgeDays = 180,
): SourceFreshnessReport {
  const cutoff = new Date(now.getTime() - maxAgeDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const dates: string[] = []
  let references = 0
  let datedReferences = 0
  let stale = 0
  for (const dir of skillDirs) {
    const referencesDir = path.join(dir, 'references')
    if (!fs.existsSync(referencesDir)) continue
    for (const name of fs
      .readdirSync(referencesDir)
      .filter((entry) => entry.endsWith('.md'))
      .sort()) {
      const full = path.join(referencesDir, name)
      if (!fs.statSync(full).isFile()) continue
      references += 1
      const content = fs.readFileSync(full, 'utf8')
      const index = content.lastIndexOf('\n## Sources')
      const sources = index === -1 ? '' : content.slice(index)
      const refDates = [...sources.matchAll(/\baccessed\s+(\d{4}-\d{2}-\d{2})/gi)]
        .map((match) => match[1])
        .filter(isValidIsoDate)
      if (refDates.length === 0) continue
      datedReferences += 1
      dates.push(...refDates)
      const latest = refDates.sort()[refDates.length - 1]
      if (latest < cutoff) stale += 1
    }
  }
  dates.sort()
  return {
    references,
    datedReferences,
    oldest: dates[0],
    newest: dates[dates.length - 1],
    stale,
  }
}

export interface SourceLinkCheckResult {
  checked: number
  errors: string[]
  warnings: string[]
}

function checkUrlWithCurl(args: string[]): { status: number; body: string } {
  const result = spawnSync('curl', args, { encoding: 'utf8', timeout: 20_000, maxBuffer: 20 * 1024 * 1024 })
  return { status: result.status ?? 0, body: result.stdout ?? '' }
}

export function checkSourceLinks(skillDirs: string[]): SourceLinkCheckResult {
  const urls = new Set<string>()
  for (const dir of skillDirs) {
    const referencesDir = path.join(dir, 'references')
    if (!fs.existsSync(referencesDir)) continue
    for (const name of fs.readdirSync(referencesDir).filter((entry) => entry.endsWith('.md'))) {
      const full = path.join(referencesDir, name)
      if (!fs.statSync(full).isFile()) continue
      for (const url of collectSourceUrls(fs.readFileSync(full, 'utf8'))) urls.add(url)
    }
  }
  const errors: string[] = []
  const warnings: string[] = []
  let checked = 0
  for (const rawUrl of [...urls].sort()) {
    let parsed: URL
    try {
      parsed = new URL(rawUrl)
    } catch {
      errors.push(`${rawUrl}: invalid URL`)
      continue
    }
    checked += 1
    const response = spawnSync(
      'curl',
      ['-sS', '-L', '--max-time', '15', '-o', '/dev/null', '-w', '%{http_code}', rawUrl],
      { encoding: 'utf8', timeout: 20_000 },
    )
    const code = (response.stdout ?? '').trim()
    if (response.error || response.status !== 0 || !/^\d{3}$/.test(code)) {
      warnings.push(`${rawUrl}: transient network error (${response.error?.message ?? (code || 'no response')})`)
      continue
    }
    const numeric = Number(code)
    if (numeric === 404 || numeric === 410) {
      errors.push(`${rawUrl}: HTTP ${numeric}`)
      continue
    }
    if (numeric >= 400) {
      warnings.push(`${rawUrl}: HTTP ${numeric} (tolerated as transient/blocked)`)
      continue
    }
    if (parsed.hash.length > 1) {
      const fragment = decodeURIComponent(parsed.hash.slice(1))
      const body = checkUrlWithCurl(['-sS', '-L', '--max-time', '15', rawUrl]).body
      const escaped = fragment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const idPattern = new RegExp(`(?:id|name)=["']${escaped}["']`)
      if (!idPattern.test(body)) {
        warnings.push(`${rawUrl}: fragment "#${fragment}" not found in response`)
      }
    }
  }
  return { checked, errors, warnings }
}

export function runCli(argv: string[], options: CliOptions = {}): number {
  const cwd = options.cwd ?? process.cwd()
  const stdout = options.stdout ?? process.stdout
  const stderr = options.stderr ?? process.stderr
  const skillsRoot = path.resolve(cwd, 'skills')
  const paths: string[] = []
  let requireAll = false
  let isolation = false
  let checkLinks = false
  for (const arg of argv) {
    if (arg === '--require-all') {
      requireAll = true
    } else if (arg === '--isolation') {
      isolation = true
    } else if (arg === '--check-links') {
      checkLinks = true
    } else if (arg.startsWith('-')) {
      stderr.write(`Unknown flag: ${arg}\n`)
      return 1
    } else {
      paths.push(arg)
    }
  }

  let baseline: ExampleBaseline
  try {
    baseline = loadBaseline(cwd)
  } catch (error) {
    stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    return 1
  }

  let skillDirs: string[] = []
  if (paths.length > 0) {
    for (const rawPath of paths) {
      const resolved = path.resolve(cwd, rawPath)
      const relative = path.relative(skillsRoot, resolved)
      if (relative.startsWith('..') || path.isAbsolute(relative) || relative === '') {
        stderr.write(`Path must be inside skills/: ${rawPath}\n`)
        return 1
      }
      if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
        stderr.write(`Missing skill path: ${rawPath}\n`)
        return 1
      }
      skillDirs.push(resolved)
    }
  } else {
    skillDirs = listSkillDirs(skillsRoot)
  }

  let failed = false

  if (requireAll) {
    const existingNames = fs.existsSync(skillsRoot)
      ? fs
          .readdirSync(skillsRoot, { withFileTypes: true })
          .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
          .map((entry) => entry.name)
          .sort()
      : []
    for (const name of SKILL_MANIFEST) {
      if (!existingNames.includes(name)) {
        stderr.write(`skills/${name}: [manifest] Missing required skill directory\n`)
        failed = true
      }
    }
    for (const name of existingNames) {
      if (!SKILL_MANIFEST.includes(name)) {
        stderr.write(`skills/${name}: [manifest] Unexpected skill directory\n`)
        failed = true
      }
    }
  }

  const results: SkillValidationResult[] = []
  if (isolation) {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'validate-skills-isolation-'))
    try {
      for (const dir of skillDirs) {
        const copyPath = path.join(tempRoot, path.basename(dir))
        copyDir(dir, copyPath)
        results.push(
          validateSkillDir(copyPath, {
            baseline,
            skillPath: `skills/${path.basename(dir)}`,
          }),
        )
      }
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true })
    }
  } else {
    for (const dir of skillDirs) {
      results.push(
        validateSkillDir(dir, {
          baseline,
          skillPath: `skills/${path.basename(dir)}`,
        }),
      )
    }
  }

  let errorCount = 0
  for (const result of results) {
    for (const error of result.errors) {
      const displayPath =
        error.file === '.' ? result.dir : path.join(path.relative(cwd, result.dir) || result.dir, error.file)
      stderr.write(`${displayPath}: [${error.rule}] ${error.message}\n`)
      errorCount += 1
      failed = true
    }
  }

  for (const warning of collectBudgetTargetWarnings(cwd, skillDirs)) {
    stdout.write(`Budget target warning: ${warning.file} is ${warning.chars} chars (target <= ${TARGET_CHARS})\n`)
  }
  const freshness = collectSourceFreshness(skillDirs)
  if (freshness.datedReferences > 0) {
    stdout.write(
      `Freshness: ${freshness.datedReferences}/${freshness.references} reference(s) dated; oldest ${freshness.oldest}; newest ${freshness.newest}; ${freshness.stale} stale (>180 days)\n`,
    )
  }
  if (checkLinks && !failed) {
    const links = checkSourceLinks(skillDirs)
    for (const warning of links.warnings) stderr.write(`Link check warning: ${warning}\n`)
    for (const error of links.errors) {
      stderr.write(`Link check error: ${error}\n`)
      errorCount += 1
      failed = true
    }
    stdout.write(`Checked ${links.checked} source URL(s) in network mode\n`)
  }
  if (!failed) {
    stdout.write(`Validated ${skillDirs.length} skill(s): no issues\n`)
  } else {
    stdout.write(`Skill validation failed with ${errorCount} error(s)\n`)
  }
  return failed ? 1 : 0
}

const isEntryPoint =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href

if (isEntryPoint) {
  process.exitCode = runCli(process.argv.slice(2))
}
