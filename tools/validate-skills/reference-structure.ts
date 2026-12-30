import type { Heading } from '../shared/markdown.ts'
import type { ValidationError } from './skill-contract.ts'

/** Validate reference title, version line, `Read this when`, and Sources placement. */
export function validateReferenceStructure(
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
