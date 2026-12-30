import fs from 'node:fs'
import path from 'node:path'
import { validateCommonContent, validateStaleBaseline, type BaselineUsage } from './content-rules.ts'
import { createEmptyBaseline, type ExampleBaseline } from '../shared/examples.ts'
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
  type Heading,
} from '../shared/markdown.ts'
import {
  ALLOWED_FRONTMATTER_KEYS,
  MAX_CHARS,
  MAX_COMPATIBILITY,
  MAX_DESCRIPTION,
  MAX_LINES,
  REQUIRED_SECTIONS,
  isAllowedSourceLink,
  isPrimarySourceUrl,
  isValidIsoDate,
  type ValidationError,
} from '../shared/skill-contract.ts'

/** Validation outcome for one skill directory. */
export interface SkillValidationResult {
  dir: string
  errors: ValidationError[]
}

/** Options controlling baseline, display path, and date-sensitive checks. */
export interface ValidateSkillOptions {
  baseline?: ExampleBaseline
  skillPath?: string
  now?: Date
}

/** Count lines without treating a trailing newline as an extra empty line. */
function countLines(content: string): number {
  if (content.length === 0) return 0
  const lines = content.split(/\r?\n/)
  return content.endsWith('\n') ? lines.length - 1 : lines.length
}

/** Reject unknown top-level frontmatter keys. */
function validateFrontmatterKeys(data: Record<string, unknown>, errors: ValidationError[]): void {
  for (const key of Object.keys(data)) {
    if (!ALLOWED_FRONTMATTER_KEYS.has(key)) {
      errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: `Unknown frontmatter key "${key}"` })
    }
  }
}

/** Validate the required name field and its directory match. */
function validateFrontmatterName(skillDir: string, data: Record<string, unknown>, errors: ValidationError[]): void {
  const expectedName = path.basename(skillDir)
  if (typeof data.name !== 'string' || data.name.length === 0) {
    errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: 'Missing required "name"' })
    return
  }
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

/** Validate the required description field, `Use when` prefix, and triggers. */
function validateFrontmatterDescription(data: Record<string, unknown>, errors: ValidationError[]): void {
  if (typeof data.description !== 'string' || data.description.length === 0) {
    errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: 'Missing required "description"' })
    return
  }
  if (data.description.length > MAX_DESCRIPTION) {
    errors.push({
      file: 'SKILL.md',
      rule: 'frontmatter',
      message: `"description" must be at most ${MAX_DESCRIPTION} characters`,
    })
  }
  if (!/^Use when(?:\s|$)/.test(data.description)) {
    errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: '"description" must start with "Use when"' })
    return
  }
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

/** Validate optional frontmatter fields and their allowed value shapes. */
function validateFrontmatterOptionalFields(data: Record<string, unknown>, errors: ValidationError[]): void {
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

/** Validate every frontmatter field allowed by the skill contract. */
function validateFrontmatter(skillDir: string, data: Record<string, unknown>, errors: ValidationError[]): void {
  validateFrontmatterKeys(data, errors)
  validateFrontmatterName(skillDir, data, errors)
  validateFrontmatterDescription(data, errors)
  validateFrontmatterOptionalFields(data, errors)
}

/** Enforce hard character and line caps on a skill Markdown file. */
function validateSize(file: string, content: string, errors: ValidationError[]): void {
  if (content.length > MAX_CHARS) {
    errors.push({ file, rule: 'budget', message: `Exceeds ${MAX_CHARS} character cap (${content.length})` })
  }
  const lines = countLines(content)
  if (lines > MAX_LINES) {
    errors.push({ file, rule: 'budget', message: `Exceeds ${MAX_LINES} line cap (${lines})` })
  }
}

/** Parse one Markdown table row, skipping header separator rows. */
function parseTableCells(line: string): string[] | null {
  const trimmed = line.trim()
  if (!trimmed.startsWith('|')) return null
  const inner = trimmed.replace(/^\|/, '').replace(/\|$/, '')
  if (/^\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)*$/.test(inner)) return null
  return inner.split(/(?<!\\)\|/).map((cell) => cell.trim())
}

