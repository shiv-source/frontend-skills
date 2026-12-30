import fs from 'node:fs'
import path from 'node:path'
import type { FrontendSkillsLock } from '../shared/version-manifest.ts'

/** Split Markdown table rows under the named level-2 sections into trimmed cells. */
function tableRows(text: string, sections: ReadonlySet<string>): string[][] {
  const rows: string[][] = []
  let currentSection = ''
  for (const raw of text.split(/\r?\n/)) {
    if (raw.startsWith('## ')) {
      currentSection = raw.slice(3).trim()
      continue
    }
    if (!sections.has(currentSection)) continue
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

const VERSION_MATRIX_SECTIONS = new Set(['Runtime and framework baseline', 'Testing and quality tooling observed'])
const AUTHORING_VERSION_GATES_SECTION = new Set(['Version gates'])

/** Extract the first stable exact version token from a version-matrix cell. */
function firstExactVersion(cell: string): string | null {
  return /\b\d+\.\d+\.\d+\b/.exec(cell)?.[0] ?? null
}

/** Parse backticked package rows from the version matrix tables. */
export function parseVersionMatrix(text: string): Map<string, string> {
  const parsed = new Map<string, string>()
  for (const cells of tableRows(text, VERSION_MATRIX_SECTIONS)) {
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
  for (const cells of tableRows(text, AUTHORING_VERSION_GATES_SECTION)) {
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
  const lines = text.split(/\r?\n/)
  const start = lines.findIndex((line) => line.trimStart().startsWith('**Version:**'))
  if (start === -1) return [`${skill}: missing **Version:** line`]
  const collected: string[] = []
  for (let index = start; index < lines.length; index += 1) {
    if (index > start && lines[index].trim() === '') break
    const content =
      index === start ? lines[index].slice(lines[index].indexOf('**Version:**') + '**Version:**'.length) : lines[index]
    collected.push(content)
  }
  const versionLine = collected.join(' ').replace(/\s+/g, ' ')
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
