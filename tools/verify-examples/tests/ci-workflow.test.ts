import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const workflow = parse(fs.readFileSync(path.join(root, '.github/workflows/ci.yaml'), 'utf8')) as Record<string, any>

for (const jobName of ['validate', 'validate-min-node']) {
  test(`${jobName} installs the pnpm workspace before tests`, () => {
    const steps: Array<{ uses?: string; run?: string }> = workflow.jobs[jobName].steps
    const setup = steps.find((step) => String(step.uses ?? '').startsWith('pnpm/action-setup@'))
    assert.ok(setup, 'missing pnpm/action-setup step')
    const runs = steps.map((step) => step.run).filter((run): run is string => typeof run === 'string')
    const install = runs.indexOf('pnpm install --frozen-lockfile')
    assert.ok(install >= 0, 'missing pnpm install')
    for (const command of ['pnpm test', 'pnpm run validate:all', 'pnpm run verify:examples']) {
      const index = runs.indexOf(command)
      assert.ok(index >= 0, `missing ${command}`)
      assert.ok(install < index, `${command} must run after pnpm install`)
    }
    assert.equal(
      runs.some((run) => /\bnpm (?:ci|install|run|test)/.test(run)),
      false,
      'CI must not invoke npm',
    )
  })
}
