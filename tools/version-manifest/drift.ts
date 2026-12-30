import fs from 'node:fs'
import path from 'node:path'
import type { FrontendSkillsLock } from '../shared/version-manifest.ts'

/** Split Markdown table rows into trimmed cells, skipping header separators. */
function tableRows(text: string): string[][] {
  const rows: string[][] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line.startsWith('|') || !line.endsWith('|')) continue
    const cells = line
      .slice(1, -1)
      .split('|')
      .map((cell) => cell.trim())
    if (cells.every((cell) => /^:?-{3,}:?$/.test(cell))) continue
    rows.push(cells)
  }
  return rows
}

/** Extract the first stable exact version token from a version-matrix cell. */
function firstExactVersion(cell: string): string | null {
  return /\b\d+\.\d+\.\d+\b/.exec(cell)?.[0] ?? null
}

/** Parse backticked package rows from the version matrix tables. */
export function parseVersionMatrix(text: string): Map<string, string> {
  const parsed = new Map<string, string>()
  for (const cells of tableRows(text)) {
    if (cells.length < 2) continue
    const nameMatch = /^`([^`]+)`$/.exec(cells[0])
    if (!nameMatch) continue
    const version = firstExactVersion(cells[1])
    if (version !== null) parsed.set(nameMatch[1], version)
  }
  return parsed
}

/** Check version-matrix exact versions against the manifest. */
export function checkVersionMatrix(text: string, lock: FrontendSkillsLock): string[] {
  const parsed = parseVersionMatrix(text)
  const errors: string[] = []
  for (const pkg of lock.packages) {
    const current = parsed.get(pkg.name)
    if (current !== undefined && current !== pkg.verified) {
      errors.push(`${pkg.name}: version matrix says ${current}, manifest verified is ${pkg.verified}`)
    }
  }
  return errors
}

/** Parse authoring version-gate rows that contain X.Y.x compatibility lines. */
export function parseAuthoringVersionGates(text: string): Map<string, string[]> {
  const parsed = new Map<string, string[]>()
  for (const cells of tableRows(text)) {
    if (cells.length < 2) continue
    const skillMatch = /^`([^`]+)`$/.exec(cells[0])
    if (!skillMatch) continue
    const lines = cells[1].match(/\b\d+\.\d+\.x\b/g)
    if (lines !== null && lines.length > 0) parsed.set(skillMatch[1], [...new Set(lines)])
  }
  return parsed
}

/** Check authoring baseline lines against lines owned by packages for that skill. */
export function checkAuthoringVersionGates(text: string, lock: FrontendSkillsLock): string[] {
  const parsed = parseAuthoringVersionGates(text)
  const errors: string[] = []
  for (const [skill, lines] of parsed) {
    const allowed = new Set(lock.packages.filter((pkg) => pkg.skills.includes(skill)).map((pkg) => pkg.line))
    for (const line of lines) {
      if (!allowed.has(line)) {
        errors.push(`${skill}: authoring baseline line ${line} is not a manifest line for packages listing this skill`)
      }
    }
  }
  return errors
}

/** Check a skill's **Version:** line against manifest packages for that skill. */
export function checkSkillVersionLine(text: string, skill: string, lock: FrontendSkillsLock): string[] {
  const match = /^\*\*Version:\*\*[\s\S]*?(?=\n\s*\n|$)/m.exec(text)
  if (match === null) return [`${skill}: missing **Version:** line`]
  const versionLine = match[0].slice('**Version:**'.length).replace(/\s+/g, ' ')
  const verified = new Set(lock.packages.filter((pkg) => pkg.skills.includes(skill)).map((pkg) => pkg.verified))
  const errors: string[] = []
  for (const token of versionLine.match(/\b\d+\.\d+\.\d+\b/g) ?? []) {
    if (!verified.has(token)) {
      errors.push(`${skill}: skill version says ${token}, which is not a manifest verified version for this skill`)
    }
  }
  return errors
}

/** Read docs and skills from disk and return all manifest drift errors. */
export function validateDocDrift(root: string, lock: FrontendSkillsLock): string[] {
  const errors: string[] = []
  const checks: Array<{ file: string; run: (text: string) => string[] }> = [
    {
      file: 'docs/research/version-matrix.md',
      run: (text) => checkVersionMatrix(text, lock),
    },
    {
      file: 'docs/authoring.md',
      run: (text) => checkAuthoringVersionGates(text, lock),
    },
  ]
  for (const { file, run } of checks) {
    try {
      const text = fs.readFileSync(path.join(root, file), 'utf8')
      for (const error of run(text)) errors.push(`${file}: ${error}`)
    } catch (error) {
      errors.push(`${file}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  const skills = [...new Set(lock.packages.flatMap((pkg) => pkg.skills))].sort()
  for (const skill of skills) {
    const file = `skills/${skill}/SKILL.md`
    try {
      const text = fs.readFileSync(path.join(root, file), 'utf8')
      for (const error of checkSkillVersionLine(text, skill, lock)) errors.push(`${file}: ${error}`)
    } catch (error) {
      errors.push(`${file}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  return errors
}
