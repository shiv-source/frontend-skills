import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { sha256Short } from '../../shared/examples.ts'
import { BROKEN_BODY, DEMO_FENCES, createRepo, demoBaseline, guideWith, run } from './helpers.ts'

test('verify-examples passes when known debt is baselined and reports it visibly', (t) => {
  const root = createRepo(t, {
    'skills/demo/references/guide.md': guideWith(DEMO_FENCES),
    'tools/verify-examples/verify-examples-baseline.json': JSON.stringify(demoBaseline(), null, 2),
  })
  const result = run(root)
  assert.equal(result.code, 0, `${result.err}\n${result.out}`)
  assert.match(result.out, /Baselined example failure: .*lib\/broken\.ts/)
  assert.match(
    result.out,
    /Known-failure baseline: 1 unlabeled fence\(s\), 0 deprecated-API fence\(s\), 1 example failure\(s\)/,
  )
  assert.match(result.out, /Verified \d+ example workspace\(s\) across 1 skill\(s\) with strict TypeScript 7\.1\.2/)
  assert.doesNotMatch(result.out, /lib\/add\.ts/)
})

test('verify-examples fails on unbaselined failures, unlabeled fences, and stale entries', (t) => {
  const root = createRepo(t, {
    'skills/demo/references/guide.md': guideWith(DEMO_FENCES),
  })
  const missingBaseline = run(root)
  assert.equal(missingBaseline.code, 1)
  assert.match(missingBaseline.err, /Unbaselined example failure: .*lib\/broken\.ts/)
  assert.match(missingBaseline.err, /Unbaselined unlabeled TS\/TSX fence: .*references\/guide\.md/)

  const stale = demoBaseline()
  stale.exampleFailures = [
    {
      file: 'skills/demo/references/guide.md',
      line: 1,
      path: 'lib/ghost.ts',
      hash: '000000000000',
      reason: 'stale',
    },
  ]
  fs.mkdirSync(path.join(root, 'tools', 'verify-examples'), { recursive: true })
  fs.writeFileSync(
    path.join(root, 'tools', 'verify-examples', 'verify-examples-baseline.json'),
    JSON.stringify(stale, null, 2),
  )
  const staleResult = run(root)
  assert.equal(staleResult.code, 1)
  assert.match(staleResult.err, /Stale baseline entry: example failure/)
  assert.match(staleResult.err, /tools\/verify-examples\/verify-examples-baseline\.json/)
  assert.match(staleResult.err, /Unbaselined example failure: .*lib\/broken\.ts/)
})

test('verify-examples --update-baseline records current debt and then passes', (t) => {
  const root = createRepo(t, {
    'skills/demo/references/guide.md': guideWith(DEMO_FENCES),
  })
  const update = run(root, ['--update-baseline'])
  assert.equal(update.code, 0, `${update.err}\n${update.out}`)
  const baseline = JSON.parse(
    fs.readFileSync(path.join(root, 'tools', 'verify-examples', 'verify-examples-baseline.json'), 'utf8'),
  ) as {
    unlabeledFences: unknown[]
    exampleFailures: Array<{ path: string; hash: string }>
  }
  assert.equal(baseline.unlabeledFences.length, 1)
  assert.equal(baseline.exampleFailures.length, 1)
  assert.equal(baseline.exampleFailures[0].path, 'lib/broken.ts')
  assert.equal(baseline.exampleFailures[0].hash, sha256Short(BROKEN_BODY))

  const verify = run(root)
  assert.equal(verify.code, 0, `${verify.err}\n${verify.out}`)
})
