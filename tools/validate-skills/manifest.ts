import fs from 'node:fs'
import path from 'node:path'
import type { CliStream } from '../shared/cli.ts'
import { SKILL_MANIFEST } from './skill-contract.ts'

/** List non-hidden skill directories under `skills/` in sorted order. */
export function listSkillDirs(skillsRoot: string): string[] {
  if (!fs.existsSync(skillsRoot)) return []
  return fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => path.join(skillsRoot, entry.name))
    .sort()
}

/** Enforce the exact eight-skill manifest when `--require-all` is set. */
export function validateManifest(skillsRoot: string, stderr: CliStream): boolean {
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
