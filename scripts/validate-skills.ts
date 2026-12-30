#!/usr/bin/env node
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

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
  'web.dev',
  'testing-library.com',
  'vitest.dev',
  'playwright.dev',
  'eslint.org',
  'developer.mozilla.org',
  'developer.chrome.com',
  'react-redux.js.org',
  'firefox-source-docs.mozilla.org',
  'typescriptlang.org',
  'npmjs.com',
  'agentskills.io',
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
const MAX_DESCRIPTION = 1024
const MAX_COMPATIBILITY = 500

const LINK_RE = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g
const FENCE_RE = /^(\s*)(`{3,}|~{3,})(.*)$/

export function isPrimarySourceUrl(rawUrl: string): boolean {
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    return false
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  if (host === 'github.com') {
    return /^\/[^/]+\/[^/]+\/(releases|tags)(\/|$)/.test(url.pathname)
  }
  return PRIMARY_SOURCE_HOSTS.includes(host)
}

function stripQuotes(value: string): string {
  if (value.length >= 2) {
    const first = value[0]
    const last = value[value.length - 1]
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return value.slice(1, -1)
    }
  }
  return value
}

export function parseFrontmatter(raw: string): ParsedFrontmatter {
  const data: Record<string, unknown> = {}
  const errors: string[] = []
  const lines = raw.split(/\r?\n/)
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim() || line.trim().startsWith('#')) {
      i += 1
      continue
    }
    if (/^\s/.test(line)) {
      errors.push(`Unexpected indentation: ${line}`)
      i += 1
      continue
    }
    const match = /^([A-Za-z0-9_-]+):(?:\s*(.*))?$/.exec(line)
    if (!match) {
      errors.push(`Invalid frontmatter line: ${line}`)
      i += 1
      continue
    }
    const key = match[1]
    const rawValue = (match[2] ?? '').trim()
    if (rawValue === '|' || rawValue === '>' || rawValue === '|-' || rawValue === '>-') {
      const style = rawValue[0]
      const block: string[] = []
      i += 1
      while (i < lines.length && (lines[i].trim() === '' || /^\s/.test(lines[i]))) {
        block.push(lines[i].replace(/^\s+/, ''))
        i += 1
      }
      data[key] = style === '|' ? block.join('\n').trim() : block.filter(Boolean).join(' ').trim()
      continue
    }
    if (rawValue === '') {
      const nextLine = i + 1 < lines.length ? /^\s+(.*)$/.exec(lines[i + 1]) : null
      const isMap = nextLine !== null && /^[A-Za-z0-9_-]+:(\s|$)/.test(nextLine[1])
      if (!isMap) {
        const parts: string[] = []
        i += 1
        while (i < lines.length && /^\s+\S/.test(lines[i])) {
          parts.push(lines[i].trim())
          i += 1
        }
        data[key] = parts.join(' ')
        continue
      }
      const nested: Record<string, string> = {}
      i += 1
      while (i < lines.length && /^\s+\S/.test(lines[i])) {
        const nestedMatch = /^\s+([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i])
        if (!nestedMatch) {
          errors.push(`Invalid nested frontmatter line: ${lines[i]}`)
        } else {
          nested[nestedMatch[1]] = stripQuotes(nestedMatch[2].trim())
        }
        i += 1
      }
      data[key] = nested
      continue
    }
    let value = stripQuotes(rawValue)
    i += 1
    while (i < lines.length && /^\s+\S/.test(lines[i])) {
      value += ` ${lines[i].trim()}`
      i += 1
    }
    data[key] = value
  }
  return { data, errors }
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

function countLines(content: string): number {
  if (content.length === 0) return 0
  const lines = content.split(/\r?\n/)
  return content.endsWith('\n') ? lines.length - 1 : lines.length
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

function validateMarkerRules(file: string, content: string): ValidationError[] {
  const errors: ValidationError[] = []
  const rules: Array<[RegExp, string]> = [
    [/\bTODO:/, 'Contains forbidden marker "TODO:"'],
    [/\bTBD\b/, 'Contains forbidden marker "TBD"'],
    [/\bFIXME\b/, 'Contains forbidden marker "FIXME"'],
    [/\[PLACEHOLDER\]/, 'Contains forbidden marker "[PLACEHOLDER]"'],
    [/\{\{\s*[A-Za-z_][A-Za-z0-9_.\-\s]*\s*\}\}/, 'Contains forbidden template marker "{{...}}"'],
  ]
  for (const [pattern, message] of rules) {
    if (pattern.test(content)) errors.push({ file, rule: 'forbidden-marker', message })
  }
  return errors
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
    }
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

function validateCommonContent(file: string, content: string, errors: ValidationError[]): void {
  const { fences, errors: fenceErrors } = extractCodeFences(content)
  for (const error of fenceErrors) errors.push({ file, rule: error.rule, message: error.message })
  errors.push(...validateTypeScriptFences(file, fences))
  errors.push(...validateMarkerRules(file, content))
}

function validateSkillFile(skillDir: string, content: string, errors: ValidationError[]): void {
  const file = 'SKILL.md'
  validateSize(file, content, errors)
  validateCommonContent(file, content, errors)

  if (!/^\*\*Version:\*\*\s+\S/m.test(content)) {
    errors.push({ file, rule: 'structure', message: 'Missing "**Version:**" line' })
  }
  for (const section of REQUIRED_SECTIONS) {
    const pattern = new RegExp(`^## ${section}\\s*$`, 'm')
    if (!pattern.test(content)) {
      errors.push({ file, rule: 'structure', message: `Missing required section "## ${section}"` })
    }
  }

  const referencesDir = path.join(skillDir, 'references')
  const referenceFiles = fs.existsSync(referencesDir)
    ? fs
        .readdirSync(referencesDir)
        .filter((name) => name.endsWith('.md'))
        .sort()
    : []

  const links = extractMarkdownLinks(content)
  const resolvedLinks = new Set<string>()
  for (const target of links) {
    if (isExternalOrAnchor(target)) continue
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
    resolvedLinks.add(relative.split(path.sep).join('/'))
  }

  for (const name of referenceFiles) {
    const expected = `references/${name}`
    if (!resolvedLinks.has(expected)) {
      errors.push({ file, rule: 'routing', message: `Reference "${expected}" is not linked from SKILL.md` })
    }
  }
}

