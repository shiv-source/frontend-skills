import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { TestContext } from 'node:test'
import type { validateSkillDir } from '../skill-validation.ts'

export interface ReferenceOverrides {
  title?: string
  version?: string
  readWhen?: string
  body?: string
  sources?: string
}

export interface ReferenceSetFixture {
  name: string
  index?: string
  parts?: Record<string, string>
}

export interface WriteSkillOptions {
  skillMd?: string
  reference?: string | null
  sets?: ReferenceSetFixture[]
}

export function defaultReference(overrides: ReferenceOverrides = {}): string {
  const parts = {
    title: '# Guide',
    version: '**Version:** Demo 1.0.1.',
    readWhen: '## Read this when\n\n- You need the demo guidance.',
    body: '## Guidance\n\nUse the preferred pattern.\n\n```ts\n// lib/demo.ts\nconst value: string = "ok"\n```',
    sources: '## Sources\n\n- [Demo docs](https://react.dev/docs) (accessed 2026-12-30).',
    ...overrides,
  }
  return [parts.title, parts.version, parts.readWhen, parts.body, parts.sources].join('\n\n') + '\n'
}

export function defaultSkillMd(name = 'demo', reference = 'references/guide.md'): string {
  return `---
name: ${name}
description: Use when testing the validator with a minimal ${name} skill.
---

# Demo

**Version:** Demo 1.0.1.

Apply the core principle. Upgrade older projects before following current guidance.

## Project check

Check installed versions before applying guidance.

## Route the task

| Task | Reference |
| --- | --- |
| Guidance | [guide.md](${reference}) |

## Scope and fallback

Owns demo guidance and works standalone.

## Validation

Run the validator and tests.
`
}

export function createTempRepo(t: TestContext): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-validator-test-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  return root
}

export function writeSkill(
  root: string,
  name = 'demo',
  { skillMd = defaultSkillMd(name), reference = defaultReference(), sets = [] }: WriteSkillOptions = {},
): string {
  const dir = path.join(root, 'skills', name)
  fs.mkdirSync(path.join(dir, 'references'), { recursive: true })
  fs.writeFileSync(path.join(dir, 'SKILL.md'), skillMd)
  if (reference !== null) {
    fs.writeFileSync(path.join(dir, 'references', 'guide.md'), reference)
  }
  for (const set of sets) {
    const setDir = path.join(dir, set.name)
    fs.mkdirSync(setDir, { recursive: true })
    if (set.index !== undefined) fs.writeFileSync(path.join(setDir, 'index.md'), set.index)
    for (const [fileName, content] of Object.entries(set.parts ?? {})) {
      fs.writeFileSync(path.join(setDir, fileName), content)
    }
  }
  return dir
}

export function rulesFor(result: ReturnType<typeof validateSkillDir>): Set<string> {
  return new Set(result.errors.map((error) => error.rule))
}
