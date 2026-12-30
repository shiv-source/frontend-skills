import path from 'node:path'
import type { CliOptions } from '../shared/cli.ts'
import { loadBaseline, type ExampleBaseline } from '../shared/examples.ts'
import { parseSkillCliArgs, resolveSkillDirs } from './args.ts'
import { reportValidationErrors, validateDirectDirs, validateIsolatedDirs } from './execution.ts'
import { validateManifest } from './manifest.ts'
import { runLinkCheck, writeSkillReports } from './reporting.ts'

/** Execute the skill validator CLI and return its process exit code. */
export function runCli(argv: string[], options: CliOptions = {}): number {
  const cwd = options.cwd ?? process.cwd()
  const stdout = options.stdout ?? process.stdout
  const stderr = options.stderr ?? process.stderr
  const skillsRoot = path.resolve(cwd, 'skills')

  const parsed = parseSkillCliArgs(argv, stderr)
  if (!parsed) return 1

  let baseline: ExampleBaseline
  try {
    baseline = loadBaseline(cwd)
  } catch (error) {
    stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    return 1
  }

  const skillDirs = resolveSkillDirs(cwd, parsed.paths, skillsRoot, stderr)
  if (!skillDirs) return 1

  let failed = parsed.requireAll ? validateManifest(skillsRoot, stderr) : false
  const results = parsed.isolation ? validateIsolatedDirs(skillDirs, baseline) : validateDirectDirs(skillDirs, baseline)
  let errorCount = reportValidationErrors(results, cwd, stderr)
  if (errorCount > 0) failed = true

  writeSkillReports(cwd, skillDirs, stdout)
  if (parsed.checkLinks && !failed) {
    const linkResult = runLinkCheck(skillDirs, stdout, stderr)
    errorCount += linkResult.errorCount
    failed = failed || linkResult.failed
  }
  if (!failed) {
    stdout.write(`Validated ${skillDirs.length} skill(s): no issues\n`)
  } else {
    stdout.write(`Skill validation failed with ${errorCount} error(s)\n`)
  }
  return failed ? 1 : 0
}
