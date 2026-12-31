import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url))
const skillRoot = path.join(repoRoot, 'skills', 'react-migration')
const steps = ['18.3-to-19.0', '19.0-to-19.1', '19.1-to-19.2', '19.2-to-19.3'] as const

function read(relativePath: string): string {
  return fs.readFileSync(path.join(skillRoot, relativePath), 'utf8')
}

test('security preflight covers RSC advisories and emergency patching', () => {
  const skill = read('SKILL.md')
  assert.match(skill, /react-server-dom-\*/)
  assert.match(skill, /React and `react-server-dom-\*` advisories/)
  assert.match(skill, /before (the|any) step/i)

  const research = fs.readFileSync(path.join(repoRoot, 'docs', 'research', 'react-migration.md'), 'utf8')
  for (const cve of ['CVE-2025-55182', 'CVE-2025-55183', 'CVE-2025-55184', 'CVE-2025-67779', 'CVE-2026-23864']) {
    assert.ok(research.includes(cve), `research must mention ${cve}`)
  }
  assert.match(research, /critical-security-vulnerability-in-react-server-components/)
  assert.match(research, /denial-of-service-and-source-code-exposure-in-react-server-components/)

  for (const step of steps) {
    assert.match(read(`${step}/checklist.md`), /security\/advisory\s+triage/i)
    assert.match(read(`${step}/index.md`), /advisory/i)
    const security = read(`${step}/security.md`)
    assert.match(security, /advisory preflight or triage/i)
    assert.match(security, /CVE-2025-55182/)
    for (const version of ['19.0.1', '19.1.2', '19.2.1', '19.0.4', '19.1.5', '19.2.4']) {
      assert.ok(security.includes(version), `${step}/security.md must name fixed version ${version}`)
    }
    for (const pkg of ['react-server-dom-webpack', 'react-server-dom-parcel', 'react-server-dom-turbopack']) {
      assert.ok(security.includes(pkg), `${step}/security.md must name ${pkg}`)
    }
    assert.match(security, /below 19\.0\.4\/19\.1\.5\/19\.2\.4/i)
    assert.match(security, /patch immediately/i)
  }
})

test('type packages match the React minor line and TypeScript support', () => {
  const research = fs.readFileSync(path.join(repoRoot, 'docs', 'research', 'react-migration.md'), 'utf8')
  assert.match(research, /types? .*minor line|minor line.*types?/i)
  assert.match(research, /TypeScript 5\.[126]/)
  assert.match(research, /npm view @types\/react@19\.0/i)
  const versionMatrix = fs.readFileSync(path.join(repoRoot, 'docs', 'research', 'version-matrix.md'), 'utf8')
  assert.doesNotMatch(versionMatrix, /use matching `@types\/react` and `@types\/react-dom` 19\.x/i)

  for (const step of steps) {
    const checklist = read(`${step}/checklist.md`)
    assert.doesNotMatch(checklist, /set React\/React DOM\/types and lockfile to \d+\.\d+\.\d+/)
    assert.match(checklist, /type packages?\s+(?:matching|same)\s+(?:React\s+)?minor/i)

    const tooling = read(`${step}/tooling-and-types.md`)
    assert.match(tooling, /matching (React )?minor/i)
    assert.match(tooling, /TypeScript (version|support)|minimum TypeScript/i)
    assert.match(tooling, /peer dependenc/i)
    assert.match(tooling, /upgrade TypeScript as a prerequisite/i)
    assert.match(tooling, /never use types from a later minor/i)
  }
})

