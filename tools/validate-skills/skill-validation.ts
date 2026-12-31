import fs from 'node:fs'
import path from 'node:path'
import { createEmptyBaseline } from '../shared/examples.ts'
import { extractCodeFences } from '../shared/markdown.ts'
import { discoverSkillReferences, type SkillReferenceLayout } from '../shared/skill-references.ts'
import { extractHeadings } from './markdown.ts'
import type { ValidationError } from './skill-contract.ts'
import { validateStaleBaseline } from './baseline-rules.ts'
import { validateFrontmatterBlock } from './structure.ts'
import { validateReferenceFile, type ReferenceFileDescriptor } from './reference-file.ts'
import { validateSkillFile } from './skill-file.ts'
import type { BaselineUsage, SkillValidationResult, ValidateSkillOptions } from './types.ts'

function validateReferenceContent(
  descriptor: ReferenceFileDescriptor,
  content: string,
  errors: ValidationError[],
  usage: BaselineUsage,
  now: Date,
): void {
  const { fences, errors: fenceErrors } = extractCodeFences(content)
  for (const fenceError of fenceErrors) {
    errors.push({ file: descriptor.relativePath, rule: fenceError.rule, message: fenceError.message })
  }
  validateReferenceFile(descriptor, content, errors, usage, fences, extractHeadings(content), now)
}

/** Validate all discovered flat references, set indexes, and set parts. */
function validateReferences(
  layout: SkillReferenceLayout,
  errors: ValidationError[],
  usage: BaselineUsage,
  now: Date,
): void {
  for (const entry of layout.entries) {
    if (entry.kind === 'flat') {
      const content = fs.readFileSync(entry.absolutePath, 'utf8')
      validateReferenceContent({ relativePath: entry.relativePath, role: 'flat' }, content, errors, usage, now)
      continue
    }
    const indexContent = fs.readFileSync(entry.absolutePath, 'utf8')
    validateReferenceContent(
      {
        relativePath: entry.relativePath,
        role: 'set-index',
        setParts: entry.parts.map((part) => part.relativePath),
      },
      indexContent,
      errors,
      usage,
      now,
    )
    for (const part of entry.parts) {
      const content = fs.readFileSync(part.absolutePath, 'utf8')
      validateReferenceContent({ relativePath: part.relativePath, role: 'set-part' }, content, errors, usage, now)
    }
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
  const layout = discoverSkillReferences(skillDir)
  for (const layoutError of layout.errors) {
    errors.push({ file: layoutError.relativePath, rule: 'layout', message: layoutError.message })
  }
  const content = fs.readFileSync(skillFile, 'utf8')
  validateFrontmatterBlock(skillDir, content, errors)
  const { fences: skillFences, errors: skillFenceErrors } = extractCodeFences(content)
  for (const fenceError of skillFenceErrors) {
    errors.push({ file: 'SKILL.md', rule: fenceError.rule, message: fenceError.message })
  }
  const skillHeadings = extractHeadings(content)
  validateSkillFile(
    skillDir,
    content,
    errors,
    usage,
    skillFences,
    skillHeadings,
    layout.entries.map((entry) => entry.relativePath),
  )
  validateReferences(layout, errors, usage, options.now ?? new Date())
  validateStaleBaseline(usage, errors)
  return { dir: skillDir, errors }
}
