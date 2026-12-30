import fs from 'node:fs'
import path from 'node:path'

const EXCLUDED_DIRS = new Set(['.agents', '.claude', '.plans', 'node_modules', '.git'])

/** Discover root-level Markdown, `.plan/PLAN.md`, and docs/ Markdown files. */
export function collectMarkdownFiles(root: string): string[] {
  const files: string[] = []
  if (fs.existsSync(root)) {
    for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.md')) files.push(path.join(root, entry.name))
    }
  }
  const planFile = path.join(root, '.plan', 'PLAN.md')
  if (fs.existsSync(planFile) && fs.statSync(planFile).isFile()) files.push(planFile)
  const docsDir = path.join(root, 'docs')
  const walk = (dir: string): void => {
    if (!fs.existsSync(dir)) return
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (EXCLUDED_DIRS.has(entry.name)) continue
        walk(path.join(dir, entry.name))
      } else if (entry.isFile() && entry.name.endsWith('.md')) {
        files.push(path.join(dir, entry.name))
      }
    }
  }
  walk(docsDir)
  return [...new Set(files)].sort()
}
