import path from 'node:path'
import { discoverSkillReferences } from '../shared/skill-references.ts'

/** Build a repository-relative POSIX path for stable report output. */
export function toPosixRelative(root: string, file: string): string {
  return path.relative(root, file).split(path.sep).join('/')
}

/** Collect sorted absolute Markdown reference files for a skill directory. */
export function referenceFilesFor(skillDir: string): string[] {
  return discoverSkillReferences(skillDir).files.map((relativePath) => path.join(skillDir, ...relativePath.split('/')))
}
