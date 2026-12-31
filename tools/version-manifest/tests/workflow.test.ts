import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parseWorkflow } from '../../shared/tests/workflow-types.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const workflowPath = path.join(root, '.github/workflows/release-watch.yaml')

function loadWorkflow() {
  return parseWorkflow(fs.readFileSync(workflowPath, 'utf8'))
}

test('release watch runs Sunday at 03:00 UTC and supports manual dispatch', () => {
  const workflow = loadWorkflow()
  assert.deepEqual(workflow.on.schedule, [{ cron: '0 3 * * 0' }])
  assert.equal(Object.hasOwn(workflow.on, 'workflow_dispatch'), true)
})

test('release watch uses minimal permissions and concurrency', () => {
  const workflow = loadWorkflow()
  assert.deepEqual(workflow.permissions, { contents: 'read', issues: 'write' })
  assert.equal(typeof workflow.concurrency?.group, 'string')
  assert.equal(workflow.concurrency?.['cancel-in-progress'], true)
})

test('release watch checks out without credentials and sets up Node from .nvmrc', () => {
  const workflow = loadWorkflow()
  const job = workflow.jobs['release-watch']
  assert.ok(job)
  const checkout = job.steps.find((step) => String(step.uses ?? '').startsWith('actions/checkout@'))
  const setupNode = job.steps.find((step) => String(step.uses ?? '').startsWith('actions/setup-node@'))
  assert.ok(checkout)
  assert.ok(setupNode)
  assert.equal(checkout.with?.['persist-credentials'], false)
  assert.equal(setupNode.with?.['node-version-file'], '.nvmrc')
  assert.equal(job['timeout-minutes'], 15)
})

test('release watch installs and invokes validate:manifest with the workflow token', () => {
  const workflow = loadWorkflow()
  const job = workflow.jobs['release-watch']
  assert.ok(job)
  assert.ok(job.steps.some((step) => String(step.uses ?? '').startsWith('pnpm/action-setup@')))
  const install = job.steps.find((step) => step.run === 'pnpm install --frozen-lockfile')
  const check = job.steps.find((step) => step.run === 'pnpm run validate:manifest -- --create-issues')
  assert.ok(install)
  assert.ok(check)
  assert.equal(check.env?.GITHUB_TOKEN, '${{ secrets.GITHUB_TOKEN }}')
  assert.equal(
    job.steps.some((step) => /\bnpm (?:ci|install|run|test)/.test(String(step.run ?? ''))),
    false,
  )
})

test('all workflow actions are pinned to full commit SHAs with version comments', () => {
  const raw = fs.readFileSync(workflowPath, 'utf8')
  const usesLines = raw.split(/\r?\n/).filter((line) => /^\s*uses:/.test(line))
  assert.ok(usesLines.length >= 2)
  for (const line of usesLines) {
    assert.match(line, /uses: \S+@[0-9a-f]{40} # v\d/)
  }
})