/** Extract all link targets from one table cell. */
function linksInCell(cell: string): string[] {
  const targets: string[] = []
  LINK_RE.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = LINK_RE.exec(cell)) !== null) targets.push(match[1])
  return targets
}

/** Validate one route-table row and count its valid reference links. */
function validateRouteTableRow(
  cells: string[],
  index: number,
  file: string,
  errors: ValidationError[],
  routeCounts: Map<string, number>,
): void {
  if (cells.length < 2) {
    errors.push({
      file,
      rule: 'route-table',
      message: `Route table row at line ${index + 1} needs task and reference columns`,
    })
    return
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

/** Ensure every reference file is routed exactly once from the route table. */
function validateReferenceRouting(
  referenceFiles: string[],
  routeCounts: Map<string, number>,
  file: string,
  errors: ValidationError[],
): void {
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
}

/** Validate the `## Route the task` table and return its row line indexes. */
function validateRouteTable(
  content: string,
  headings: Heading[],
  referenceFiles: string[],
  errors: ValidationError[],
  file: string,
): Set<number> {
  const routeHeading = headings.find((heading) => heading.level === 2 && heading.text === 'Route the task')
  const tableLines = new Set<number>()
  if (!routeHeading) return tableLines
  const nextHeading = headings.find((heading) => heading.lineIndex > routeHeading.lineIndex && heading.level <= 2)
  const lines = content.split(/\r?\n/)
  const endLine = nextHeading ? nextHeading.lineIndex : lines.length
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
    validateRouteTableRow(cells, index, file, errors, routeCounts)
  }
  if (rowCount === 0) {
    errors.push({ file, rule: 'route-table', message: '"## Route the task" must contain a task-to-reference table' })
  }
  validateReferenceRouting(referenceFiles, routeCounts, file, errors)
  return tableLines
}

/** Reject SKILL.md files without a version gate or upgrade path cue. */
function validateUpgradePath(content: string, errors: ValidationError[]): void {
  if (!/upgrade|migrat|below|older|stay on|version gate|floor/i.test(content)) {
    errors.push({
      file: 'SKILL.md',
      rule: 'upgrade-path',
      message:
        'SKILL.md must document a version gate/upgrade path (for example below-gate guidance or migration notes)',
    })
  }
}

/** Check that every required level-2 section exists and return their indexes. */
function validateRequiredSectionPresence(h2Headings: Heading[], errors: ValidationError[]): number[] {
  const sectionIndexes: number[] = []
  for (const section of REQUIRED_SECTIONS) {
    const index = h2Headings.findIndex((heading) => heading.text === section)
    if (index === -1) {
      errors.push({ file: 'SKILL.md', rule: 'structure', message: `Missing required section "## ${section}"` })
      sectionIndexes.push(-1)
      continue
    }
    sectionIndexes.push(index)
  }
  return sectionIndexes
}

/** Check that present required sections appear in the contract order. */
function validateRequiredSectionOrder(sectionIndexes: number[], errors: ValidationError[]): void {
  const present = sectionIndexes.filter((index) => index >= 0)
  for (let index = 1; index < present.length; index += 1) {
    if (present[index] <= present[index - 1]) {
      errors.push({
        file: 'SKILL.md',
        rule: 'structure',
        message: `Required sections must appear in order: ${REQUIRED_SECTIONS.map((name) => `## ${name}`).join(', ')}`,
      })
      break
    }
  }
}

/** Require the Version line to appear before the first required section. */
function validateVersionPlacement(versionLine: number, h2Headings: Heading[], errors: ValidationError[]): void {
  const firstRequired = h2Headings.find((heading) => REQUIRED_SECTIONS.includes(heading.text))
  if (versionLine !== -1 && firstRequired && versionLine > firstRequired.lineIndex) {
    errors.push({
      file: 'SKILL.md',
      rule: 'structure',
      message: '"**Version:**" must appear before the first required section',
    })
  }
}

/** Reject empty bodies under required level-2 sections. */
function validateRequiredSectionsNotEmpty(content: string, h2Headings: Heading[], errors: ValidationError[]): void {
  const lines = content.split(/\r?\n/)
  for (const section of REQUIRED_SECTIONS) {
    const headingIndex = h2Headings.findIndex((heading) => heading.text === section)
    if (headingIndex === -1) continue
    const heading = h2Headings[headingIndex]
    const nextHeading = h2Headings.slice(headingIndex + 1).find((candidate) => candidate.level === 2)
    const endLine = nextHeading ? nextHeading.lineIndex : lines.length
    const body = lines.slice(heading.lineIndex + 1, endLine).join('\n')
    if (body.trim().length === 0) {
      errors.push({
        file: 'SKILL.md',
        rule: 'structure',
        message: `Required section "## ${section}" must not be empty`,
      })
    }
  }
}

/** Validate required sections, their order, placement, and non-empty bodies. */
function validateRequiredSections(
  content: string,
  headings: Heading[],
  versionLine: number,
  errors: ValidationError[],
): void {
  const h2Headings = headings.filter((heading) => heading.level === 2)
  // Run the checks in contract order so error output stays deterministic.
  const sectionIndexes = validateRequiredSectionPresence(h2Headings, errors)
  validateRequiredSectionOrder(sectionIndexes, errors)
  validateVersionPlacement(versionLine, h2Headings, errors)
  validateRequiredSectionsNotEmpty(content, h2Headings, errors)
}

/** List sorted reference filenames for a skill directory. */
function listReferenceFiles(skillDir: string): string[] {
  const referencesDir = path.join(skillDir, 'references')
  return fs.existsSync(referencesDir)
    ? fs
        .readdirSync(referencesDir)
        .filter((name) => name.endsWith('.md'))
        .sort()
    : []
}

/** Validate relative links in SKILL.md: in-bounds, existing, and route-table only. */
function validateSkillRelativeLinks(
  content: string,
  skillDir: string,
  routeTableLines: Set<number>,
  errors: ValidationError[],
): void {
  for (const { target, lineIndex } of extractRelativeLinkOccurrences(content)) {
    const cleanTarget = target.split('#')[0].split('?')[0]
    if (!cleanTarget) continue
    const resolved = path.resolve(skillDir, cleanTarget)
    const relative = path.relative(skillDir, resolved)
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      errors.push({
        file: 'SKILL.md',
        rule: 'link-boundary',
        message: `Relative link "${target}" leaves the skill directory`,
      })
      continue
    }
    if (!fs.existsSync(resolved)) {
      errors.push({ file: 'SKILL.md', rule: 'broken-link', message: `Relative link "${target}" does not resolve` })
      continue
    }
    if (!routeTableLines.has(lineIndex)) {
      errors.push({
        file: 'SKILL.md',
        rule: 'route-link',
        message: `Relative link "${target}" is allowed only in the "## Route the task" table (line ${lineIndex + 1})`,
      })
    }
  }
}

