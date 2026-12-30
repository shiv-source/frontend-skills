import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { type CliOptions, type CliStream } from '../shared/cli.ts'
import { loadBaseline, type ExampleBaseline } from '../shared/examples.ts'
import { SKILL_MANIFEST, TARGET_CHARS } from '../shared/skill-contract.ts'
import { checkSourceLinks, collectBudgetTargetWarnings, collectSourceFreshness } from './skill-reports.ts'
import { validateSkillDir, type SkillValidationResult } from './skill-validation.ts'

interface ParsedSkillCliArgs {
  paths: string[]
  requireAll: boolean
  isolation: boolean
  checkLinks: boolean
}

/** Parse flags and skill paths; return null after reporting an unknown flag. */
function parseSkillCliArgs(argv: string[], stderr: CliStream): ParsedSkillCliArgs | null {
  const parsed: ParsedSkillCliArgs = { paths: [], requireAll: false, isolation: false, checkLinks: false }
  for (const arg of argv) {
    if (arg === '--require-all') parsed.requireAll = true
    else if (arg === '--isolation') parsed.isolation = true
    else if (arg === '--check-links') parsed.checkLinks = true
    else if (arg.startsWith('-')) {
      stderr.write(`Unknown flag: ${arg}\n`)
      return null
    } else parsed.paths.push(arg)
  }
  return parsed
}

/** List non-hidden skill directories under `skills/` in sorted order. */
function listSkillDirs(skillsRoot: string): string[] {
  if (!fs.existsSync(skillsRoot)) return []
  return fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => path.join(skillsRoot, entry.name))
    .sort()
}

/** Resolve explicit skill paths, rejecting paths outside `skills/`. */
function resolveSkillDirs(cwd: string, paths: string[], skillsRoot: string, stderr: CliStream): string[] | null {
  if (paths.length === 0) return listSkillDirs(skillsRoot)
  const skillDirs: string[] = []
  for (const rawPath of paths) {
    const resolved = path.resolve(cwd, rawPath)
    const relative = path.relative(skillsRoot, resolved)
    if (relative.startsWith('..') || path.isAbsolute(relative) || relative === '') {
      stderr.write(`Path must be inside skills/: ${rawPath}\n`)
      return null
    }
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      stderr.write(`Missing skill path: ${rawPath}\n`)
      return null
    }
    skillDirs.push(resolved)
  }
  return skillDirs
}

/** Enforce the exact eight-skill manifest when `--require-all` is set. */
function validateManifest(skillsRoot: string, stderr: CliStream): boolean {
  let failed = false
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
  return failed
}

/** Copy a directory recursively for the isolation smoke check. */
function copyDir(src: string, dest: string): void {
  fs.cpSync(src, dest, { recursive: true })
}

/** Validate skills in place. */
function validateDirectDirs(skillDirs: string[], baseline: ExampleBaseline): SkillValidationResult[] {
  return skillDirs.map((dir) => validateSkillDir(dir, { baseline, skillPath: `skills/${path.basename(dir)}` }))
}

/** Validate isolated copies so sibling files cannot satisfy a skill. */
function validateIsolatedDirs(skillDirs: string[], baseline: ExampleBaseline): SkillValidationResult[] {
  const results: SkillValidationResult[] = []
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'validate-skills-isolation-'))
  try {
    for (const dir of skillDirs) {
      const copyPath = path.join(tempRoot, path.basename(dir))
      copyDir(dir, copyPath)
      results.push(validateSkillDir(copyPath, { baseline, skillPath: `skills/${path.basename(dir)}` }))
    }
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true })
  }
  return results
}

/** Write validation errors and return the total error count. */
function reportValidationErrors(results: SkillValidationResult[], cwd: string, stderr: CliStream): number {
  let errorCount = 0
  for (const result of results) {
    for (const error of result.errors) {
      const displayPath =
        error.file === '.' ? result.dir : path.join(path.relative(cwd, result.dir) || result.dir, error.file)
      stderr.write(`${displayPath}: [${error.rule}] ${error.message}\n`)
      errorCount += 1
    }
  }
  return errorCount
}

/** Emit non-failing budget target and source freshness summaries. */
function writeSkillReports(cwd: string, skillDirs: string[], stdout: CliStream): void {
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
function runLinkCheck(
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
