import { parseDocument } from 'yaml'
import { isJsonObject } from '../shared/json.ts'
import { FENCE_RE } from '../shared/markdown.ts'

/** Result of parsing YAML frontmatter, including recoverable parse errors. */
export interface ParsedFrontmatter {
  data: Record<string, unknown>
  errors: string[]
}

/** A Markdown link together with the visible text used for source labeling. */
export interface MarkdownLink {
  text: string
  target: string
}

/** A heading with the zero-based line index where it appears. */
export interface Heading {
  level: number
  text: string
  lineIndex: number
}

/** Matches a Markdown inline link target while skipping link titles. */
export const LINK_RE = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g

const LINK_WITH_TEXT_RE = /\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g

/**
 * Parse YAML frontmatter into a plain record. Invalid YAML is returned as
 * messages so callers can report it as validation output instead of throwing.
 */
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
  if (!isJsonObject(value)) {
    errors.push('Frontmatter must be a YAML mapping')
    return { data: {}, errors }
  }
  return { data: value, errors }
}

/** Extract every inline Markdown link target and its link text. */
export function extractMarkdownLinksWithText(content: string): MarkdownLink[] {
  const links: MarkdownLink[] = []
  LINK_WITH_TEXT_RE.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = LINK_WITH_TEXT_RE.exec(content)) !== null) {
    links.push({ text: match[1], target: match[2] })
  }
  return links
}

/**
 * Extract inline link targets outside fenced code blocks. This intentionally
 * keeps the same lenient closing-fence rule as the original validator.
 */
export function extractMarkdownLinks(content: string): string[] {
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
    const cleaned = stripInlineCode(line)
    LINK_RE.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = LINK_RE.exec(cleaned)) !== null) {
      links.push(match[1])
    }
  }
  return links
}

/** Collect ATX headings outside fenced code blocks. */
export function extractHeadings(content: string): Heading[] {
  const headings: Heading[] = []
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

/** Remove inline code spans so links inside backticks are not treated as links. */
function stripInlineCode(line: string): string {
  let output = ''
  let index = 0
  while (index < line.length) {
    if (line[index] !== '`') {
      output += line[index]
      index += 1
      continue
    }

    let openingLength = 1
    while (line[index + openingLength] === '`') openingLength += 1

    let search = index + openingLength
    let closing = -1
    while (search < line.length) {
      if (line[search] !== '`') {
        search += 1
        continue
      }
      let runLength = 1
      while (line[search + runLength] === '`') runLength += 1
      if (runLength === openingLength) {
        closing = search
        break
      }
      search += runLength
    }

    if (closing === -1) {
      output += line.slice(index)
      break
    }
    index = closing + openingLength
  }
  return output
}

/** True for external URLs, mailto links, and same-document anchors. */
export function isExternalOrAnchor(target: string): boolean {
  return /^(?:https?:\/\/|mailto:|#)/i.test(target)
}

/**
 * Find relative links outside code fences with their zero-based line numbers.
 * External URLs and anchors are excluded so callers can check in-skill paths.
 */
export function extractRelativeLinkOccurrences(content: string): Array<{ target: string; lineIndex: number }> {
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
