import fs from 'node:fs'
import path from 'node:path'
import type { CliStream } from '../shared/cli.ts'
import { listSkillDirs } from './manifest.ts'

export interface ParsedSkillCliArgs {
  paths: string[]
  requireAll: boolean
  isolation: boolean
  checkLinks: boolean
}

/** Parse flags and skill paths; return null after reporting an unknown flag. */
export function parseSkillCliArgs(argv: string[], stderr: CliStream): ParsedSkillCliArgs | null {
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

/** Resolve explicit skill paths, rejecting paths outside `skills/`. */
export function resolveSkillDirs(cwd: string, paths: string[], skillsRoot: string, stderr: CliStream): string[] | null {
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
