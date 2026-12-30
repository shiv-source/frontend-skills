import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { PackageUpdate } from '../analyze.ts'
import { issueMarker, planIssues, type ExistingIssue } from '../issues.ts'

const reactUpdate: PackageUpdate = {
  name: 'react',
  line: '19.3.x',
  verified: '19.3.1',
  targetVersion: '19.3.2',
  kind: 'in-line',
  skills: ['react'],
  releaseUrl: 'https://github.com/facebook/react/releases',
}

const tailwindUpdates: PackageUpdate[] = [
  {
    name: 'tailwindcss',
    line: '4.3.x',
    verified: '4.3.5',
    targetVersion: '4.3.6',
    kind: 'in-line',
    skills: ['tailwind-css'],
    releaseUrl: 'https://github.com/tailwindlabs/tailwindcss/releases',
    group: 'tailwind',
  },
  {
    name: '@tailwindcss/postcss',
    line: '4.3.x',
    verified: '4.3.5',
    targetVersion: '4.3.6',
    kind: 'in-line',
    skills: ['tailwind-css', 'nextjs'],
    releaseUrl: 'https://example.com/postcss/releases',
    group: 'tailwind',
  },
  {
    name: '@tailwindcss/cli',
    line: '4.3.x',
    verified: '4.3.5',
    targetVersion: '4.3.6',
    kind: 'in-line',
    skills: ['tailwind-css'],
    releaseUrl: 'https://github.com/tailwindlabs/tailwindcss/releases',
    group: 'tailwind',
  },
]

test('ungrouped package produces one issue with package and version marker', () => {
  const plans = planIssues([reactUpdate], [])
  assert.equal(plans.length, 1)
  assert.equal(plans[0].marker, '<!-- version-watch:pkg:react@19.3.2 -->')
  assert.match(plans[0].title, /react/)
  assert.match(plans[0].title, /19\.3\.2/)
  assert.match(plans[0].body, /19\.3\.x/)
  assert.match(plans[0].body, /19\.3\.1/)
  assert.match(plans[0].body, /in-line/)
  assert.match(plans[0].body, /skills\/react/)
  assert.match(plans[0].body, /- \[ \]/)
  assert.match(plans[0].body, /version-watch:pkg:react@19\.3\.2/)
  assert.match(plans[0].body, /https:\/\/github\.com\/facebook\/react\/releases/)
  assert.match(
    plans[0].body,
    /\| Package \| Line \| Verified \| Target \| Kind \| Skills \| Release links \|\n\| --- \| --- \| --- \| --- \| --- \| --- \| --- \|/,
  )
  assert.match(
    plans[0].body,
    /\| `react` \| `19\.3\.x` \| `19\.3\.1` \| `19\.3\.2` \| `in-line` \| `skills\/react` \| \[release notes\]\(https:\/\/github\.com\/facebook\/react\/releases\) \|/,
  )
  assert.doesNotMatch(plans[0].body, /^- `/m)
})

test('grouped packages at one target version produce one issue', () => {
  const plans = planIssues(tailwindUpdates, [])
  assert.equal(plans.length, 1)
  assert.equal(plans[0].marker, '<!-- version-watch:group:tailwind@4.3.6 -->')
  assert.equal(plans[0].updates.length, 3)
  assert.match(plans[0].title, /tailwind/)
  assert.match(plans[0].title, /4\.3\.6/)
  for (const update of tailwindUpdates) {
    const row = new RegExp(
      `\\| \`${update.name.replace('/', '\\/')}\` \\| \`4\\.3\\.x\` \\| \`4\\.3\\.5\` \\| \`4\\.3\\.6\` \\| \`in-line\` \\|`,
    )
    assert.match(plans[0].body, row)
    assert.match(plans[0].body, new RegExp(update.releaseUrl.replaceAll('/', '\\/')))
  }
  assert.equal(plans[0].body.match(/^\| `@?[^`]+` \|.*$/gm)?.length, 3)
})

test('existing open issue with the same marker suppresses the plan', () => {
  const existing: ExistingIssue[] = [
    { number: 1, state: 'open', body: `Filed earlier\n${issueMarker('pkg:react', '19.3.2')}\n` },
  ]
  assert.deepEqual(planIssues([reactUpdate], existing), [])
})

test('existing closed issue with the same marker suppresses the plan', () => {
  const existing: ExistingIssue[] = [
    { number: 2, state: 'closed', body: `Decided\n${issueMarker('pkg:react', '19.3.2')}\n` },
  ]
  assert.deepEqual(planIssues([reactUpdate], existing), [])
})

test('a different target version still produces a plan', () => {
  const existing: ExistingIssue[] = [{ number: 1, state: 'open', body: issueMarker('pkg:react', '19.3.2') }]
  const plans = planIssues([{ ...reactUpdate, targetVersion: '19.3.3' }], existing)
  assert.equal(plans.length, 1)
  assert.equal(plans[0].marker, '<!-- version-watch:pkg:react@19.3.3 -->')
})

test('plans are sorted by title and labels include version-watch', () => {
  const plans = planIssues([reactUpdate, ...tailwindUpdates], [])
  assert.deepEqual(
    plans.map((plan) => plan.title),
    [...plans.map((plan) => plan.title)].sort(),
  )
  assert.ok(plans.every((plan) => plan.labels.includes('version-watch')))
})
