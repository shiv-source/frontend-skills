import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FreshnessStatus, UpdateKind, type FreshnessUpdate, type PackageFreshness } from '../package-freshness.ts'
import { issueMarker, planFreshnessIssues, type ExistingIssue } from '../release-issues.ts'

function freshness(
  name: string,
  updates: FreshnessUpdate[],
  options: Partial<PackageFreshness> = {},
): PackageFreshness {
  return {
    name,
    line: '19.3.x',
    verified: '19.3.1',
    verifiedAt: '2026-12-30T18:03:07.000Z',
    releaseUrl: 'https://github.com/facebook/react/releases',
    sourceUrl: 'https://github.com/facebook/react',
    skills: ['react'],
    latest: updates.length > 0 ? updates[updates.length - 1].version : '19.3.1',
    inLineLatest: '19.3.1',
    status: updates.length > 0 ? FreshnessStatus.Outdated : FreshnessStatus.Current,
    updates,
    ...options,
  }
}

const reactUpdates: FreshnessUpdate[] = [
  { line: '19.3.x', version: '19.3.2', kind: UpdateKind.InLine },
  { line: '20.0.x', version: '20.0.0', kind: UpdateKind.NewLine },
]

test('plans one issue per package and target version', () => {
  const plans = planFreshnessIssues([freshness('react', reactUpdates)], [])
  assert.deepEqual(
    plans.map((plan) => plan.marker),
    ['<!-- version-watch:pkg:react@19.3.2 -->', '<!-- version-watch:pkg:react@20.0.0 -->'],
  )
  assert.match(plans[0].title, /react 19\.3\.2/)
  assert.match(plans[1].title, /react 20\.0\.0/)
  assert.ok(plans.every((plan) => plan.labels.includes('version-watch')))
})

test('issue body renders a Markdown table with versions, skills, and links', () => {
  const plan = planFreshnessIssues([freshness('react', reactUpdates)], [])[0]
  assert.match(
    plan.body,
    /^\| Package \| Tracked line \| Verified \| Verified at \| Target line \| Target \| Kind \| Skills \| Links \|$/m,
  )
  assert.match(plan.body, /^\| --- \| --- \| --- \| --- \| --- \| --- \| --- \| --- \| --- \|$/m)
  assert.match(
    plan.body,
    /\| `react` \| `19\.3\.x` \| `19\.3\.1` \| `2026-12-30T18:03:07\.000Z` \| `19\.3\.x` \| `19\.3\.2` \| `in-line` \| `skills\/react` \| \[release notes\]\(https:\/\/github\.com\/facebook\/react\/releases\) · \[source\]\(https:\/\/github\.com\/facebook\/react\) \|/,
  )
  assert.match(plan.body, /- \[ \] Run `pnpm run sync:example-deps`\./)
  assert.doesNotMatch(plan.body, /^- `/m)
  assert.ok(plan.body.includes(plan.marker))
})

test('grouped packages at the same target version combine into one issue', () => {
  const updates: FreshnessUpdate[] = [{ line: '4.3.x', version: '4.3.6', kind: UpdateKind.InLine }]
  const tailwind = freshness('tailwindcss', updates, {
    line: '4.3.x',
    verified: '4.3.5',
    releaseUrl: 'https://github.com/tailwindlabs/tailwindcss/releases',
    sourceUrl: 'https://github.com/tailwindlabs/tailwindcss',
    skills: ['tailwind-css'],
    group: 'tailwind',
  })
  const cli = freshness('@tailwindcss/cli', updates, {
    line: '4.3.x',
    verified: '4.3.5',
    releaseUrl: 'https://github.com/tailwindlabs/tailwindcss/releases',
    sourceUrl: 'https://github.com/tailwindlabs/tailwindcss',
    skills: ['tailwind-css'],
    group: 'tailwind',
  })
  const plans = planFreshnessIssues([tailwind, cli], [])
  assert.equal(plans.length, 1)
  assert.equal(plans[0].marker, '<!-- version-watch:group:tailwind@4.3.6 -->')
  assert.equal(plans[0].updates.length, 2)
  assert.match(plans[0].title, /tailwind 4\.3\.6/)
  assert.match(plans[0].body, /`tailwindcss`/)
  assert.match(plans[0].body, /`@tailwindcss\/cli`/)
})

test('open and closed issue markers suppress duplicates', () => {
  const existing: ExistingIssue[] = [
    { number: 1, state: 'open', body: issueMarker('pkg:react', '19.3.2') },
    { number: 2, state: 'closed', body: issueMarker('pkg:react', '20.0.0') },
  ]
  assert.deepEqual(planFreshnessIssues([freshness('react', reactUpdates)], existing), [])
})

test('a newer target version still plans when an older one is closed', () => {
  const existing: ExistingIssue[] = [{ number: 1, state: 'closed', body: issueMarker('pkg:react', '19.3.2') }]
  const plans = planFreshnessIssues([freshness('react', reactUpdates)], existing)
  assert.equal(plans.length, 1)
  assert.equal(plans[0].marker, '<!-- version-watch:pkg:react@20.0.0 -->')
})

test('escapes table pipes and sorts plans by title', () => {
  const weird = freshness('weird|pkg', [{ line: '1.0.x', version: '1.0.1', kind: UpdateKind.InLine }], {
    skills: ['react'],
  })
  const zeta = freshness('zeta', [{ line: '1.0.x', version: '1.0.1', kind: UpdateKind.InLine }])
  const plans = planFreshnessIssues([zeta, weird], [])
  assert.deepEqual(
    plans.map((plan) => plan.title),
    [...plans.map((plan) => plan.title)].sort(),
  )
  assert.ok(plans.some((plan) => plan.body.includes('`weird\\|pkg`')))
})

test('packages without updates plan no issues', () => {
  assert.deepEqual(planFreshnessIssues([freshness('react', [])], []), [])
})
