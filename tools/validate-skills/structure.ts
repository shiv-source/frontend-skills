import { parseFrontmatter, type Heading } from '../shared/markdown.ts'
import { MAX_CHARS, MAX_LINES, REQUIRED_SECTIONS, type ValidationError } from './skill-contract.ts'
import { validateFrontmatter } from './frontmatter.ts'

/** Count lines without treating a trailing newline as an extra empty line. */
function countLines(content: string): number {
  if (content.length === 0) return 0
  const lines = content.split(/\r?\n/)
  return content.endsWith('\n') ? lines.length - 1 : lines.length
}

/** Enforce hard character and line caps on a skill Markdown file. */
export function validateSize(file: string, content: string, errors: ValidationError[]): void {
  if (content.length > MAX_CHARS) {
    errors.push({ file, rule: 'budget', message: `Exceeds ${MAX_CHARS} character cap (${content.length})` })
  }
  const lines = countLines(content)
  if (lines > MAX_LINES) {
    errors.push({ file, rule: 'budget', message: `Exceeds ${MAX_LINES} line cap (${lines})` })
  }
}

/** Reject SKILL.md files without a version gate or upgrade path cue. */
export function validateUpgradePath(content: string, errors: ValidationError[]): void {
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
export function validateRequiredSections(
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

/** Validate YAML frontmatter block and body non-emptiness in SKILL.md. */
export function validateFrontmatterBlock(skillDir: string, content: string, errors: ValidationError[]): void {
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
