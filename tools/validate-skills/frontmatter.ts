import path from 'node:path'
import { ALLOWED_FRONTMATTER_KEYS, MAX_COMPATIBILITY, MAX_DESCRIPTION, type ValidationError } from './skill-contract.ts'

/** Reject unknown top-level frontmatter keys. */
function validateFrontmatterKeys(data: Record<string, unknown>, errors: ValidationError[]): void {
  for (const key of Object.keys(data)) {
    if (!ALLOWED_FRONTMATTER_KEYS.has(key)) {
      errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: `Unknown frontmatter key "${key}"` })
    }
  }
}

/** Validate the required name field and its directory match. */
function validateFrontmatterName(skillDir: string, data: Record<string, unknown>, errors: ValidationError[]): void {
  const expectedName = path.basename(skillDir)
  if (typeof data.name !== 'string' || data.name.length === 0) {
    errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: 'Missing required "name"' })
    return
  }
  if (data.name.length > 64) {
    errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: '"name" must be at most 64 characters' })
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.name)) {
    errors.push({
      file: 'SKILL.md',
      rule: 'frontmatter',
      message: '"name" must be lowercase letters, digits, and single hyphens',
    })
  }
  if (data.name !== expectedName) {
    errors.push({
      file: 'SKILL.md',
      rule: 'frontmatter',
      message: `"name" (${data.name}) must equal directory name (${expectedName})`,
    })
  }
}

/** Validate the required description field, `Use when` prefix, and triggers. */
function validateFrontmatterDescription(data: Record<string, unknown>, errors: ValidationError[]): void {
  if (typeof data.description !== 'string' || data.description.length === 0) {
    errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: 'Missing required "description"' })
    return
  }
  if (data.description.length > MAX_DESCRIPTION) {
    errors.push({
      file: 'SKILL.md',
      rule: 'frontmatter',
      message: `"description" must be at most ${MAX_DESCRIPTION} characters`,
    })
  }
  if (!/^Use when(?:\s|$)/.test(data.description)) {
    errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: '"description" must start with "Use when"' })
    return
  }
  const triggers = data.description.replace(/^Use when\s*/i, '').trim()
  const triggerWords = triggers.split(/\s+/).filter((word) => /[A-Za-z0-9]/.test(word))
  if (triggers.length < 10 || triggerWords.length < 2) {
    errors.push({
      file: 'SKILL.md',
      rule: 'frontmatter',
      message: '"description" must name concrete trigger keywords after "Use when"',
    })
  }
}

/** Validate optional frontmatter fields and their allowed value shapes. */
function validateFrontmatterOptionalFields(data: Record<string, unknown>, errors: ValidationError[]): void {
  if (data.license !== undefined && typeof data.license !== 'string') {
    errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: '"license" must be a string' })
  }
  if (data.compatibility !== undefined) {
    if (typeof data.compatibility !== 'string' || data.compatibility.length > MAX_COMPATIBILITY) {
      errors.push({
        file: 'SKILL.md',
        rule: 'frontmatter',
        message: `"compatibility" must be a string of at most ${MAX_COMPATIBILITY} characters`,
      })
    }
  }
  if (data.metadata !== undefined) {
    const metadata = data.metadata
    const valid =
      typeof metadata === 'object' &&
      metadata !== null &&
      !Array.isArray(metadata) &&
      Object.values(metadata).every((value) => typeof value === 'string')
    if (!valid) {
      errors.push({ file: 'SKILL.md', rule: 'frontmatter', message: '"metadata" must be a string-to-string map' })
    }
  }
  if (data['allowed-tools'] !== undefined) {
    const value = data['allowed-tools']
    const values: unknown[] = Array.isArray(value) ? value : [value]
    const valid =
      typeof value === 'string' || (Array.isArray(value) && values.every((item) => typeof item === 'string'))
    if (!valid) {
      errors.push({
        file: 'SKILL.md',
        rule: 'frontmatter',
        message: '"allowed-tools" must be a string or list of strings',
      })
    }
  }
}

/** Validate every frontmatter field allowed by the skill contract. */
export function validateFrontmatter(skillDir: string, data: Record<string, unknown>, errors: ValidationError[]): void {
  validateFrontmatterKeys(data, errors)
  validateFrontmatterName(skillDir, data, errors)
  validateFrontmatterDescription(data, errors)
  validateFrontmatterOptionalFields(data, errors)
}
