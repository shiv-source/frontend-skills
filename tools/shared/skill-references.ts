import fs from 'node:fs'
import path from 'node:path'

export type SkillReferenceEntryKind = 'flat' | 'set-index'

export interface SkillReferencePart {
  relativePath: string
  absolutePath: string
  fileName: string
}

export interface SkillReferenceEntry {
  relativePath: string
  absolutePath: string
  kind: SkillReferenceEntryKind
  setName?: string
  parts: SkillReferencePart[]
}

export interface SkillReferenceLayout {
  entries: SkillReferenceEntry[]
  files: string[]
  errors: Array<{ relativePath: string; message: string }>
}

interface TopLevelEntry {
  name: string
  fullPath: string
  kind: 'file' | 'directory' | 'other'
}

/** Return true for root-level reference set directory names such as 19.1-to-19.2. */
export function isReferenceSetName(name: string): boolean {
  return /^\d+\.\d+-to-\d+\.\d+$/.test(name)
}

function readTopLevelEntries(dir: string): TopLevelEntry[] {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .map((entry) => ({
      name: entry.name,
      fullPath: path.join(dir, entry.name),
      kind: entry.isDirectory() ? ('directory' as const) : entry.isFile() ? ('file' as const) : ('other' as const),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** Discover flat references and root-level reference sets for one skill directory. */
export function discoverSkillReferences(skillDir: string): SkillReferenceLayout {
  const entries: SkillReferenceEntry[] = []
  const files = new Set<string>()
  const errors: Array<{ relativePath: string; message: string }> = []

  if (!fs.existsSync(skillDir) || !fs.statSync(skillDir).isDirectory()) {
    return {
      entries,
      files: [],
      errors: [{ relativePath: '.', message: 'Skill directory does not exist' }],
    }
  }

  const topLevel = readTopLevelEntries(skillDir)

  for (const entry of topLevel) {
    if (entry.kind === 'file') {
      if (entry.name === 'SKILL.md') continue
      errors.push({ relativePath: entry.name, message: `Unexpected top-level file "${entry.name}"` })
      continue
    }
    if (entry.kind === 'other') {
      errors.push({ relativePath: entry.name, message: `Unexpected non-file entry "${entry.name}"` })
      continue
    }

    if (entry.name === 'references') {
      const children = fs
        .readdirSync(entry.fullPath, { withFileTypes: true })
        .sort((a, b) => a.name.localeCompare(b.name))
      for (const child of children) {
        if (child.isDirectory()) {
          const relativePath = `references/${child.name}`
          errors.push({
            relativePath,
            message: `Nested directories are not allowed under references/ ("${relativePath}")`,
          })
          continue
        }
        if (!child.isFile()) {
          errors.push({
            relativePath: `references/${child.name}`,
            message: `Non-file entry "${child.name}" is not allowed under references/`,
          })
          continue
        }
        if (!child.name.endsWith('.md')) continue
        const relativePath = `references/${child.name}`
        files.add(relativePath)
        entries.push({
          relativePath,
          absolutePath: path.join(entry.fullPath, child.name),
          kind: 'flat',
          parts: [],
        })
      }
      continue
    }

    if (!isReferenceSetName(entry.name)) {
      errors.push({
        relativePath: entry.name,
        message: `Unexpected top-level directory "${entry.name}"; expected references/ or a root-level reference set`,
      })
      continue
    }

    const setName = entry.name
    const children = fs
      .readdirSync(entry.fullPath, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))
    let hasIndex = false
    const partNames: string[] = []

    for (const child of children) {
      const relativePath = `${setName}/${child.name}`
      if (child.isDirectory()) {
        errors.push({
          relativePath,
          message: `Nested directories are not allowed in reference set "${setName}" ("${relativePath}")`,
        })
        continue
      }
      if (!child.isFile()) {
        errors.push({
          relativePath,
          message: `Non-file entry "${child.name}" is not allowed in reference set "${setName}"`,
        })
        continue
      }
      if (!child.name.endsWith('.md')) {
        errors.push({
          relativePath,
          message: `Non-Markdown file "${child.name}" is not allowed in reference set "${setName}"`,
        })
        continue
      }
      files.add(relativePath)
      if (child.name === 'index.md') {
        hasIndex = true
      } else {
        partNames.push(child.name)
      }
    }

    if (!hasIndex) {
      errors.push({ relativePath: setName, message: `Reference set "${setName}" is missing index.md` })
    }
    if (partNames.length === 0) {
      errors.push({
        relativePath: setName,
        message: `Reference set "${setName}" must contain at least one Markdown part`,
      })
    }
    if (!hasIndex || partNames.length === 0) continue

    const parts: SkillReferencePart[] = partNames
      .slice()
      .sort((a, b) => a.localeCompare(b))
      .map((fileName) => {
        const relativePath = `${setName}/${fileName}`
        return {
          relativePath,
          absolutePath: path.join(entry.fullPath, fileName),
          fileName,
        }
      })
      .sort((a, b) => a.relativePath.localeCompare(b.relativePath))

    entries.push({
      relativePath: `${setName}/index.md`,
      absolutePath: path.join(entry.fullPath, 'index.md'),
      kind: 'set-index',
      setName,
      parts,
    })
  }

  entries.sort((a, b) => a.relativePath.localeCompare(b.relativePath))
  errors.sort((a, b) => a.relativePath.localeCompare(b.relativePath) || a.message.localeCompare(b.message))

  return {
    entries,
    files: [...files].sort((a, b) => a.localeCompare(b)),
    errors,
  }
}
