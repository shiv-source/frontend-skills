import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { TARGET_CHARS, collectSourceUrls, isValidIsoDate } from '../shared/skill-contract.ts'

/** Warning for a skill Markdown file above the soft character target. */
export interface BudgetTargetWarning {
  file: string
  chars: number
}

/** Build a repository-relative POSIX path for stable report output. */
function toPosixRelative(root: string, file: string): string {
  return path.relative(root, file).split(path.sep).join('/')
}

/** Collect sorted Markdown reference files for a skill directory. */
function referenceFilesFor(skillDir: string): string[] {
  const referencesDir = path.join(skillDir, 'references')
  if (!fs.existsSync(referencesDir)) return []
  return fs
    .readdirSync(referencesDir)
    .filter((entry) => entry.endsWith('.md'))
    .sort()
    .map((name) => path.join(referencesDir, name))
    .filter((fullPath) => fs.statSync(fullPath).isFile())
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

/** Freshness summary for Access dates across all reference files. */
export interface SourceFreshnessReport {
  references: number
  datedReferences: number
  oldest?: string
  newest?: string
  stale: number
}

/** Extract valid `Accessed YYYY-MM-DD` dates from a reference file body. */
function extractAccessDates(content: string): string[] {
  const index = content.lastIndexOf('\n## Sources')
  const sources = index === -1 ? '' : content.slice(index)
  return [...sources.matchAll(/\baccessed\s+(\d{4}-\d{2}-\d{2})/gi)].map((match) => match[1]).filter(isValidIsoDate)
}

/** Report how many references carry access dates and how many are stale. */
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
    for (const fullPath of referenceFilesFor(dir)) {
      references += 1
      const refDates = extractAccessDates(fs.readFileSync(fullPath, 'utf8'))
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

/** Result of the opt-in network source link check. */
export interface SourceLinkCheckResult {
  checked: number
  errors: string[]
  warnings: string[]
}

/** Run curl for URL status or body checks with the shared timeout settings. */
function checkUrlWithCurl(args: string[]): { status: number; body: string } {
  const result = spawnSync('curl', args, { encoding: 'utf8', timeout: 20_000, maxBuffer: 20 * 1024 * 1024 })
  return { status: result.status ?? 0, body: result.stdout ?? '' }
}

/** Collect unique source URLs referenced by all selected skills. */
function collectSkillSourceUrls(skillDirs: string[]): string[] {
  const urls = new Set<string>()
  for (const dir of skillDirs) {
    for (const fullPath of referenceFilesFor(dir)) {
      for (const url of collectSourceUrls(fs.readFileSync(fullPath, 'utf8'))) urls.add(url)
    }
  }
  return [...urls].sort()
}

/** Check one URL's status code and optional fragment anchor. */
function checkOneSourceUrl(rawUrl: string, errors: string[], warnings: string[]): number {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    errors.push(`${rawUrl}: invalid URL`)
    return 0
  }
  const response = spawnSync(
    'curl',
    ['-sS', '-L', '--max-time', '15', '-o', '/dev/null', '-w', '%{http_code}', rawUrl],
    { encoding: 'utf8', timeout: 20_000 },
  )
  const code = (response.stdout ?? '').trim()
  if (response.error || response.status !== 0 || !/^\d{3}$/.test(code)) {
    warnings.push(`${rawUrl}: transient network error (${response.error?.message ?? (code || 'no response')})`)
    return 1
  }
  const numeric = Number(code)
  if (numeric === 404 || numeric === 410) {
    errors.push(`${rawUrl}: HTTP ${numeric}`)
    return 1
  }
  if (numeric >= 400) {
    warnings.push(`${rawUrl}: HTTP ${numeric} (tolerated as transient/blocked)`)
    return 1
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
  return 1
}

/** Perform the opt-in network source check across selected skill references. */
export function checkSourceLinks(skillDirs: string[]): SourceLinkCheckResult {
  const errors: string[] = []
  const warnings: string[] = []
  let checked = 0
  for (const rawUrl of collectSkillSourceUrls(skillDirs)) {
    checked += checkOneSourceUrl(rawUrl, errors, warnings)
  }
  return { checked, errors, warnings }
}
