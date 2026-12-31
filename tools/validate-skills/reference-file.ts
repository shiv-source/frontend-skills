import path from 'node:path'
import type { CodeFence } from '../shared/markdown.ts'
import { extractMarkdownLinks, isExternalOrAnchor, type Heading } from './markdown.ts'
import type { ValidationError } from './skill-contract.ts'
import { validateCommonContent } from './content-rules.ts'
import { validateReferenceSources } from './reference-sources.ts'
import { validateReferenceStructure } from './reference-structure.ts'
import { validateSize } from './structure.ts'
import type { BaselineUsage } from './types.ts'

export type ReferenceFileRole = 'flat' | 'set-index' | 'set-part'

export interface ReferenceFileDescriptor {
  relativePath: string
  role: ReferenceFileRole
  setParts?: readonly string[]
}

/** Reject relative links in flat references and set parts; only SKILL.md routes them. */
function validateNonIndexLinks(file: string, content: string, errors: ValidationError[]): void {
  for (const target of extractMarkdownLinks(content)) {
    if (isExternalOrAnchor(target)) continue
    errors.push({
      file,
      rule: 'reference-link',
      message: `References and set parts must not link to other files or skills ("${target}")`,
    })
  }
}

/** Validate a set index's links: bare links to own parts only, each exactly once. */
function validateSetIndexLinks(descriptor: ReferenceFileDescriptor, content: string, errors: ValidationError[]): void {
  const file = descriptor.relativePath
  const setDir = path.posix.dirname(file)
  const validParts = new Map<string, string>()
  for (const part of descriptor.setParts ?? []) {
    if (path.posix.dirname(part) !== setDir) continue
    validParts.set(path.posix.basename(part), part)
  }
  const counts = new Map<string, number>()

  for (const target of extractMarkdownLinks(content)) {
    if (isExternalOrAnchor(target)) continue
    if (target.includes('?') || target.includes('#') || target.includes('/') || target.startsWith('.')) {
      errors.push({
        file,
        rule: 'reference-link',
        message: `Set index link "${target}" must be a bare relative path to an own part`,
      })
      continue
    }
    if (!validParts.has(target)) {
      errors.push({
        file,
        rule: 'reference-link',
        message: `Set index link "${target}" does not target a part in this set`,
      })
      continue
    }
    counts.set(target, (counts.get(target) ?? 0) + 1)
  }

  for (const [fileName, partPath] of validParts) {
    const count = counts.get(fileName) ?? 0
    if (count === 0) {
      errors.push({
        file,
        rule: 'routing',
        message: `Set part "${partPath}" is not linked from the set index`,
      })
    } else if (count > 1) {
      errors.push({
        file,
        rule: 'routing',
        message: `Set part "${partPath}" is linked ${count} times; link each part exactly once`,
      })
    }
  }
}

/** Validate one reference Markdown file according to its role in a flat or set layout. */
export function validateReferenceFile(
  descriptor: ReferenceFileDescriptor,
  content: string,
  errors: ValidationError[],
  usage: BaselineUsage,
  fences: CodeFence[],
  headings: Heading[],
  now: Date,
): void {
  const file = descriptor.relativePath
  validateSize(file, content, errors)
  validateCommonContent(file, content, errors, usage, fences, headings)

  const lines = content.split(/\r?\n/)
  const h2Headings = headings.filter((heading) => heading.level === 2)
  validateReferenceStructure(file, content, lines, h2Headings, errors)
  const sourcesIndex = content.lastIndexOf('\n## Sources')
  const sourcesText = sourcesIndex === -1 ? '' : content.slice(sourcesIndex)
  validateReferenceSources(file, sourcesText, now, errors)
  if (descriptor.role === 'set-index') {
    validateSetIndexLinks(descriptor, content, errors)
  } else {
    validateNonIndexLinks(file, content, errors)
  }
}
