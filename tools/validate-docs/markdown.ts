const FENCE_RE = /^(\s*)(`{3,}|~{3,})(.*)$/
const LINK_RE = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g

/** Remove inline code spans before scanning a line for Markdown links. */
function stripInlineCode(line: string): string {
  return line.replace(/`[^`]*`/g, '')
}

/** Extract relative inline link targets outside fenced code blocks. */
export function extractRelativeLinks(content: string): string[] {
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
    const cleaned = stripInlineCode(line)
    while ((match = LINK_RE.exec(cleaned)) !== null) {
      const target = match[1]
      if (/^(?:https?:\/\/|mailto:)/i.test(target)) continue
      links.push(target)
    }
  }
  return links
}

/** Convert heading text to the anchor slug used by the docs validator. */
export function headingSlug(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
}

/** Extract the first H1 heading text outside fenced code blocks, or null when absent. */
export function extractH1(content: string): string | null {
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
    const heading = /^#\s+(.+?)\s*$/.exec(line)
    if (heading) return heading[1]
  }
  return null
}

/** Collect unique heading anchors outside fenced code blocks. */
export function extractHeadingAnchors(content: string): string[] {
  const anchors: string[] = []
  const counts = new Map<string, number>()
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
    const heading = /^#{1,6}\s+(.*)$/.exec(line)
    if (!heading) continue
    const base = headingSlug(heading[1].trim())
    if (!base) continue
    const count = counts.get(base) ?? 0
    counts.set(base, count + 1)
    anchors.push(count === 0 ? base : `${base}-${count}`)
  }
  return anchors
}
