import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import path from 'node:path'
import { test } from 'node:test'
import { REPO_DEPS_NODE_MODULES } from './helpers.ts'

const depsRequire = createRequire(path.join(REPO_DEPS_NODE_MODULES, 'package.json'))
const React = depsRequire('react') as {
  createElement: (type: string, props: Record<string, string> | null, ...children: unknown[]) => unknown
}
const { renderToString } = depsRequire('react-dom/server') as { renderToString: (node: unknown) => string }

test('SSR render smoke produces expected markup', () => {
  const html = renderToString(React.createElement('main', { 'data-testid': 'app' }, 'Hello SSR'))
  assert.match(html, /data-testid="app"/)
  assert.match(html, /Hello SSR/)
})
