import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import { collectSourceUrls } from './skill-contract.ts'
import { referenceFilesFor } from './reference-files.ts'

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
export function collectSkillSourceUrls(skillDirs: string[]): string[] {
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
