import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const workflow = parse(fs.readFileSync(path.join(root, '.github/workflows/ci.yaml'), 'utf8')) as Record<string, any>

for (const jobName of ['validate', 'validate-min-node']) {
  test(`${jobName} installs example dependencies before tests`, () => {
    const steps: Array<{ run?: string }> = workflow.jobs[jobName].steps
    const runs = steps.map((step) => step.run).filter((run): run is string => typeof run === 'string')
    const rootInstall = runs.indexOf('npm ci')
    const depsInstall = runs.indexOf('npm ci --prefix tools/verify-examples/deps')
    assert.ok(rootInstall >= 0, 'missing root npm ci')
    assert.ok(depsInstall >= 0, 'missing example deps npm ci')
    assert.ok(depsInstall > rootInstall, 'example deps must install after root npm ci')
    for (const command of ['npm test', 'npm run validate:all', 'npm run verify:examples']) {
      const index = runs.indexOf(command)
      assert.ok(index >= 0, `missing ${command}`)
      assert.ok(depsInstall < index, `${command} must run after example deps install`)
    }
  })
}
