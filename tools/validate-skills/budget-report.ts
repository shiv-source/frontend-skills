import fs from 'node:fs'
import path from 'node:path'
import { TARGET_CHARS } from './skill-contract.ts'
import { referenceFilesFor, toPosixRelative } from './reference-files.ts'

/** Warning for a skill Markdown file above the soft character target. */
export interface BudgetTargetWarning {
  file: string
  chars: number
}

/** Warn when SKILL.md or a reference exceeds the soft character target. */
export function collectBudgetTargetWarnings(cwd: string, skillDirs: string[]): BudgetTargetWarning[] {
  const warnings: BudgetTargetWarning[] = []
  for (const dir of skillDirs) {
    const skillFile = path.join(dir, 'SKILL.md')
    if (fs.existsSync(skillFile)) {
      const chars = fs.readFileSync(skillFile, 'utf8').length
      if (chars > TARGET_CHARS) warnings.push({ file: toPosixRelative(cwd, skillFile), chars })
    }
    for (const file of referenceFilesFor(dir)) {
      const chars = fs.readFileSync(file, 'utf8').length
      if (chars > TARGET_CHARS) warnings.push({ file: toPosixRelative(cwd, file), chars })
    }
  }
  return warnings.sort((a, b) => b.chars - a.chars || a.file.localeCompare(b.file))
}
