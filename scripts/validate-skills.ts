#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  extractCodeFences,
  extractHeadings,
  extractMarkdownLinks,
  extractMarkdownLinksWithText,
  extractRelativeLinkOccurrences,
  isExternalOrAnchor,
  LINK_RE,
  parseFrontmatter,
  type CodeFence,
} from './lib/markdown.ts'
import { validateCommonContent, validateStaleBaseline, type BaselineUsage } from './lib/content-rules.ts'
import { createEmptyBaseline, loadBaseline, type ExampleBaseline } from './lib/examples.ts'
import {
  ALLOWED_FRONTMATTER_KEYS,
  MAX_CHARS,
  MAX_COMPATIBILITY,
  MAX_DESCRIPTION,
  MAX_LINES,
  REQUIRED_SECTIONS,
  SKILL_MANIFEST,
  TARGET_CHARS,
  collectSourceUrls,
  isAllowedSourceLink,
  isPrimarySourceUrl,
  isValidIsoDate,
  type ValidationError,
} from './lib/skill-contract.ts'

export interface SkillValidationResult {
  dir: string
  errors: ValidationError[]
}

export interface CliStream {
  write(chunk: string): unknown
}

export interface CliOptions {
  cwd?: string
  stdout?: CliStream
  stderr?: CliStream
}

export interface ValidateSkillOptions {
  baseline?: ExampleBaseline
  skillPath?: string
  now?: Date
}

function countLines(content: string): number {
  if (content.length === 0) return 0
  const lines = content.split(/\r?\n/)
  return content.endsWith('\n') ? lines.length - 1 : lines.length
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
