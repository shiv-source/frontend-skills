import type { CliStream } from '../shared/cli.ts'
import { TARGET_CHARS } from './skill-contract.ts'
import { collectBudgetTargetWarnings } from './budget-report.ts'
import { collectSourceFreshness } from './freshness-report.ts'
import { checkSourceLinks } from './link-check.ts'

/** Emit non-failing budget target and source freshness summaries. */
export function writeSkillReports(cwd: string, skillDirs: string[], stdout: CliStream): void {
  for (const warning of collectBudgetTargetWarnings(cwd, skillDirs)) {
    stdout.write(`Budget target warning: ${warning.file} is ${warning.chars} chars (target <= ${TARGET_CHARS})\n`)
  }
  const freshness = collectSourceFreshness(skillDirs)
  if (freshness.datedReferences > 0) {
    stdout.write(
      `Freshness: ${freshness.datedReferences}/${freshness.references} reference(s) dated; oldest ${freshness.oldest}; newest ${freshness.newest}; ${freshness.stale} stale (>180 days)\n`,
    )
  }
}

/** Run the optional network link check and report its warnings and errors. */
export function runLinkCheck(
  skillDirs: string[],
  stdout: CliStream,
  stderr: CliStream,
): { errorCount: number; failed: boolean } {
  const links = checkSourceLinks(skillDirs)
  for (const warning of links.warnings) stderr.write(`Link check warning: ${warning}\n`)
  for (const error of links.errors) stderr.write(`Link check error: ${error}\n`)
  stdout.write(`Checked ${links.checked} source URL(s) in network mode\n`)
  return { errorCount: links.errors.length, failed: links.errors.length > 0 }
}
