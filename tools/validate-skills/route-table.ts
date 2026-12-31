import { isExternalOrAnchor, LINK_RE, type Heading } from './markdown.ts'
import type { ValidationError } from './skill-contract.ts'

/** Parse one Markdown table row, skipping header separator rows. */
function parseTableCells(line: string): string[] | null {
  const trimmed = line.trim()
  if (!trimmed.startsWith('|')) return null
  const inner = trimmed.replace(/^\|/, '').replace(/\|$/, '')
  if (/^\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)*$/.test(inner)) return null
  return inner.split(/(?<!\\)\|/).map((cell) => cell.trim())
}

/** Extract all link targets from one table cell. */
function linksInCell(cell: string): string[] {
  const targets: string[] = []
  LINK_RE.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = LINK_RE.exec(cell)) !== null) targets.push(match[1])
  return targets
}

/** Validate one route-table row and count its valid reference links. */
function validateRouteTableRow(
  cells: string[],
  index: number,
  file: string,
  errors: ValidationError[],
  routeCounts: Map<string, number>,
  validEntries: ReadonlySet<string>,
): void {
  if (cells.length < 2) {
    errors.push({
      file,
      rule: 'route-table',
      message: `Route table row at line ${index + 1} needs task and reference columns`,
    })
    return
  }
  if (cells[0].length === 0 || !/[\p{L}\p{N}]/u.test(cells[0])) {
    errors.push({ file, rule: 'route-table', message: `Route table row at line ${index + 1} is missing task text` })
  }
  const targets = cells.flatMap(linksInCell)
  if (targets.length < 1 || targets.length > 2) {
    errors.push({
      file,
      rule: 'route-table',
      message: `Route table row at line ${index + 1} must contain one or two reference links (found ${targets.length})`,
    })
  }
  for (const target of targets) {
    if (isExternalOrAnchor(target)) {
      errors.push({
        file,
        rule: 'route-link',
        message: `Route table row at line ${index + 1} must link to a reference file, not "${target}"`,
      })
      continue
    }
    const cleanTarget = target.split('#')[0].split('?')[0]
    if (!validEntries.has(cleanTarget)) {
      errors.push({
        file,
        rule: 'route-link',
        message: `Route table row at line ${index + 1} must link to a references/*.md entry or a <major>.<minor>-to-<major>.<minor>/index.md entry ("${target}")`,
      })
      continue
    }
    routeCounts.set(cleanTarget, (routeCounts.get(cleanTarget) ?? 0) + 1)
  }
}

/** Ensure every reference entry is routed exactly once from the route table. */
function validateReferenceRouting(
  referenceEntries: readonly string[],
  routeCounts: Map<string, number>,
  file: string,
  errors: ValidationError[],
): void {
  for (const expected of referenceEntries) {
    const count = routeCounts.get(expected) ?? 0
    if (count === 0) {
      errors.push({
        file,
        rule: 'routing',
        message: `Reference "${expected}" is not routed from the "## Route the task" table`,
      })
    } else if (count > 1) {
      errors.push({
        file,
        rule: 'routing',
        message: `Reference "${expected}" is routed ${count} times; route each reference exactly once`,
      })
    }
  }
}

/** Validate the `## Route the task` table and return its row line indexes. */
export function validateRouteTable(
  content: string,
  headings: Heading[],
  referenceEntries: readonly string[],
  errors: ValidationError[],
  file: string,
): Set<number> {
  const routeHeading = headings.find((heading) => heading.level === 2 && heading.text === 'Route the task')
  const tableLines = new Set<number>()
  if (!routeHeading) return tableLines
  const nextHeading = headings.find((heading) => heading.lineIndex > routeHeading.lineIndex && heading.level <= 2)
  const lines = content.split(/\r?\n/)
  const endLine = nextHeading ? nextHeading.lineIndex : lines.length
  const routeCounts = new Map<string, number>()
  const validEntries = new Set(referenceEntries)
  let sawHeader = false
  let rowCount = 0

  for (let index = routeHeading.lineIndex + 1; index < endLine; index += 1) {
    const cells = parseTableCells(lines[index])
    if (!cells) continue
    if (!sawHeader) {
      sawHeader = true
      continue
    }
    rowCount += 1
    tableLines.add(index)
    validateRouteTableRow(cells, index, file, errors, routeCounts, validEntries)
  }
  if (rowCount === 0) {
    errors.push({ file, rule: 'route-table', message: '"## Route the task" must contain a task-to-reference table' })
  }
  validateReferenceRouting(referenceEntries, routeCounts, file, errors)
  return tableLines
}
