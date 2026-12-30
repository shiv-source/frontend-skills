import type { PackageUpdate, UpdateKind } from './analyze.ts'

export interface ExistingIssue {
  number: number
  state: 'open' | 'closed'
  body: string | null
}

export interface IssuePlan {
  marker: string
  title: string
  body: string
  labels: string[]
  updates: PackageUpdate[]
}

/** Hidden marker used to dedupe a tracked group/package and target version. */
export function issueMarker(key: string, version: string): string {
  return `<!-- version-watch:${key}@${version} -->`
}

/** Human-readable label for an update kind. */
function kindLabel(kind: UpdateKind): string {
  return kind === 'in-line' ? 'in-line update (within the tracked line)' : 'new-line update (newer line or major)'
}

/** Group key for a package, combining lockstep packages under their group. */
function groupKey(update: PackageUpdate): string {
  return update.group === undefined ? `pkg:${update.name}` : `group:${update.group}`
}

/** Escape a Markdown table cell value so pipes and newlines cannot break the table. */
function tableCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

/** Build an issue body with an affected-package table, checklist, and dedupe marker. */
function issueBody(marker: string, updates: PackageUpdate[], titleName: string): string {
  const tableRows = updates.map((update) => {
    const skills = update.skills.map((skill) => `\`skills/${tableCell(skill)}\``).join(', ')
    const kind = update.kind
    return `| \`${tableCell(update.name)}\` | \`${update.line}\` | \`${update.verified}\` | \`${update.targetVersion}\` | \`${kind}\` | ${skills} | [release notes](${update.releaseUrl}) |`
  })
  const lines = [
    `Tracked version update for **${titleName}**.`,
    '',
    '### Affected packages',
    '',
    '| Package | Line | Verified | Target | Kind | Skills | Release links |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...tableRows,
    '',
    `Kind summary: ${[...new Set(updates.map((update) => kindLabel(update.kind)))].join('; ')}.`,
    '',
    '### Checklist',
    '',
    '- [ ] Verify affected skills against the target version using official release notes and docs.',
    '- [ ] Update `frontend-skills-lock.json` (and the compatibility line if this is a new line).',
    '- [ ] Run `pnpm run sync:example-deps`.',
    '- [ ] Update the version matrix, authoring baseline, and affected skill version lines.',
    '- [ ] Run `pnpm run validate:all` and `pnpm run verify:examples`.',
    '',
    marker,
  ]
  return `${lines.join('\n')}\n`
}

/** Plan one issue per release group/package and target version, deduping all past issues. */
export function planIssues(updates: readonly PackageUpdate[], existing: readonly ExistingIssue[]): IssuePlan[] {
  const existingBodies = existing.map((issue) => issue.body ?? '')
  const groups = new Map<string, PackageUpdate[]>()
  for (const update of updates) {
    const key = `${groupKey(update)}@${update.targetVersion}`
    groups.set(key, [...(groups.get(key) ?? []), update])
  }
  const plans: IssuePlan[] = []
  for (const [key, groupUpdates] of groups) {
    const first = groupUpdates[0]
    const marker = issueMarker(groupKey(first), first.targetVersion)
    if (existingBodies.some((body) => body.includes(marker))) continue
    const titleName = first.group === undefined ? first.name : first.group
    plans.push({
      marker,
      title: `Version update: ${titleName} ${first.targetVersion}`,
      body: issueBody(marker, groupUpdates, titleName),
      labels: ['version-watch'],
      updates: groupUpdates,
    })
  }
  return plans.sort((a, b) => a.title.localeCompare(b.title))
}
