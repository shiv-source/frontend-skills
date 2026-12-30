import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const scriptsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts')
const libDir = path.join(scriptsDir, 'lib')

/** Read all TypeScript files directly under scripts/lib. */
function readLibFiles(): Array<{ name: string; content: string }> {
  return fs
    .readdirSync(libDir)
    .filter((name) => name.endsWith('.ts'))
    .sort()
    .map((name) => ({ name, content: fs.readFileSync(path.join(libDir, name), 'utf8') }))
}

test('lib modules never import CLI entry files', () => {
  for (const { name, content } of readLibFiles()) {
    assert.doesNotMatch(
      content,
      /from\s+['"]\.\.\/(?:validate-skills|validate-docs|verify-examples)\.ts['"]/,
      `${name} must import shared modules, not CLI entry points`,
    )
  }
})

test('verify-examples does not import validate-skills', () => {
  for (const name of ['example-verifier.ts', 'example-harness.ts', 'example-fixtures.ts']) {
    const content = fs.readFileSync(path.join(libDir, name), 'utf8')
    assert.doesNotMatch(content, /validate-skills/, `${name} must not depend on validate-skills`)
  }
})
