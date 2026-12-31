import fs from 'node:fs'
import path from 'node:path'
import { Scalar, isScalar, parseDocument } from 'yaml'
import { extractH1 } from './markdown.ts'
import type { DocsValidationError } from './types.ts'

/** Allowed `status` frontmatter values for documentation under `docs/`. */
export const DocsStatus = {
  Normative: 'normative',
  Guide: 'guide',
  Draft: 'draft',
  Proposed: 'proposed',
  Approved: 'approved',
  Rejected: 'rejected',
  Superseded: 'superseded',
  Research: 'research',
} as const
export type DocsStatus = (typeof DocsStatus)[keyof typeof DocsStatus]

/** Lifecycle status enum for design records under `docs/design/`. */
export const DesignDocStatus = {
  Draft: DocsStatus.Draft,
  Proposed: DocsStatus.Proposed,
  Approved: DocsStatus.Approved,
  Rejected: DocsStatus.Rejected,
  Superseded: DocsStatus.Superseded,
} as const
export type DesignDocStatus = (typeof DesignDocStatus)[keyof typeof DesignDocStatus]

/** Documentation areas with distinct status rules. */
export const DocsArea = {
  Docs: 'docs',
  Design: 'design',
  Tools: 'tools',
  Research: 'research',
} as const
export type DocsArea = (typeof DocsArea)[keyof typeof DocsArea]

/** Status enum for each documentation directory area. */
export const DocsStatusByArea = {
  [DocsArea.Docs]: [DocsStatus.Normative, DocsStatus.Guide],
  [DocsArea.Design]: [
    DesignDocStatus.Draft,
    DesignDocStatus.Proposed,
    DesignDocStatus.Approved,
    DesignDocStatus.Rejected,
    DesignDocStatus.Superseded,
  ],
  [DocsArea.Tools]: [DocsStatus.Guide],
  [DocsArea.Research]: [DocsStatus.Research],
} as const satisfies Record<DocsArea, readonly DocsStatus[]>

/** Resolve the documentation area for a repo-relative Markdown path. */
export function docsAreaForFile(relativePath: string): DocsArea | null {
  const normalized = relativePath.replaceAll('\\', '/')
  if (!normalized.startsWith('docs/')) return null
  if (normalized.startsWith('docs/design/')) return DocsArea.Design
  if (normalized.startsWith('docs/tools/')) return DocsArea.Tools
  if (normalized.startsWith('docs/research/')) return DocsArea.Research
  return DocsArea.Docs
}

const FIXED_DOC_STATUSES: Readonly<Record<string, readonly DocsStatus[]>> = {
  'docs/authoring.md': [DocsStatus.Normative],
  'docs/skill-architecture.md': [DocsStatus.Normative],
  'docs/metadata.md': [DocsStatus.Normative],
  'docs/design/index.md': [DocsStatus.Guide],
}

/** Return the allowed status values for a repo-relative documentation path. */
export function allowedStatusesForFile(relativePath: string): readonly DocsStatus[] {
  const normalized = relativePath.replaceAll('\\', '/')
  const fixed = FIXED_DOC_STATUSES[normalized]
  if (fixed) return fixed
  const area = docsAreaForFile(normalized)
  return area ? DocsStatusByArea[area] : []
}

/** Frontmatter fields permitted on Markdown files under `docs/`. */
export const ALLOWED_DOC_FIELDS = new Set([
  'title',
  'description',
  'status',
  'verified',
  'updatedAt',
  'tags',
  'related',
  'target',
  'owner_of',
])

const REQUIRED_DOC_FIELDS = ['title', 'description', 'status', 'updatedAt', 'tags', 'related'] as const
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const TAG_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/

