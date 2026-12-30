import type { CodeFence } from '../shared/markdown.ts'
import { extractMarkdownLinks, isExternalOrAnchor, type Heading } from './markdown.ts'
import type { ValidationError } from './skill-contract.ts'
import { validateCommonContent } from './content-rules.ts'
import { validateReferenceSources } from './reference-sources.ts'
import { validateReferenceStructure } from './reference-structure.ts'
import { validateSize } from './structure.ts'
import type { BaselineUsage } from './types.ts'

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
export function validateReferenceFile(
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