/** Validate SKILL.md structure, routing, and relative links. */
function validateSkillFile(
  skillDir: string,
  content: string,
  errors: ValidationError[],
  usage: BaselineUsage,
  fences: CodeFence[],
  headings: Heading[],
): void {
  const file = 'SKILL.md'
  validateSize(file, content, errors)
  validateCommonContent(file, content, errors, usage, fences, headings)

  const versionLine = content.split(/\r?\n/).findIndex((line) => /^\*\*Version:\*\*\s+\S/.test(line))
  if (versionLine === -1) {
    errors.push({ file, rule: 'structure', message: 'Missing "**Version:**" line' })
  }
  validateRequiredSections(content, headings, versionLine, errors)
  validateUpgradePath(content, errors)

  const referenceFiles = listReferenceFiles(skillDir)
  const routeTableLines = validateRouteTable(content, headings, referenceFiles, errors, file)
  validateSkillRelativeLinks(content, skillDir, routeTableLines, errors)
}

/** Validate reference title, version line, `Read this when`, and Sources placement. */
function validateReferenceStructure(
  file: string,
  content: string,
  lines: string[],
  h2Headings: Heading[],
  errors: ValidationError[],
): void {
  const firstContent = lines.find((line) => line.trim().length > 0) ?? ''
  if (!/^# \S/.test(firstContent.trim())) {
    errors.push({ file, rule: 'structure', message: 'Reference must start with a level-1 title' })
  }
  if (!/^\*\*Version:\*\*\s+\S/m.test(content)) {
    errors.push({ file, rule: 'structure', message: 'Missing "**Version:**" line' })
  }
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
}

