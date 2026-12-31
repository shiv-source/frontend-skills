import assert from 'node:assert/strict'
import { test } from 'node:test'
import { collectConventionDebt } from '../convention-debt.ts'
import { collectRecords } from '../records.ts'
import { createRepo, guideWith } from './helpers.ts'

test('root-set files keep convention debt and runnable example scanning consistent', (t) => {
  const root = createRepo(t, {
    'skills/demo/19.1-to-19.2/index.md': guideWith([]),
    'skills/demo/19.1-to-19.2/checklist.md': guideWith([
      '```ts\nconst value = 1\n```',
      '```ts migration\nconst legacy = "next lint"\n```',
      '```ts\n// lib/ok.ts\nexport const value: string = "ok"\n```',
    ]),
  })

  const debt = collectConventionDebt(root)
  assert.equal(debt.unlabeledFences.length, 1)
  assert.equal(debt.unlabeledFences[0].file, 'skills/demo/19.1-to-19.2/checklist.md')
  assert.equal(debt.deprecatedApiFences.length, 0)

  const records = collectRecords(root)
  const key = 'demo:skills/demo/19.1-to-19.2/checklist.md'
  assert.ok(records.has(key))
  assert.deepEqual(
    records.get(key)?.map((record) => record.segment.path),
    ['lib/ok.ts'],
  )
  assert.equal(
    debt.unlabeledFences.some((entry) => entry.info === 'ts migration'),
    false,
  )
})
