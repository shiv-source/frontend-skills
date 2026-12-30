import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { CliStream } from '../shared/cli.ts'
import type { ExampleBaseline } from '../shared/examples.ts'
import { validateSkillDir } from './skill-validation.ts'
import type { SkillValidationResult } from './types.ts'

/** Copy a directory recursively for the isolation smoke check. */
function copyDir(src: string, dest: string): void {
  fs.cpSync(src, dest, { recursive: true })
}

/** Validate skills in place. */
export function validateDirectDirs(skillDirs: string[], baseline: ExampleBaseline): SkillValidationResult[] {
  return skillDirs.map((dir) => validateSkillDir(dir, { baseline, skillPath: `skills/${path.basename(dir)}` }))
}

/** Validate isolated copies so sibling files cannot satisfy a skill. */
export function validateIsolatedDirs(skillDirs: string[], baseline: ExampleBaseline): SkillValidationResult[] {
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
export function reportValidationErrors(results: SkillValidationResult[], cwd: string, stderr: CliStream): number {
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
