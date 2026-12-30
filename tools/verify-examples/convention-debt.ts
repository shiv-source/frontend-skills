import fs from 'node:fs'
import path from 'node:path'
import {
  DEPRECATED_API_PATTERNS,
  EXEMPT_FENCE_INFO_RE,
  SKIP_EXTRACTION_INFO_RE,
} from '../shared/example-conventions.ts'
import {
  extractExampleSegments,
  sha256Short,
  type BaselineDeprecatedEntry,
  type BaselineUnlabeledEntry,
} from '../shared/examples.ts'
import { extractCodeFences } from '../shared/markdown.ts'
import type { ConventionDebt } from './types.ts'

/** Record a single Markdown file's unlabeled and deprecated-API fences. */
function collectFileConventionDebt(
  fullPath: string,
  root: string,
  unlabeled: Map<string, BaselineUnlabeledEntry>,
  deprecated: Map<string, BaselineDeprecatedEntry>,
): void {
  const relFile = path.relative(root, fullPath).split(path.sep).join('/')
  const content = fs.readFileSync(fullPath, 'utf8')
  const { fences } = extractCodeFences(content)
  for (const fence of fences) {
    const contentHash = sha256Short(fence.body.join('\n'))
    const language = (fence.info.split(/\s+/)[0] ?? '').toLowerCase()
    if (
      ['ts', 'tsx', 'typescript'].includes(language) &&
      !SKIP_EXTRACTION_INFO_RE.test(fence.info) &&
      !extractExampleSegments(fence).labeled
    ) {
      unlabeled.set(`${relFile}|${contentHash}`, {
        file: relFile,
        line: fence.startLine,
        info: fence.info,
        hash: contentHash,
      })
    }
    if (!EXEMPT_FENCE_INFO_RE.test(fence.info)) {
      const body = fence.body.join('\n')
      for (const { id, pattern } of DEPRECATED_API_PATTERNS) {
        if (pattern.test(body)) {
          deprecated.set(`${relFile}|${id}|${contentHash}`, {
            file: relFile,
            line: fence.startLine,
            pattern: id,
            hash: contentHash,
          })
        }
      }
    }
  }
}

/** Walk every Markdown file under `skills/` and collect current convention debt. */
export function collectConventionDebt(root: string): ConventionDebt {
  const skillsRoot = path.join(root, 'skills')
  const unlabeled = new Map<string, BaselineUnlabeledEntry>()
  const deprecated = new Map<string, BaselineDeprecatedEntry>()
  const walk = (dir: string): string[] => {
    if (!fs.existsSync(dir)) return []
    const files: string[] = []
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) files.push(...walk(full))
      else if (entry.isFile() && entry.name.endsWith('.md')) files.push(full)
    }
    return files
  }
  for (const fullPath of walk(skillsRoot).sort()) {
    collectFileConventionDebt(fullPath, root, unlabeled, deprecated)
  }
  return {
    unlabeledFences: [...unlabeled.values()].sort(
      (a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.hash.localeCompare(b.hash),
    ),
    deprecatedApiFences: [...deprecated.values()].sort(
      (a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.pattern.localeCompare(b.pattern),
    ),
  }
}
