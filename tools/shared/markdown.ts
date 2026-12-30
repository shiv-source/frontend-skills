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

/** Matches an opening or closing Markdown code-fence line. */
export const FENCE_RE = /^(\s*)(`{3,}|~{3,})(.*)$/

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
