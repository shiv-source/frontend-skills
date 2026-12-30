import type { CodeFence } from '../shared/markdown.ts'
import type { Heading } from './markdown.ts'
import type { ValidationError } from './skill-contract.ts'
import { validateDiagramRules } from './diagram-rules.ts'
import { validateDeprecatedApis, validateExamplePaths } from './example-rules.ts'
import { validateGenericHeadings } from './heading-rules.ts'
import { validateMarkerRules } from './marker-rules.ts'
import type { BaselineUsage } from './types.ts'
import { validateTypeScriptFences } from './typescript-fences.ts'

/** Run all content-level checks shared by SKILL.md and reference files. */
export function validateCommonContent(
  file: string,
  content: string,
  errors: ValidationError[],
  usage: BaselineUsage,
  fences: CodeFence[],
  headings: Heading[],
): void {
  errors.push(...validateTypeScriptFences(file, fences))
  validateExamplePaths(file, fences, errors, usage)
  validateDeprecatedApis(file, fences, errors, usage)
  errors.push(...validateMarkerRules(file, content))
  validateDiagramRules(file, content, fences, errors)
  errors.push(...validateGenericHeadings(file, headings))
}
