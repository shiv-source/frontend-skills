import { FENCE_RE } from '../shared/markdown.ts'
import type { ValidationError } from './skill-contract.ts'

/** Marker rules that apply outside code fences. */
const PROSE_MARKER_RULES: ReadonlyArray<[RegExp, string]> = [
  [/\bTODO:/, 'Contains forbidden marker "TODO:"'],
  [/\bTBD\b/, 'Contains forbidden marker "TBD"'],
  [/\bFIXME\b/, 'Contains forbidden marker "FIXME"'],
  [/\[PLACEHOLDER\]/, 'Contains forbidden marker "[PLACEHOLDER]"'],
  [/\{\{\s*[A-Za-z_][A-Za-z0-9_.\-\s]*\s*\}\}/, 'Contains forbidden marker "{{...}}"'],
]

/** Marker rules that remain forbidden inside code fences. */
const CODE_MARKER_RULES: ReadonlyArray<[RegExp, string]> = [
  [/\[PLACEHOLDER\]/, 'Contains forbidden marker "[PLACEHOLDER]"'],
  [/\{\{\s*[A-Za-z_][A-Za-z0-9_.\-\s]*\s*\}\}/, 'Contains forbidden marker "{{...}}"'],
]

/** Find forbidden TODO/TBD/FIXME/placeholder markers, reporting each once. */
export function validateMarkerRules(file: string, content: string): ValidationError[] {
  const errors: ValidationError[] = []
  const lines = content.split(/\r?\n/)
  let fence: { char: string; length: number } | null = null
  const reported = new Set<string>()
  for (const line of lines) {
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
    const rules = fence ? CODE_MARKER_RULES : PROSE_MARKER_RULES
    for (const [pattern, message] of rules) {
      if (pattern.test(line) && !reported.has(message)) {
        errors.push({ file, rule: 'forbidden-marker', message })
        reported.add(message)
      }
    }
  }
  return errors
}
