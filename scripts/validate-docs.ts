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

const TOP_LEVEL_FILES = ['README.md', 'CLAUDE.md', 'AGENTS.md', '.plan/PLAN.md']
const EXCLUDED_DIRS = new Set(['.agents', '.claude', '.plans', 'node_modules', '.git'])
const FENCE_RE = /^(\s*)(`{3,}|~{3,})(.*)$/
const LINK_RE = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g

function collectMarkdownFiles(root: string): string[] {
  const files: string[] = []
  for (const relative of TOP_LEVEL_FILES) {
    const full = path.join(root, relative)
    if (fs.existsSync(full) && fs.statSync(full).isFile()) files.push(full)
  }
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
      if (/^(?:https?:\/\/|mailto:|#)/i.test(target)) continue
      links.push(target)
    }
  }
  return links
}

export function validateDocs(root: string): DocsValidationResult {
  const errors: DocsValidationError[] = []
  const files = collectMarkdownFiles(root)
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8')
    for (const rawTarget of extractRelativeLinks(content)) {
      const cleanTarget = rawTarget.split('#')[0].split('?')[0]
      if (!cleanTarget) continue
      const resolved = path.resolve(path.dirname(file), cleanTarget)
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