test('19.3 conditional use warning targets bypassing use, not conditional use', () => {
  const checklist = read('19.2-to-19.3/checklist.md')
  const runtime = read('19.2-to-19.3/runtime-compatibility.md')
  const coverage = read('19.2-to-19.3/coverage.md')
  const research = fs.readFileSync(path.join(repoRoot, 'docs', 'research', 'react-migration.md'), 'utf8')
  const design = fs.readFileSync(path.join(repoRoot, 'docs', 'design', 'react-migration-skill-design.md'), 'utf8')

  for (const doc of [checklist, runtime, coverage, research, design]) {
    assert.doesNotMatch(
      doc,
      /valid component boundaries|invalid `use` placement|invalid use placement|move suspending reads|conditional `use\(\)` warning check/i,
    )
  }
  assert.match(runtime, /conditional\s+`?use\(\)`?\s+is\s+valid|use\(\)?\s+can\s+be\s+called\s+conditionally/i)
  assert.match(runtime, /promise\.status|promise state/i)
  assert.match(runtime, /bypass/i)
  assert.match(runtime, /did not call `?use\(\)?`?/i)
  assert.match(checklist, /always call `use\(/i)
  assert.match(checklist, /library.*(upgrade|patch|handoff)/i)
  assert.match(coverage, /post-suspension.*use\(\)|use\(\).*after suspension/i)
  assert.match(coverage, /conditional.*use.*valid/i)
})

test('18.3 to 19.0 covers removed server/legacy APIs and the early-18 prerequisite', () => {
  const deprecations = read('18.3-to-19.0/deprecations-and-removals.md')
  assert.match(deprecations, /renderToNodeStream/)
  assert.match(deprecations, /unstable_act/)
  assert.match(deprecations, /renderToPipeableStream/)

  const research = fs.readFileSync(path.join(repoRoot, 'docs', 'research', 'react-migration.md'), 'utf8')
  assert.match(research, /renderToNodeStream/)
  assert.match(research, /node -e.*renderToNodeStream/i)
  const checklist183 = read('18.3-to-19.0/checklist.md')
  assert.match(checklist183, /renderToNodeStream/)
  assert.match(checklist183, /React\.unstable_act/)
  assert.match(checklist183, /unstable_act.*act.*react/i)

  const skill = read('SKILL.md')
  assert.match(skill, /18\.0[–-]18\.2/)
  assert.match(skill, /(first\s+)?upgrade\s+to\s+18\.3\.1/i)
  const index183 = read('18.3-to-19.0/index.md')
  assert.match(index183, /18\.0[–-]18\.2/)
  assert.match(index183, /React 18 upgrade guide/)

  const checklist193 = read('19.2-to-19.3/checklist.md')
  assert.doesNotMatch(checklist193, /no required source edit/i)
  assert.match(checklist193, /no API removal requires a source edit/i)
})

test('migration requires peer compatibility and names official codemods', () => {
  const skill = read('SKILL.md')
  assert.match(skill, /peer dependenc/i)
  assert.match(skill, /--force|--legacy-peer-deps/)

  const tooling190 = read('18.3-to-19.0/tooling-and-types.md')
  assert.match(tooling190, /npx codemod@latest react\/19\/migration-recipe/)
  assert.match(tooling190, /npx types-react-codemod@latest preset-19/)

  for (const step of steps) {
    const checklist = read(`${step}/checklist.md`)
    assert.match(checklist, /peer\/dependency/i)
    assert.match(checklist, /incompatible peer\/library/i)
    const tooling = read(`${step}/tooling-and-types.md`)
    assert.match(tooling, /peer dependenc/i)
    assert.match(tooling, /--force/)
    assert.match(tooling, /--legacy-peer-deps/)
  }
})

test('verification covers each rendering mode, RSC round trip, and cache cutover', () => {
  const skill = read('SKILL.md')
  for (const pattern of [/sync\s+SSR/i, /static\s+prerender/i, /RSC/i, /edge/i, /service[- ]worker/i]) {
    assert.match(skill, pattern)
  }
  for (const step of steps) {
    assert.match(read(`${step}/checklist.md`), /each\s+applicable\s+rendering\s+mode/i)
    const security = read(`${step}/security.md`)
    assert.match(security, /Server\s+Function.*round-trip|round-trip.*Server\s+Function/i)
    assert.match(security, /service[- ]worker/i)
    assert.match(security, /CDN\/edge/i)
  }
  assert.match(read('19.1-to-19.2/runtime-compatibility.md'), /run.*prerender|prerender.*runtime/i)
  assert.match(read('19.1-to-19.2/checklist.md'), /run existing `prerender` callers/i)
})

test('coverage includes missing official behavior and deferred APIs', () => {
  const research = fs.readFileSync(path.join(repoRoot, 'docs', 'research', 'react-migration.md'), 'utf8')
  const skill190 = [
    read('18.3-to-19.0/runtime-compatibility.md'),
    read('18.3-to-19.0/new-features.md'),
    read('18.3-to-19.0/deprecations-and-removals.md'),
  ].join('\n')
  const skill192 = read('19.1-to-19.2/runtime-compatibility.md')
  const skill193 = [read('19.2-to-19.3/runtime-compatibility.md'), read('19.2-to-19.3/security.md')].join('\n')

  for (const term of [
    'react.transitional.element',
    '300 ms',
    'microtask',
    'flushSync',
    'BigInt',
    'inert',
    'Popover',
    'onScrollEnd',
    'imageSizes',
    'transformOrigin',
    'fetchPriority',
  ]) {
    assert.ok(research.includes(term), `research must mention ${term}`)
    assert.ok(skill190.includes(term), `18.3 docs must mention ${term}`)
  }
  assert.match(skill192, /preload.*<img>|preload.*hint/i)
  assert.match(skill192, /console[ .-]?log/i)
  assert.match(skill193, /React\.lazy.*\.default|\.default.*React\.lazy/i)
  assert.match(skill193, /preloadModule/)
  assert.match(skill193, /data[- ]block|data block/i)
  assert.match(skill193, /useId/i)
})

test('verified-window rule separates older starts from later targets', () => {
  const skill = fs.readFileSync(path.join(skillRoot, 'SKILL.md'), 'utf8')
  assert.doesNotMatch(skill, /If start predates the floor or target resolves later/)
  assert.match(skill, /Later target:/)
  assert.match(skill, /Older start:/)
})

test('index routes each change ID to one owner and deprecations do not duplicate other owners', () => {
  const index192 = read('19.1-to-19.2/index.md')
  const deprecations192 = read('19.1-to-19.2/deprecations-and-removals.md')
  assert.equal((index192.match(/R19\.2-05/g) ?? []).length, 1)
  assert.doesNotMatch(deprecations192, /R19\.2-05|eslint-plugin-react-hooks/)

  const index193 = read('19.2-to-19.3/index.md')
  const deprecations193 = read('19.2-to-19.3/deprecations-and-removals.md')
  assert.doesNotMatch(index193, /old wording/i)
  assert.doesNotMatch(deprecations193, /R19\.3-11|useActionState|form state/i)

  const index190 = read('19.0-to-19.1/index.md')
  assert.equal((index190.match(/R19\.1-08/g) ?? []).length, 1)
  const deprecations190 = read('19.0-to-19.1/deprecations-and-removals.md')
  assert.doesNotMatch(deprecations190, /R19\.1-0[56]/)

  const index183 = read('18.3-to-19.0/index.md')
  assert.equal((index183.match(/R19\.0-08/g) ?? []).length, 1)
  const deprecations183 = read('18.3-to-19.0/deprecations-and-removals.md')
  assert.doesNotMatch(deprecations183, /R19\.0-(0[4-9]|1[0-5])/)
})

test('each step routes a deferred new-features part and owns deferred IDs there', () => {
  const research = fs.readFileSync(path.join(repoRoot, 'docs', 'research', 'react-migration.md'), 'utf8')
  for (const step of ['18.3-to-19.0', '19.0-to-19.1', '19.1-to-19.2', '19.2-to-19.3']) {
    const index = read(`${step}/index.md`)
    assert.equal((index.match(/\[new-features\.md\]\(new-features\.md\)/g) ?? []).length, 1)
    const newFeatures = read(`${step}/new-features.md`)
    assert.match(newFeatures, /## Read this when/)
    assert.match(newFeatures, /do not adopt/i)
    const coverage = read(`${step}/coverage.md`)
    const deferredIds = [...coverage.matchAll(/^- \*\*(R19\.\d-\d+)\*\* \(new-features\)/gm)].map((match) => match[1])
    assert.ok(deferredIds.length > 0)
    for (const id of deferredIds) {
      assert.match(
        research,
        new RegExp(`\\| ${id.replace('.', '\\.')} \\|[^\\n]*\\| deferred \\| new-features \\|`),
        `${id} should be owned by new-features in the research inventory`,
      )
    }
  }
})

test('step files stay within the design working targets', () => {
  const limits: Array<[RegExp, number, string]> = [
    [/^SKILL\.md$/, 8000, 'SKILL.md'],
    [/^[^/]+\/index\.md$/, 2000, 'step index'],
    [/^[^/]+\/checklist\.md$/, 4000, 'checklist'],
    [/^[^/]+\/[^/]+\.md$/, 3000, 'detail part'],
  ]
  const files = ['SKILL.md']
  for (const entry of fs.readdirSync(skillRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    for (const file of fs.readdirSync(path.join(skillRoot, entry.name))) {
      if (file.endsWith('.md')) files.push(`${entry.name}/${file}`)
    }
  }
  for (const file of files) {
    const count = [...read(file)].length
    const rule = limits.find(([pattern]) => pattern.test(file))
    assert.ok(rule, `unexpected skill file ${file}`)
    const [, limit, label] = rule
    assert.ok(count <= limit, `${file} is ${count} characters; ${label} working target is ${limit}`)
  }
})
