import fs from 'node:fs'
import path from 'node:path'
import type { CodeFence } from '../shared/markdown.ts'
import { extractRelativeLinkOccurrences, type Heading } from './markdown.ts'
import type { ValidationError } from './skill-contract.ts'
import { validateCommonContent } from './content-rules.ts'
import { validateRouteTable } from './route-table.ts'
import { validateRequiredSections, validateSize, validateUpgradePath } from './structure.ts'
import type { BaselineUsage } from './types.ts'

/** List sorted reference filenames for a skill directory. */
function listReferenceFiles(skillDir: string): string[] {
  const referencesDir = path.join(skillDir, 'references')
  return fs.existsSync(referencesDir)
    ? fs
        .readdirSync(referencesDir)
        .filter((name) => name.endsWith('.md'))
        .sort()
    : []
}

/** Validate relative links in SKILL.md: in-bounds, existing, and route-table only. */
function validateSkillRelativeLinks(
  content: string,
  skillDir: string,
  routeTableLines: Set<number>,
  errors: ValidationError[],
): void {
  for (const { target, lineIndex } of extractRelativeLinkOccurrences(content)) {
    const cleanTarget = target.split('#')[0].split('?')[0]
    if (!cleanTarget) continue
    const resolved = path.resolve(skillDir, cleanTarget)
    const relative = path.relative(skillDir, resolved)
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      errors.push({
        file: 'SKILL.md',
        rule: 'link-boundary',
        message: `Relative link "${target}" leaves the skill directory`,
      })
      continue
    }
    if (!fs.existsSync(resolved)) {
      errors.push({ file: 'SKILL.md', rule: 'broken-link', message: `Relative link "${target}" does not resolve` })
      continue
    }
    if (!routeTableLines.has(lineIndex)) {
      errors.push({
        file: 'SKILL.md',
        rule: 'route-link',
        message: `Relative link "${target}" is allowed only in the "## Route the task" table (line ${lineIndex + 1})`,
      })
    }
  }
}

/** Validate SKILL.md structure, routing, and relative links. */
export function validateSkillFile(
  skillDir: string,
  content: string,
  errors: ValidationError[],
  usage: BaselineUsage,
  fences: CodeFence[],
  headings: Heading[],
): void {
  const file = 'SKILL.md'
  validateSize(file, content, errors)
  validateCommonContent(file, content, errors, usage, fences, headings)

  const versionLine = content.split(/\r?\n/).findIndex((line) => /^\*\*Version:\*\*\s+\S/.test(line))
  if (versionLine === -1) {
    errors.push({ file, rule: 'structure', message: 'Missing "**Version:**" line' })
  }
  validateRequiredSections(content, headings, versionLine, errors)
  validateUpgradePath(content, errors)

  const referenceFiles = listReferenceFiles(skillDir)
  const routeTableLines = validateRouteTable(content, headings, referenceFiles, errors, file)
  validateSkillRelativeLinks(content, skillDir, routeTableLines, errors)
}
