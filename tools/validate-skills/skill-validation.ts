import fs from 'node:fs'
import path from 'node:path'
import { createEmptyBaseline } from '../shared/examples.ts'
import { extractCodeFences } from '../shared/markdown.ts'
import { extractHeadings } from './markdown.ts'
import type { ValidationError } from './skill-contract.ts'
import { validateStaleBaseline } from './baseline-rules.ts'
import { validateFrontmatterBlock } from './structure.ts'
import { validateReferenceFile } from './reference-file.ts'
import { validateSkillFile } from './skill-file.ts'
import type { BaselineUsage, SkillValidationResult, ValidateSkillOptions } from './types.ts'

/** Validate all Markdown references in one skill directory. */
function validateReferencesDir(skillDir: string, errors: ValidationError[], usage: BaselineUsage, now: Date): void {
  const referencesDir = path.join(skillDir, 'references')
  if (!fs.existsSync(referencesDir) || !fs.statSync(referencesDir).isDirectory()) return
  const entries = fs.readdirSync(referencesDir).sort()
  for (const name of entries) {
    const fullPath = path.join(referencesDir, name)
    if (!fs.statSync(fullPath).isFile() || !name.endsWith('.md')) continue
    const referenceContent = fs.readFileSync(fullPath, 'utf8')
    const { fences: referenceFences, errors: referenceFenceErrors } = extractCodeFences(referenceContent)
    for (const fenceError of referenceFenceErrors) {
      errors.push({ file: `references/${name}`, rule: fenceError.rule, message: fenceError.message })
    }
    validateReferenceFile(
      name,
      referenceContent,
      errors,
      usage,
      referenceFences,
      extractHeadings(referenceContent),
      now,
    )
  }
}

/** Validate one skill directory: layout, frontmatter, SKILL.md, and references. */
export function validateSkillDir(skillDir: string, options: ValidateSkillOptions = {}): SkillValidationResult {
  const errors: ValidationError[] = []
  const skillFile = path.join(skillDir, 'SKILL.md')
  if (!fs.existsSync(skillDir) || !fs.statSync(skillDir).isDirectory()) {
    return { dir: skillDir, errors: [{ file: '.', rule: 'layout', message: 'Skill directory does not exist' }] }
  }
  const usage: BaselineUsage = {
    skillPath: options.skillPath ?? `skills/${path.basename(skillDir)}`,
    baseline: options.baseline ?? createEmptyBaseline(),
    usedUnlabeled: new Set(),
    usedDeprecated: new Set(),
  }
  if (!fs.existsSync(skillFile)) {
    return { dir: skillDir, errors: [{ file: 'SKILL.md', rule: 'layout', message: 'Missing SKILL.md' }] }
  }
  const content = fs.readFileSync(skillFile, 'utf8')
  validateFrontmatterBlock(skillDir, content, errors)
  const { fences: skillFences, errors: skillFenceErrors } = extractCodeFences(content)
  for (const fenceError of skillFenceErrors) {
    errors.push({ file: 'SKILL.md', rule: fenceError.rule, message: fenceError.message })
  }
  const skillHeadings = extractHeadings(content)
  validateSkillFile(skillDir, content, errors, usage, skillFences, skillHeadings)
  validateReferencesDir(skillDir, errors, usage, options.now ?? new Date())
  validateStaleBaseline(usage, errors)
  return { dir: skillDir, errors }
}
