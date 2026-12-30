#!/usr/bin/env node
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { type CliOptions } from './lib/cli.ts'
import { loadBaseline, type ExampleBaseline } from './lib/examples.ts'
import { checkSourceLinks, collectBudgetTargetWarnings, collectSourceFreshness } from './lib/skill-reports.ts'
import { validateSkillDir, type SkillValidationResult } from './lib/skill-validation.ts'
import { SKILL_MANIFEST, TARGET_CHARS } from './lib/skill-contract.ts'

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
