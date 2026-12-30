#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export interface DocsValidationError {
  file: string
  rule: string
  message: string
}

export interface DocsValidationResult {
  files: string[]
  errors: DocsValidationError[]
}

export interface CliStream {
  write(chunk: string): unknown
}

export interface CliOptions {
  cwd?: string
  stdout?: CliStream
  stderr?: CliStream
}

const EXCLUDED_DIRS = new Set(['.agents', '.claude', '.plans', 'node_modules', '.git'])
const FENCE_RE = /^(\s*)(`{3,}|~{3,})(.*)$/
const LINK_RE = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g

function collectMarkdownFiles(root: string): string[] {
  const files: string[] = []
  // Discover every root-level Markdown document dynamically plus .plan/PLAN.md.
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

function stripInlineCode(line: string): string {
  return line.replace(/`[^`]*`/g, '')
}

export function extractRelativeLinks(content: string): string[] {
  const links: string[] = []
  const lines = content.split(/\r?\n/)
  let fence: { char: string; length: number } | null = null
  for (const line of lines) {
    const fenceMatch = FENCE_RE.exec(line)
    if (fenceMatch) {
      const marker = fenceMatch[2]
      if (!fence) {
        fence = { char: marker[0], length: marker.length }
        continue
      }
      if (marker[0] === fence.char && marker.length >= fence.length) {
        fence = null
        continue
      }
    }
    if (fence) continue
    LINK_RE.lastIndex = 0
    let match: RegExpExecArray | null
    const cleaned = stripInlineCode(line)
    while ((match = LINK_RE.exec(cleaned)) !== null) {
      const target = match[1]
      if (/^(?:https?:\/\/|mailto:)/i.test(target)) continue
      links.push(target)
    }
  }
  return links
}

export function headingSlug(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
}

export function extractHeadingAnchors(content: string): string[] {
  const anchors: string[] = []
  const counts = new Map<string, number>()
  const lines = content.split(/\r?\n/)
  let fence: { char: string; length: number } | null = null
  for (const line of lines) {
    const fenceMatch = FENCE_RE.exec(line)
    if (fenceMatch) {
      const marker = fenceMatch[2]
      if (!fence) {
        fence = { char: marker[0], length: marker.length }
        continue
      }
      if (marker[0] === fence.char && marker.length >= fence.length) {
        fence = null
        continue
      }
    }
    if (fence) continue
    const heading = /^#{1,6}\s+(.*)$/.exec(line)
    if (!heading) continue
    const base = headingSlug(heading[1].trim())
    if (!base) continue
    const count = counts.get(base) ?? 0
    counts.set(base, count + 1)
    anchors.push(count === 0 ? base : `${base}-${count}`)
  }
  return anchors
}

export function validateDocs(root: string): DocsValidationResult {
  const errors: DocsValidationError[] = []
  const files = collectMarkdownFiles(root)
  const anchorCache = new Map<string, Set<string>>()
  const anchorsFor = (file: string): Set<string> => {
    const cached = anchorCache.get(file)
    if (cached) return cached
    const anchors = new Set(extractHeadingAnchors(fs.readFileSync(file, 'utf8')))
    anchorCache.set(file, anchors)
    return anchors
  }
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8')
    for (const rawTarget of extractRelativeLinks(content)) {
      const [withoutQuery, rawFragment] = rawTarget.split('#')
      const cleanTarget = withoutQuery.split('?')[0]
      if (!cleanTarget && !rawFragment) continue
      const resolved = cleanTarget ? path.resolve(path.dirname(file), cleanTarget) : file
      const relative = path.relative(root, resolved)
      if (relative.startsWith('..') || path.isAbsolute(relative)) {
        errors.push({
          file: path.relative(root, file),
          rule: 'docs-link',
          message: `Relative link "${rawTarget}" leaves the repository`,
        })
        continue
      }
      if (!fs.existsSync(resolved)) {
        errors.push({
          file: path.relative(root, file),
          rule: 'docs-link',
          message: `Broken relative link "${rawTarget}"`,
        })
        continue
      }
      if (rawFragment && resolved.endsWith('.md')) {
        let fragment: string
        try {
          fragment = decodeURIComponent(rawFragment)
        } catch {
          fragment = rawFragment
        }
        if (!anchorsFor(resolved).has(fragment)) {
          errors.push({
            file: path.relative(root, file),
            rule: 'docs-anchor',
            message: `Broken anchor "#${fragment}" in link "${rawTarget}"`,
          })
        }
      }
    }
  }
  return { files, errors }
}

export function runCli(argv: string[], options: CliOptions = {}): number {
  const cwd = options.cwd ?? process.cwd()
  const stdout = options.stdout ?? process.stdout
  const stderr = options.stderr ?? process.stderr
  for (const arg of argv) {
    if (arg.startsWith('-')) {
      stderr.write(`Unknown flag: ${arg}\n`)
      return 1
    }
    stderr.write(`Unexpected argument: ${arg}\n`)
    return 1
  }
  const { files, errors } = validateDocs(cwd)
  if (errors.length > 0) {
    for (const error of errors) {
      stderr.write(`${error.file}: [${error.rule}] ${error.message}\n`)
    }
    stdout.write(`Documentation validation failed with ${errors.length} error(s) in ${files.length} file(s)\n`)
    return 1
  }
  stdout.write(`Validated ${files.length} documentation file(s): no issues\n`)
  return 0
}

const isEntryPoint =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href

if (isEntryPoint) {
  process.exitCode = runCli(process.argv.slice(2))
}