/** Validate access dates and source URLs in a reference file. */
function validateReferenceSources(file: string, sourcesText: string, now: Date, errors: ValidationError[]): void {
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
}

/** Reject relative links inside reference files; only SKILL.md routes. */
function validateReferenceLinks(file: string, content: string, errors: ValidationError[]): void {
  for (const target of extractMarkdownLinks(content)) {
    if (isExternalOrAnchor(target)) continue
    errors.push({
      file,
      rule: 'reference-link',
      message: `References must not link to other files or skills ("${target}")`,
    })
  }
}

/** Validate one reference Markdown file. */
function validateReferenceFile(
  name: string,
  content: string,
  errors: ValidationError[],
  usage: BaselineUsage,
  fences: CodeFence[],
  headings: Heading[],
  now: Date,
): void {
  const file = `references/${name}`
  validateSize(file, content, errors)
  validateCommonContent(file, content, errors, usage, fences, headings)

  const lines = content.split(/\r?\n/)
  const h2Headings = headings.filter((heading) => heading.level === 2)
  validateReferenceStructure(file, content, lines, h2Headings, errors)
  const sourcesIndex = content.lastIndexOf('\n## Sources')
  const sourcesText = sourcesIndex === -1 ? '' : content.slice(sourcesIndex)
  validateReferenceSources(file, sourcesText, now, errors)
  validateReferenceLinks(file, content, errors)
}

/** Validate YAML frontmatter block and body non-emptiness in SKILL.md. */
function validateFrontmatterBlock(skillDir: string, content: string, errors: ValidationError[]): void {
  if (!content.startsWith('---')) {
    errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: 'Missing YAML frontmatter' })
    return
  }
  const endMatch = /\r?\n---\s*(?:\r?\n|$)/.exec(content.slice(3))
  if (!endMatch) {
    errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: 'Unterminated YAML frontmatter' })
    return
  }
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

/** Validate all Markdown references in one skill directory. */
function validateReferencesDir(skillDir: string, errors: ValidationError[], usage: BaselineUsage, now: Date): void {
  const referencesDir = path.join(skillDir, 'references')
  if (!fs.existsSync(referencesDir) || !fs.statSync(referencesDir).isDirectory()) return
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
      now,
    )
  }
}

/** Validate one skill directory: layout, frontmatter, SKILL.md, and references. */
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
  validateFrontmatterBlock(skillDir, content, errors)
  const { fences: skillFences, errors: skillFenceErrors } = extractCodeFences(content)
  for (const fenceError of skillFenceErrors) {
    errors.push({ file: 'SKILL.md', rule: fenceError.rule, message: fenceError.message })
  }
  const skillHeadings = extractHeadings(content)
  validateSkillFile(skillDir, content, errors, usage, skillFences, skillHeadings)
  validateReferencesDir(skillDir, errors, usage, options.now ?? new Date())
  validateStaleBaseline(usage, errors)
  return { dir: skillDir, errors }
}
