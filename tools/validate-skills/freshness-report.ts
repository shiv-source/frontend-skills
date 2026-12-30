import fs from 'node:fs'
import { isValidIsoDate } from './skill-contract.ts'
import { referenceFilesFor } from './reference-files.ts'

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
