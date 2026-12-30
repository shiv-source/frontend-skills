import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const libDir = path.join(projectRoot, 'scripts', 'lib')

/** Recursively list TypeScript files under a directory in sorted order. */
function walkTypeScriptFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return []
  const files: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...walkTypeScriptFiles(fullPath))
    else if (entry.isFile() && entry.name.endsWith('.ts')) files.push(fullPath)
  }
  return files.sort()
}

/** Read all TypeScript files under scripts/lib with repo-relative labels. */
function readLibFiles(): Array<{ name: string; content: string }> {
  return walkTypeScriptFiles(libDir).map((fullPath) => ({
    name: path.relative(projectRoot, fullPath).split(path.sep).join('/'),
    content: fs.readFileSync(fullPath, 'utf8'),
  }))
}

test('lib modules never import CLI entry files', () => {
  const importPattern =
    /(?:from\s+|import\s*\(\s*)['"][^'"]*\/(?:validate-skills|validate-docs|verify-examples)\.ts['"]/
  for (const { name, content } of readLibFiles()) {
    assert.doesNotMatch(content, importPattern, `${name} must import shared modules, not CLI entry points`)
  }
})

test('verify-examples does not import validate-skills', () => {
  for (const name of ['example-verifier.ts', 'example-harness.ts', 'example-fixtures.ts']) {
    const content = fs.readFileSync(path.join(libDir, name), 'utf8')
    assert.doesNotMatch(content, /validate-skills/, `${name} must not depend on validate-skills`)
  }
})

test('CLI entry points execute when invoked directly', () => {
  const tsxBin = path.join(projectRoot, 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx')
  for (const entry of ['validate-skills.ts', 'verify-examples.ts']) {
    const result = spawnSync(tsxBin, [path.join('scripts', entry), '--unknown-flag'], {
      cwd: projectRoot,
      encoding: 'utf8',
      timeout: 15_000,
    })
    assert.equal(result.status, 1, `${entry} should exit 1 for an unknown flag`)
    assert.match(result.stderr, /Unknown flag: --unknown-flag/, `${entry} should report the unknown flag on stderr`)
  }
})
