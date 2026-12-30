import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { isPrimarySourceUrl } from '../skill-contract.ts'
import { validateSkillDir } from '../skill-validation.ts'
import { createTempRepo, defaultReference, defaultSkillMd, writeSkill } from './helpers.ts'

test('reference sources require an access date and primary URL', (t) => {
  const root = createTempRepo(t)
  const reference = defaultReference({
    sources: '## Sources\n\n- [Blog](https://example.com/post) (accessed 2026-12-30).',
  })
  const dir = writeSkill(root, 'demo', { reference })
  const result = validateSkillDir(dir)
  assert.ok(result.errors.some((error) => error.rule === 'sources'))

  const dir2 = writeSkill(root, 'demo2', {
    skillMd: defaultSkillMd('demo2'),
    reference: defaultReference({
      sources: '## Sources\n\n- [React docs](https://react.dev/docs).',
    }),
  })
  const result2 = validateSkillDir(dir2)
  assert.ok(result2.errors.some((error) => /Accessed YYYY-MM-DD/.test(error.message)))
})

test('primary source allowlist requires https, WHATWG HTML, and allowlisted GitHub repos', () => {
  assert.equal(isPrimarySourceUrl('https://react.dev/blog/2026/09/09/react-19-3'), true)
  assert.equal(isPrimarySourceUrl('http://react.dev/blog/2026/09/09/react-19-3'), false)
  assert.equal(isPrimarySourceUrl('https://www.npmjs.com/package/react'), true)
  assert.equal(isPrimarySourceUrl('https://www.w3.org/TR/WCAG22/'), true)
  assert.equal(isPrimarySourceUrl('https://whatwg.org/'), true)
  assert.equal(isPrimarySourceUrl('https://html.spec.whatwg.org/multipage/'), true)
  assert.equal(isPrimarySourceUrl('https://react-redux.js.org/api/hooks'), true)
  assert.equal(isPrimarySourceUrl('https://firefox-source-docs.mozilla.org/devtools-user/'), true)
  assert.equal(isPrimarySourceUrl('https://source.firefox.dev/docs/devtools-user/'), true)
  assert.equal(isPrimarySourceUrl('https://github.com/reduxjs/redux-toolkit/releases/tag/v2.17.0'), true)
  assert.equal(isPrimarySourceUrl('https://github.com/reduxjs/redux-toolkit/blob/main/README.md'), true)
  assert.equal(isPrimarySourceUrl('https://github.com/tailwindlabs/tailwindcss/tree/main/packages'), true)
  assert.equal(isPrimarySourceUrl('https://github.com/evil/repo/releases/tag/v1'), false)
  assert.equal(isPrimarySourceUrl('https://github.com/evil/repo/blob/main/README.md'), false)
  assert.equal(isPrimarySourceUrl('https://github.com/reduxjs/redux-toolkit/issues/1'), false)
  assert.equal(isPrimarySourceUrl('https://unpkg.com/react/package.json'), false)
  assert.equal(isPrimarySourceUrl('https://example.com/blog/react'), false)
})

test('sources require valid non-future dates and Supplemental prefix for non-primary links', (t) => {
  const root = createTempRepo(t)
  const future = defaultReference({
    sources: '## Sources\n\n- [React docs](https://react.dev/docs) (accessed 2999-01-01).',
  })
  assert.ok(
    validateSkillDir(writeSkill(root, 'demo', { reference: future })).errors.some(
      (e) => e.rule === 'sources' && /in the future/.test(e.message),
    ),
  )

  const invalid = defaultReference({
    sources: '## Sources\n\n- [React docs](https://react.dev/docs) (accessed 2026-13-40).',
  })
  assert.ok(
    validateSkillDir(writeSkill(root, 'demo2', { skillMd: defaultSkillMd('demo2'), reference: invalid })).errors.some(
      (e) => e.rule === 'sources' && /Invalid Accessed date/.test(e.message),
    ),
  )

  const supplemental = defaultReference({
    sources:
      '## Sources\n\n- [React docs](https://react.dev/docs) and [Supplemental: Blog](https://example.com/blog) (accessed 2026-12-30).',
  })
  assert.deepEqual(
    validateSkillDir(writeSkill(root, 'demo3', { skillMd: defaultSkillMd('demo3'), reference: supplemental })).errors,
    [],
  )

  const unlabeledBlog = defaultReference({
    sources:
      '## Sources\n\n- [React docs](https://react.dev/docs) and [Blog](https://example.com/blog) (accessed 2026-12-30).',
  })
  assert.ok(
    validateSkillDir(
      writeSkill(root, 'demo4', { skillMd: defaultSkillMd('demo4'), reference: unlabeledBlog }),
    ).errors.some((e) => e.rule === 'sources' && /Supplemental:/.test(e.message)),
  )
})
