import { FENCE_RE, type CodeFence } from '../shared/markdown.ts'
import { ASCII_DIAGRAM_RE, BOX_DRAWING_RE, type ValidationError } from './skill-contract.ts'

/** Strip HTML comments and inline code before checking ASCII-art heuristics. */
function stripHtmlCommentsAndInlineCode(line: string): string {
  return line.replace(/<!--[\s\S]*?-->/g, '').replace(/`[^`]*`/g, '')
}

/** True when a line contains box drawing or arrow-based ASCII art. */
function isAsciiDiagramLine(line: string): boolean {
  if (BOX_DRAWING_RE.test(line)) return true
  const cleaned = stripHtmlCommentsAndInlineCode(line)
  return ASCII_DIAGRAM_RE.test(cleaned)
}

/** Check non-Mermaid fenced blocks for ASCII-art diagram content. */
function validateFencedDiagramContent(
  file: string,
  fences: CodeFence[],
  fenceLineSet: Set<number>,
  errors: ValidationError[],
): void {
  for (const fence of fences) {
    const language = (fence.info.split(/\s+/)[0] ?? '').toLowerCase()
    if (language === 'mermaid') continue
    for (let index = 0; index < fence.body.length; index += 1) {
      const lineNumber = fence.startLine + index + 1
      fenceLineSet.add(lineNumber)
      if (isAsciiDiagramLine(fence.body[index])) {
        errors.push({
          file,
          rule: 'diagram',
          message: `ASCII-art diagram content in a "${language || 'fenced'}" fence at line ${lineNumber}; use a Mermaid fence instead`,
        })
      }
    }
  }
}

/** Check prose lines outside fences for ASCII-art diagram content. */
function validateProseDiagramContent(
  file: string,
  content: string,
  fenceLineSet: Set<number>,
  errors: ValidationError[],
): void {
  const lines = content.split(/\r?\n/)
  let inFence = false
  let fenceChar = ''
  let fenceLength = 0
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    const fenceMatch = FENCE_RE.exec(line)
    if (fenceMatch) {
      const marker = fenceMatch[2]
      if (!inFence) {
        inFence = true
        fenceChar = marker[0]
        fenceLength = marker.length
        continue
      }
      if (marker[0] === fenceChar && marker.length >= fenceLength && fenceMatch[3].trim() === '') {
        inFence = false
        continue
      }
    }
    if (inFence || fenceLineSet.has(index + 1)) continue
    if (isAsciiDiagramLine(line)) {
      errors.push({
        file,
        rule: 'diagram',
        message: `ASCII-art diagram content at line ${index + 1}; use a Mermaid fence instead`,
      })
    }
  }
}

/** Reject ASCII-art diagrams; Mermaid fences are the supported format. */
export function validateDiagramRules(
  file: string,
  content: string,
  fences: CodeFence[],
  errors: ValidationError[],
): void {
  const fenceLineSet = new Set<number>()
  validateFencedDiagramContent(file, fences, fenceLineSet, errors)
  validateProseDiagramContent(file, content, fenceLineSet, errors)
}