/** Shared tag vocabulary documented in `docs/metadata.md`. */
export const DOC_TAG_VOCABULARY = new Set([
  'architecture',
  'authoring',
  'conventions',
  'debugging',
  'design',
  'documentation',
  'examples',
  'frontmatter',
  'index',
  'links',
  'manifest',
  'markdown',
  'metadata',
  'migration',
  'navigation',
  'ownership',
  'recipes',
  'research',
  'skills',
  'sources',
  'tooling',
  'typescript',
  'validation',
  'versioning',
  'accessibility',
  'nextjs',
  'performance',
  'react',
  'redux',
  'rtk-query',
  'tailwind',
  'wcag',
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

function isQuotedDateField(document: ReturnType<typeof parseDocument>, field: string): boolean {
  const node = document.get(field, true)
  return isScalar(node) && (node.type === Scalar.QUOTE_SINGLE || node.type === Scalar.QUOTE_DOUBLE)
}

function extractFrontmatter(content: string): { yaml: string; body: string } | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(content)
  if (!match) return null
  return { yaml: match[1], body: content.slice(match[0].length) }
}

/** Validate YAML frontmatter for a repo-relative Markdown file under `docs/`. */
export function validateDocMetadata(relativePath: string, content: string, root: string): DocsValidationError[] {
  const normalized = relativePath.replaceAll('\\', '/')
  if (!normalized.startsWith('docs/')) return []
  const errors: DocsValidationError[] = []
  const fail = (message: string): void => {
    errors.push({ file: normalized, rule: 'docs-metadata', message })
  }

  const frontmatter = extractFrontmatter(content)
  if (!frontmatter) {
    fail('Missing YAML frontmatter block at the top of the file')
    return errors
  }

  const document = parseDocument(frontmatter.yaml, { uniqueKeys: true })
  if (document.errors.length > 0) {
    for (const error of document.errors) fail(`Invalid YAML frontmatter: ${error.message}`)
    return errors
  }
  const data: unknown = document.toJS()
  if (!isRecord(data)) {
    fail('Frontmatter must be a YAML mapping')
    return errors
  }

  for (const field of Object.keys(data)) {
    if (!ALLOWED_DOC_FIELDS.has(field)) fail(`Unknown frontmatter field "${field}"`)
  }
  for (const field of REQUIRED_DOC_FIELDS) {
    if (!(field in data)) fail(`Missing required frontmatter field "${field}"`)
  }

  if ('title' in data) {
    if (!isNonEmptyString(data.title)) fail('"title" must be a non-empty string')
    else {
      const h1 = extractH1(frontmatter.body)
      if (h1 === null) fail('Document is missing an H1 title')
      else if (h1.trim() !== data.title.trim()) fail(`"title" must match the H1 heading "${h1.trim()}"`)
    }
  }
  if ('description' in data && !isNonEmptyString(data.description)) {
    fail('"description" must be a non-empty string')
  }

  const area = docsAreaForFile(normalized)
  if ('status' in data) {
    const allowed = allowedStatusesForFile(normalized)
    if (typeof data.status !== 'string' || !allowed.includes(data.status as DocsStatus)) {
      fail(`"status" must be one of: ${allowed.join(', ')}`)
    }
  }
  for (const field of ['verified', 'updatedAt'] as const) {
    if (!(field in data)) continue
    if (!isValidIsoDate(data[field])) fail(`"${field}" must be an ISO YYYY-MM-DD date`)
    else if (!isQuotedDateField(document, field)) {
      fail(`"${field}" must be a quoted ISO YYYY-MM-DD string`)
    }
  }

  if ('tags' in data) {
    const tags = data.tags
    if (!Array.isArray(tags)) fail('"tags" must be a list')
    else {
      if (tags.length < 2 || tags.length > 4) fail('"tags" must contain two to four tags')
      const seen = new Set<string>()
      for (const tag of tags) {
        if (!isNonEmptyString(tag) || !TAG_PATTERN.test(tag)) {
          fail('Each tag must be a lowercase kebab-case string')
          continue
        }
        if (seen.has(tag)) fail(`Duplicate tag "${tag}"`)
        seen.add(tag)
        if (!DOC_TAG_VOCABULARY.has(tag)) fail(`Tag "${tag}" is not in the shared tag vocabulary`)
      }
    }
  }

  if ('related' in data) {
    const related = data.related
    if (!Array.isArray(related) || related.length === 0) {
      fail('"related" must be a non-empty list of repo-relative paths')
    } else {
      const rootDir = path.resolve(root)
      for (const entry of related) {
        if (!isNonEmptyString(entry) || path.isAbsolute(entry) || entry.split('/').includes('..')) {
          fail(`"related" entry must be a repo-root-relative path: ${String(entry)}`)
          continue
        }
        const resolved = path.resolve(rootDir, entry)
        const insideRoot = resolved === rootDir || resolved.startsWith(`${rootDir}${path.sep}`)
        if (!insideRoot || !fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
          fail(`"related" path does not exist: ${entry}`)
        }
      }
    }
  }

  for (const field of ['target', 'owner_of'] as const) {
    if (!(field in data)) continue
    if (area !== DocsArea.Research) fail(`"${field}" is only allowed in docs/research/`)
    if (!isNonEmptyString(data[field])) fail(`"${field}" must be a non-empty string`)
  }

  return errors
}
