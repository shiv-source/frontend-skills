#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadBaseline, type ExampleBaseline } from './lib/examples.ts'
import { validateSkillDir, type SkillValidationResult } from './lib/skill-validation.ts'
import { SKILL_MANIFEST, TARGET_CHARS, collectSourceUrls, isValidIsoDate } from './lib/skill-contract.ts'

export interface CliStream {
  write(chunk: string): unknown
}

export interface CliOptions {
  cwd?: string
  stdout?: CliStream
  stderr?: CliStream
}

function listSkillDirs(skillsRoot: string): string[] {
  if (!fs.existsSync(skillsRoot)) return []
  return fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => path.join(skillsRoot, entry.name))
    .sort()
}

function copyDir(src: string, dest: string): void {
  fs.cpSync(src, dest, { recursive: true })
}

export interface BudgetTargetWarning {
  file: string
  chars: number
}

export function collectBudgetTargetWarnings(cwd: string, skillDirs: string[]): BudgetTargetWarning[] {
  const warnings: BudgetTargetWarning[] = []
  for (const dir of skillDirs) {
    const skillFile = path.join(dir, 'SKILL.md')
    if (fs.existsSync(skillFile)) {
      const chars = fs.readFileSync(skillFile, 'utf8').length
      if (chars > TARGET_CHARS) {
        warnings.push({ file: path.relative(cwd, skillFile).split(path.sep).join('/'), chars })
      }
    }
    const referencesDir = path.join(dir, 'references')
    if (!fs.existsSync(referencesDir)) continue
    for (const name of fs
      .readdirSync(referencesDir)
      .filter((entry) => entry.endsWith('.md'))
      .sort()) {
      const full = path.join(referencesDir, name)
      if (!fs.statSync(full).isFile()) continue
      const chars = fs.readFileSync(full, 'utf8').length
      if (chars > TARGET_CHARS) {
        warnings.push({ file: path.relative(cwd, full).split(path.sep).join('/'), chars })
      }
    }
  }
  return warnings.sort((a, b) => b.chars - a.chars || a.file.localeCompare(b.file))
}

export interface SourceFreshnessReport {
  references: number
  datedReferences: number
  oldest?: string
  newest?: string
  stale: number
}

