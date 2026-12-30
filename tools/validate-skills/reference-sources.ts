import { extractMarkdownLinksWithText } from '../shared/markdown.ts'
import { isAllowedSourceLink, isPrimarySourceUrl, isValidIsoDate, type ValidationError } from './skill-contract.ts'

/** Validate access dates and source URLs in a reference file. */
export function validateReferenceSources(
  file: string,
  sourcesText: string,
  now: Date,
  errors: ValidationError[],
): void {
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
