import type { CodeFence } from '../shared/markdown.ts'
import type { ValidationError } from './skill-contract.ts'

/** Safety patterns forbidden in ordinary TypeScript fences. */
const TS_SAFETY_CHECKS: ReadonlyArray<[RegExp, string]> = [
  [/:\s*any\b/, 'TypeScript fence uses ": any"'],
  [/\bas\s+any\b/, 'TypeScript fence uses "as any"'],
  [/<any>/, 'TypeScript fence uses "<any>"'],
  [/@ts-ignore\b/, 'TypeScript fence uses "@ts-ignore"'],
  [/@ts-expect-error\b/, 'TypeScript fence uses "@ts-expect-error"'],
]

/** Check that `'use server'` modules only export async functions or types. */
function validateUseServerExports(file: string, fence: CodeFence, errors: ValidationError[]): void {
  const isUseServer = fence.body.some((line) => /^\s*['"]use server['"]\s*;?\s*$/.test(line))
  if (!isUseServer) return
  for (const [index, line] of fence.body.entries()) {
    if (!/^\s*export\b/.test(line)) continue
    if (/^\s*export\s+(?:type|interface|async\s+function)\b/.test(line)) continue
    errors.push({
      file,
      rule: 'use-server-safety',
      message: `'use server' module exports a non-async value at line ${fence.startLine + index + 1}`,
    })
  }
}

/** Validate TypeScript safety rules across all non-exempt fences. */
export function validateTypeScriptFences(file: string, fences: CodeFence[]): ValidationError[] {
  const errors: ValidationError[] = []
  for (const fence of fences) {
    const tokens = fence.info.split(/\s+/)
    const language = (tokens[0] ?? '').toLowerCase()
    if (!['ts', 'tsx', 'typescript'].includes(language)) continue
    if (/anti-pattern|migration/i.test(fence.info)) continue
    const body = fence.body.join('\n')
    for (const [pattern, message] of TS_SAFETY_CHECKS) {
      if (pattern.test(body)) {
        errors.push({ file, rule: 'typescript-safety', message: `${message} at line ${fence.startLine}` })
      }
    }
    validateUseServerExports(file, fence, errors)
  }
  return errors
}
