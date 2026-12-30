import { parseDocument } from 'yaml'

/** A fenced code block discovered in a Markdown document. */
export interface CodeFence {
  char: string
  length: number
  info: string
  startLine: number
  body: string[]
}

/** A fence-level structural problem reported while scanning Markdown. */
export interface FenceError {
  rule: string
  message: string
}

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

/** Matches an opening or closing Markdown code-fence line. */
export const FENCE_RE = /^(\s*)(`{3,}|~{3,})(.*)$/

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
  if (typeof value !== 'object' || Array.isArray(value)) {
    errors.push('Frontmatter must be a YAML mapping')
    return { data: {}, errors }
  }
  return { data: value as Record<string, unknown>, errors }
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
    LINK_RE.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = LINK_RE.exec(line)) !== null) {
      links.push(match[1])
    }
  }
  return links
}

/**
 * Scan a document for fenced code blocks and report missing languages or
 * unclosed fences. Only an empty-info closing fence closes a block.
 */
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
  return line.replace(/`[^`]*`/g, '')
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
