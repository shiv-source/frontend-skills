import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const toolsDir = path.join(projectRoot, 'tools')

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

/** Read all non-entry, non-test TypeScript modules under tools/. */
function readToolModules(): Array<{ name: string; content: string }> {
  return walkTypeScriptFiles(toolsDir)
    .filter((fullPath) => path.basename(fullPath) !== 'index.ts' && !fullPath.endsWith('.test.ts'))
    .map((fullPath) => ({
      name: path.relative(projectRoot, fullPath).split(path.sep).join('/'),
      content: fs.readFileSync(fullPath, 'utf8'),
    }))
}

test('tool modules never import CLI entry files', () => {
  const importPattern = /(?:from\s+|import\s*\(\s*)['"][^'"]*\/index\.ts['"]/
  for (const { name, content } of readToolModules()) {
    assert.doesNotMatch(content, importPattern, `${name} must import shared modules, not a CLI entry point`)
  }
})

test('shared modules never import tool modules', () => {
  const parentImportPattern = /(?:from\s+|import\s*\(\s*)['"]\.\.\//
  for (const fullPath of walkTypeScriptFiles(path.join(toolsDir, 'shared'))) {
    if (fullPath.endsWith('.test.ts')) continue
    const content = fs.readFileSync(fullPath, 'utf8')
    const name = path.relative(projectRoot, fullPath).split(path.sep).join('/')
    assert.doesNotMatch(content, parentImportPattern, `${name} must not import tool modules`)
  }
})

test('verify-examples does not import validate-skills', () => {
  for (const fullPath of walkTypeScriptFiles(path.join(toolsDir, 'verify-examples'))) {
    if (fullPath.endsWith('.test.ts')) continue
    const content = fs.readFileSync(fullPath, 'utf8')
    const name = path.relative(projectRoot, fullPath).split(path.sep).join('/')
    assert.doesNotMatch(content, /validate-skills/, `${name} must not depend on validate-skills`)
  }
})

test('CLI entry points execute when invoked directly', () => {
  const tsxBin = path.join(projectRoot, 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx')
  for (const entry of [
    'tools/validate-skills/index.ts',
    'tools/validate-docs/index.ts',
    'tools/verify-examples/index.ts',
  ]) {
    const result = spawnSync(tsxBin, [entry, '--unknown-flag'], {
      cwd: projectRoot,
      encoding: 'utf8',
      timeout: 15_000,
    })
    assert.equal(result.status, 1, `${entry} should exit 1 for an unknown flag`)
    assert.match(result.stderr, /Unknown flag: --unknown-flag/, `${entry} should report the unknown flag on stderr`)
  }
})
