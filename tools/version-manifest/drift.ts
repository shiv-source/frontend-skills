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

/** Read the **Version:** line, including wrapped continuation lines to a blank line. */
function readVersionLine(text: string): string | null {
  const lines = text.split(/\r?\n/)
  const start = lines.findIndex((line) => line.trimStart().startsWith('**Version:**'))
  if (start === -1) return null
  const collected: string[] = []
  for (let index = start; index < lines.length; index += 1) {
    if (index > start && lines[index].trim() === '') break
    const content =
      index === start ? lines[index].slice(lines[index].indexOf('**Version:**') + '**Version:**'.length) : lines[index]
    collected.push(content)
  }
  return collected.join(' ').replace(/\s+/g, ' ')
}

/** Extract stable version tokens, ignoring a Node.js runtime floor mention. */
function versionTokens(versionLine: string): string[] {
  const withoutNodeFloor = versionLine.replace(/Node\.js\s*≥\s*\d+\.\d+\.\d+/g, '')
  return withoutNodeFloor.match(/\b\d+\.\d+\.\d+\b/g) ?? []
}

/** Check one Version line against manifest verified versions for that skill. */
function checkVersionLine(text: string, skill: string, lock: FrontendSkillsLock, label: string): string[] {
  const versionLine = readVersionLine(text)
  if (versionLine === null) return [`${skill}: missing **Version:** line`]
  const verified = new Set(lock.packages.filter((pkg) => pkg.skills.includes(skill)).map((pkg) => pkg.verified))
  const errors: string[] = []
  for (const token of versionTokens(versionLine)) {
    if (!verified.has(token)) {
      errors.push(`${skill}: ${label} says ${token}, which is not a manifest verified version for this skill`)
    }
  }
  return errors
}

/** Check a skill's **Version:** line against manifest packages for that skill. */
export function checkSkillVersionLine(text: string, skill: string, lock: FrontendSkillsLock): string[] {
  return checkVersionLine(text, skill, lock, 'skill version')
}

/** Check a reference file's **Version:** line against manifest packages for its skill. */
export function checkReferenceVersionLine(text: string, skill: string, lock: FrontendSkillsLock): string[] {
  return checkVersionLine(text, skill, lock, 'reference version')
}

/** List skill directory names not referenced by any manifest package entry. */
export function findMissingManifestSkills(skillNames: readonly string[], lock: FrontendSkillsLock): string[] {
  const mapped = new Set(lock.packages.flatMap((pkg) => pkg.skills))
  return skillNames.filter((skill) => !mapped.has(skill)).sort()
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

  const skillsRoot = path.join(root, 'skills')
  let skillDirs: string[] = []
  try {
    skillDirs = fs
      .readdirSync(skillsRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
  } catch (error) {
    errors.push(`skills: ${error instanceof Error ? error.message : String(error)}`)
  }
  for (const skill of findMissingManifestSkills(skillDirs, lock)) {
    errors.push(`skills/${skill}: not listed by any manifest package`)
  }

  for (const skill of skillDirs) {
    const skillFile = `skills/${skill}/SKILL.md`
    try {
      const text = fs.readFileSync(path.join(root, skillFile), 'utf8')
      for (const error of checkSkillVersionLine(text, skill, lock)) errors.push(`${skillFile}: ${error}`)
    } catch (error) {
      errors.push(`${skillFile}: ${error instanceof Error ? error.message : String(error)}`)
    }

    const referencesDir = path.join(skillsRoot, skill, 'references')
    let referenceNames: string[] = []
    try {
      referenceNames = fs
        .readdirSync(referencesDir)
        .filter((name) => name.endsWith('.md'))
        .sort()
    } catch {
      continue
    }
    for (const name of referenceNames) {
      const referenceFile = `skills/${skill}/references/${name}`
      try {
        const text = fs.readFileSync(path.join(referencesDir, name), 'utf8')
        for (const error of checkReferenceVersionLine(text, skill, lock)) errors.push(`${referenceFile}: ${error}`)
      } catch (error) {
        errors.push(`${referenceFile}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
  }
  return errors
}
