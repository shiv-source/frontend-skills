import type { Heading } from '../shared/markdown.ts'
import { GENERIC_HEADING_RE, type ValidationError } from './skill-contract.ts'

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
