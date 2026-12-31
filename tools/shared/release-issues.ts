import type { FreshnessUpdate, PackageFreshness } from './package-freshness.ts'

export interface ExistingIssue {
  number: number
  state: 'open' | 'closed'
  body: string | null
}

export interface PlannedUpdate {
  package: PackageFreshness
  update: FreshnessUpdate
}

export interface IssuePlan {
  marker: string
  title: string
  body: string
  labels: string[]
  updates: PlannedUpdate[]
}

/** Hidden marker used to dedupe a package/group and target version. */
export function issueMarker(key: string, version: string): string {
  return `<!-- version-watch:${key}@${version} -->`
}

/** Escape a Markdown table cell so pipes and newlines cannot break the table. */
function tableCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

/** Group key for a package, combining lockstep packages under their group. */
function packageGroupKey(pkg: PackageFreshness): string {
  return pkg.group === undefined ? `pkg:${pkg.name}` : `group:${pkg.group}`
}

/** Build issue body with the affected-package table, checklist, and dedupe marker. */
function buildIssueBody(planMarker: string, updates: PlannedUpdate[], titleName: string): string {
  const rows = updates.map(({ package: pkg, update }) => {
    const skills = pkg.skills.map((skill) => `\`skills/${tableCell(skill)}\``).join(', ')
    const links = `[release notes](${pkg.releaseUrl}) · [source](${pkg.sourceUrl})`
    return `| \`${tableCell(pkg.name)}\` | \`${pkg.line}\` | \`${pkg.verified}\` | \`${pkg.verifiedAt}\` | \`${update.line}\` | \`${update.version}\` | \`${update.kind}\` | ${skills} | ${links} |`
  })
  const lines = [
    `Tracked version update for **${titleName}**.`,
    '',
    '### Affected packages',
    '',
    '| Package | Tracked line | Verified | Verified at | Target line | Target | Kind | Skills | Links |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows,
    '',
    '### Checklist',
    '',
    '- [ ] Verify affected skills against the target version using official release notes and docs.',
    '- [ ] Update `frontend-skills-lock.json` (and the compatibility line if this is a new line).',
    '- [ ] Run `pnpm run sync:example-deps`.',
    '- [ ] Update the version matrix, authoring baseline, and affected skill version lines.',
    '- [ ] Run `pnpm run validate:all` and `pnpm run verify:examples`.',
    '',
    planMarker,
  ]
  return `${lines.join('\n')}\n`
}

/** Plan one issue per package/group and target version, deduping all past issues. */
export function planFreshnessIssues(
  packages: readonly PackageFreshness[],
  existing: readonly ExistingIssue[],
): IssuePlan[] {
  const existingBodies = existing.map((issue) => issue.body ?? '')
  const groups = new Map<string, PlannedUpdate[]>()
  for (const pkg of packages) {
    for (const update of pkg.updates) {
      const key = `${packageGroupKey(pkg)}@${update.version}`
      groups.set(key, [...(groups.get(key) ?? []), { package: pkg, update }])
    }
  }

  const plans: IssuePlan[] = []
  for (const groupUpdates of groups.values()) {
    groupUpdates.sort((a, b) => a.package.name.localeCompare(b.package.name))
    const first = groupUpdates[0].package
    const version = groupUpdates[0].update.version
    const marker = issueMarker(packageGroupKey(first), version)
    if (existingBodies.some((body) => body.includes(marker))) continue
    const titleName = first.group === undefined ? first.name : first.group
    plans.push({
      marker,
      title: `Version update: ${titleName} ${version}`,
      body: buildIssueBody(marker, groupUpdates, titleName),
      labels: ['version-watch'],
      updates: groupUpdates,
    })
  }
  return plans.sort((a, b) => a.title.localeCompare(b.title))
}