export function collectSourceFreshness(
  skillDirs: string[],
  now: Date = new Date(),
  maxAgeDays = 180,
): SourceFreshnessReport {
  const cutoff = new Date(now.getTime() - maxAgeDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const dates: string[] = []
  let references = 0
  let datedReferences = 0
  let stale = 0
  for (const dir of skillDirs) {
    const referencesDir = path.join(dir, 'references')
    if (!fs.existsSync(referencesDir)) continue
    for (const name of fs
      .readdirSync(referencesDir)
      .filter((entry) => entry.endsWith('.md'))
      .sort()) {
      const full = path.join(referencesDir, name)
      if (!fs.statSync(full).isFile()) continue
      references += 1
      const content = fs.readFileSync(full, 'utf8')
      const index = content.lastIndexOf('\n## Sources')
      const sources = index === -1 ? '' : content.slice(index)
      const refDates = [...sources.matchAll(/\baccessed\s+(\d{4}-\d{2}-\d{2})/gi)]
        .map((match) => match[1])
        .filter(isValidIsoDate)
      if (refDates.length === 0) continue
      datedReferences += 1
      dates.push(...refDates)
      const latest = refDates.sort()[refDates.length - 1]
      if (latest < cutoff) stale += 1
    }
  }
  dates.sort()
  return {
    references,
    datedReferences,
    oldest: dates[0],
    newest: dates[dates.length - 1],
    stale,
  }
}

export interface SourceLinkCheckResult {
  checked: number
  errors: string[]
  warnings: string[]
}

function checkUrlWithCurl(args: string[]): { status: number; body: string } {
  const result = spawnSync('curl', args, { encoding: 'utf8', timeout: 20_000, maxBuffer: 20 * 1024 * 1024 })
  return { status: result.status ?? 0, body: result.stdout ?? '' }
}

export function checkSourceLinks(skillDirs: string[]): SourceLinkCheckResult {
  const urls = new Set<string>()
  for (const dir of skillDirs) {
    const referencesDir = path.join(dir, 'references')
    if (!fs.existsSync(referencesDir)) continue
    for (const name of fs.readdirSync(referencesDir).filter((entry) => entry.endsWith('.md'))) {
      const full = path.join(referencesDir, name)
      if (!fs.statSync(full).isFile()) continue
      for (const url of collectSourceUrls(fs.readFileSync(full, 'utf8'))) urls.add(url)
    }
  }
  const errors: string[] = []
  const warnings: string[] = []
  let checked = 0
  for (const rawUrl of [...urls].sort()) {
    let parsed: URL
    try {
      parsed = new URL(rawUrl)
    } catch {
      errors.push(`${rawUrl}: invalid URL`)
      continue
    }
    checked += 1
    const response = spawnSync(
      'curl',
      ['-sS', '-L', '--max-time', '15', '-o', '/dev/null', '-w', '%{http_code}', rawUrl],
      { encoding: 'utf8', timeout: 20_000 },
    )
    const code = (response.stdout ?? '').trim()
    if (response.error || response.status !== 0 || !/^\d{3}$/.test(code)) {
      warnings.push(`${rawUrl}: transient network error (${response.error?.message ?? (code || 'no response')})`)
      continue
    }
    const numeric = Number(code)
    if (numeric === 404 || numeric === 410) {
      errors.push(`${rawUrl}: HTTP ${numeric}`)
      continue
    }
    if (numeric >= 400) {
      warnings.push(`${rawUrl}: HTTP ${numeric} (tolerated as transient/blocked)`)
      continue
    }
    if (parsed.hash.length > 1) {
      const fragment = decodeURIComponent(parsed.hash.slice(1))
      const body = checkUrlWithCurl(['-sS', '-L', '--max-time', '15', rawUrl]).body
      const escaped = fragment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const idPattern = new RegExp(`(?:id|name)=["']${escaped}["']`)
      if (!idPattern.test(body)) {
        warnings.push(`${rawUrl}: fragment "#${fragment}" not found in response`)
      }
    }
  }
  return { checked, errors, warnings }
}

export function runCli(argv: string[], options: CliOptions = {}): number {
  const cwd = options.cwd ?? process.cwd()
  const stdout = options.stdout ?? process.stdout
  const stderr = options.stderr ?? process.stderr
  const skillsRoot = path.resolve(cwd, 'skills')
  const paths: string[] = []
  let requireAll = false
  let isolation = false
  let checkLinks = false
  for (const arg of argv) {
    if (arg === '--require-all') {
      requireAll = true
    } else if (arg === '--isolation') {
      isolation = true
    } else if (arg === '--check-links') {
      checkLinks = true
    } else if (arg.startsWith('-')) {
      stderr.write(`Unknown flag: ${arg}\n`)
      return 1
    } else {
      paths.push(arg)
    }
  }

  let baseline: ExampleBaseline
  try {
    baseline = loadBaseline(cwd)
  } catch (error) {
    stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    return 1
  }

  let skillDirs: string[] = []
  if (paths.length > 0) {
    for (const rawPath of paths) {
      const resolved = path.resolve(cwd, rawPath)
      const relative = path.relative(skillsRoot, resolved)
      if (relative.startsWith('..') || path.isAbsolute(relative) || relative === '') {
        stderr.write(`Path must be inside skills/: ${rawPath}\n`)
        return 1
      }
      if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
        stderr.write(`Missing skill path: ${rawPath}\n`)
        return 1
      }
      skillDirs.push(resolved)
    }
  } else {
    skillDirs = listSkillDirs(skillsRoot)
  }

  let failed = false

  if (requireAll) {
    const existingNames = fs.existsSync(skillsRoot)
      ? fs
          .readdirSync(skillsRoot, { withFileTypes: true })
          .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
          .map((entry) => entry.name)
          .sort()
      : []
    for (const name of SKILL_MANIFEST) {
      if (!existingNames.includes(name)) {
        stderr.write(`skills/${name}: [manifest] Missing required skill directory\n`)
        failed = true
      }
    }
    for (const name of existingNames) {
      if (!SKILL_MANIFEST.includes(name)) {
        stderr.write(`skills/${name}: [manifest] Unexpected skill directory\n`)
        failed = true
      }
    }
  }

  const results: SkillValidationResult[] = []
  if (isolation) {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'validate-skills-isolation-'))
    try {
      for (const dir of skillDirs) {
        const copyPath = path.join(tempRoot, path.basename(dir))
        copyDir(dir, copyPath)
        results.push(
          validateSkillDir(copyPath, {
            baseline,
            skillPath: `skills/${path.basename(dir)}`,
          }),
        )
      }
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true })
    }
  } else {
    for (const dir of skillDirs) {
      results.push(
        validateSkillDir(dir, {
          baseline,
          skillPath: `skills/${path.basename(dir)}`,
        }),
      )
    }
  }

  let errorCount = 0
  for (const result of results) {
    for (const error of result.errors) {
      const displayPath =
        error.file === '.' ? result.dir : path.join(path.relative(cwd, result.dir) || result.dir, error.file)
      stderr.write(`${displayPath}: [${error.rule}] ${error.message}\n`)
      errorCount += 1
      failed = true
    }
  }

  for (const warning of collectBudgetTargetWarnings(cwd, skillDirs)) {
    stdout.write(`Budget target warning: ${warning.file} is ${warning.chars} chars (target <= ${TARGET_CHARS})\n`)
  }
  const freshness = collectSourceFreshness(skillDirs)
  if (freshness.datedReferences > 0) {
    stdout.write(
      `Freshness: ${freshness.datedReferences}/${freshness.references} reference(s) dated; oldest ${freshness.oldest}; newest ${freshness.newest}; ${freshness.stale} stale (>180 days)\n`,
    )
  }
  if (checkLinks && !failed) {
    const links = checkSourceLinks(skillDirs)
    for (const warning of links.warnings) stderr.write(`Link check warning: ${warning}\n`)
    for (const error of links.errors) {
      stderr.write(`Link check error: ${error}\n`)
      errorCount += 1
      failed = true
    }
    stdout.write(`Checked ${links.checked} source URL(s) in network mode\n`)
  }
  if (!failed) {
    stdout.write(`Validated ${skillDirs.length} skill(s): no issues\n`)
  } else {
    stdout.write(`Skill validation failed with ${errorCount} error(s)\n`)
  }
  return failed ? 1 : 0
}

const isEntryPoint =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href

if (isEntryPoint) {
  process.exitCode = runCli(process.argv.slice(2))
}
