import fs from 'node:fs'
import path from 'node:path'

/** Build a repository-relative POSIX path for stable report output. */
export function toPosixRelative(root: string, file: string): string {
  return path.relative(root, file).split(path.sep).join('/')
}

/** Collect sorted Markdown reference files for a skill directory. */
export function referenceFilesFor(skillDir: string): string[] {
  const referencesDir = path.join(skillDir, 'references')
  if (!fs.existsSync(referencesDir)) return []
  return fs
    .readdirSync(referencesDir)
    .filter((entry) => entry.endsWith('.md'))
    .sort()
    .map((name) => path.join(referencesDir, name))
    .filter((fullPath) => fs.statSync(fullPath).isFile())
}
