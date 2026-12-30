import fs from 'node:fs'
import path from 'node:path'
import { extractExampleSegments, isRunnableExampleFence } from '../shared/examples.ts'
import { extractCodeFences } from '../shared/markdown.ts'
import type { ExampleRecord } from './types.ts'

/** Recursively list Markdown files under a directory in sorted order. */
function walkMarkdownFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return []
  const files: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...walkMarkdownFiles(full))
    else if (entry.isFile() && entry.name.endsWith('.md')) files.push(full)
  }
  return files.sort()
}

/** Collect runnable labeled segments grouped by `skill:markdown-file`. */
export function collectRecords(root: string): Map<string, ExampleRecord[]> {
  const skillsRoot = path.join(root, 'skills')
  const bySkill = new Map<string, Map<string, ExampleRecord[]>>()
  for (const fullPath of walkMarkdownFiles(skillsRoot)) {
    const mdFile = path.relative(root, fullPath).split(path.sep).join('/')
    const parts = mdFile.split('/')
    const skill = parts[1]
    if (!skill) continue
    const content = fs.readFileSync(fullPath, 'utf8')
    const { fences } = extractCodeFences(content)
    const perFile = new Map<string, ExampleRecord[]>()
    for (const fence of fences) {
      if (!isRunnableExampleFence(fence.info)) continue
      const parsed = extractExampleSegments(fence)
      if (!parsed.labeled || parsed.segments.length === 0) continue
      for (const segment of parsed.segments) {
        perFile.set(mdFile, [
          ...(perFile.get(mdFile) ?? []),
          { mdFile, fenceLine: fence.startLine, info: fence.info, segment },
        ])
      }
    }
    if (perFile.size === 0) continue
    const skillMap = bySkill.get(skill) ?? new Map<string, ExampleRecord[]>()
    for (const [file, records] of perFile) skillMap.set(file, records)
    bySkill.set(skill, skillMap)
  }
  const result = new Map<string, ExampleRecord[]>()
  for (const [skill, fileMap] of bySkill) {
    for (const [file, records] of fileMap) result.set(`${skill}:${file}`, records)
  }
  return result
}