function validateReferenceFile(name: string, content: string, errors: ValidationError[]): void {
  const file = `references/${name}`
  validateSize(file, content, errors)
  validateCommonContent(file, content, errors)

  const lines = content.split(/\r?\n/)
  const firstContent = lines.find((line) => line.trim().length > 0) ?? ''
  if (!/^# \S/.test(firstContent.trim())) {
    errors.push({ file, rule: 'structure', message: 'Reference must start with a level-1 title' })
  }
  if (!/^\*\*Version:\*\*\s+\S/m.test(content)) {
    errors.push({ file, rule: 'structure', message: 'Missing "**Version:**" line' })
  }

  const h2Headings: string[] = []
  let inFence = false
  let fenceChar = ''
  let fenceLength = 0
  for (const line of lines) {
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
    if (inFence) continue
    const headingMatch = /^## (.+)$/.exec(line)
    if (headingMatch) h2Headings.push(headingMatch[1].trim())
  }

  const readWhenIndex = h2Headings.indexOf('Read this when')
  if (readWhenIndex === -1) {
    errors.push({ file, rule: 'structure', message: 'Missing "## Read this when" section' })
  } else if (readWhenIndex !== 0) {
    errors.push({ file, rule: 'structure', message: '"## Read this when" must be the first level-2 section' })
  }
  if (h2Headings[h2Headings.length - 1] !== 'Sources') {
    errors.push({ file, rule: 'sources', message: 'Reference must end with a "## Sources" section' })
  }

  const sourcesIndex = content.lastIndexOf('\n## Sources')
  const sourcesText = sourcesIndex === -1 ? '' : content.slice(sourcesIndex)
  if (!/accessed\s+\d{4}-\d{2}-\d{2}/i.test(sourcesText)) {
    errors.push({ file, rule: 'sources', message: 'Sources section must include an "Accessed YYYY-MM-DD" date' })
  }
  const sourceLinks = extractMarkdownLinks(sourcesText)
  if (!sourceLinks.some((target) => isPrimarySourceUrl(target))) {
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

export function validateSkillDir(skillDir: string): SkillValidationResult {
  const errors: ValidationError[] = []
  const skillFile = path.join(skillDir, 'SKILL.md')
  if (!fs.existsSync(skillDir) || !fs.statSync(skillDir).isDirectory()) {
    return { dir: skillDir, errors: [{ file: '.', rule: 'layout', message: 'Skill directory does not exist' }] }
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
  validateSkillFile(skillDir, content, errors)

  const referencesDir = path.join(skillDir, 'references')
  if (fs.existsSync(referencesDir) && fs.statSync(referencesDir).isDirectory()) {
    const entries = fs.readdirSync(referencesDir).sort()
    for (const name of entries) {
      const fullPath = path.join(referencesDir, name)
      if (!fs.statSync(fullPath).isFile() || !name.endsWith('.md')) continue
      validateReferenceFile(name, fs.readFileSync(fullPath, 'utf8'), errors)
    }
  }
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

export function runCli(argv: string[], options: CliOptions = {}): number {
  const cwd = options.cwd ?? process.cwd()
  const stdout = options.stdout ?? process.stdout
  const stderr = options.stderr ?? process.stderr
  const skillsRoot = path.resolve(cwd, 'skills')
  const paths: string[] = []
  let requireAll = false
  let isolation = false
  for (const arg of argv) {
    if (arg === '--require-all') {
      requireAll = true
    } else if (arg === '--isolation') {
      isolation = true
    } else if (arg.startsWith('-')) {
      stderr.write(`Unknown flag: ${arg}\n`)
      return 1
    } else {
      paths.push(arg)
    }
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
        results.push(validateSkillDir(copyPath))
      }
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true })
    }
  } else {
    for (const dir of skillDirs) {
      results.push(validateSkillDir(dir))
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
