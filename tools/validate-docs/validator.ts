import fs from 'node:fs'
import path from 'node:path'
import { collectMarkdownFiles } from './discover.ts'
import { extractHeadingAnchors, extractRelativeLinks } from './markdown.ts'
import { validateDocMetadata } from './metadata.ts'
import type { DocsValidationError, DocsValidationResult } from './types.ts'

/** Validate relative links and Markdown anchor fragments across documentation. */
export function validateDocs(root: string): DocsValidationResult {
  const errors: DocsValidationError[] = []
  const files = collectMarkdownFiles(root)
  const anchorCache = new Map<string, Set<string>>()
  const anchorsFor = (file: string): Set<string> => {
    const cached = anchorCache.get(file)
    if (cached) return cached
    const anchors = new Set(extractHeadingAnchors(fs.readFileSync(file, 'utf8')))
    anchorCache.set(file, anchors)
    return anchors
  }
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8')
    const relativeFile = path.relative(root, file).replaceAll('\\', '/')
    errors.push(...validateDocMetadata(relativeFile, content, root))
    for (const rawTarget of extractRelativeLinks(content)) {
      const [withoutQuery, rawFragment] = rawTarget.split('#')
      const cleanTarget = withoutQuery.split('?')[0]
      if (!cleanTarget && !rawFragment) continue
      const resolved = cleanTarget ? path.resolve(path.dirname(file), cleanTarget) : file
      const relative = path.relative(root, resolved)
      if (relative.startsWith('..') || path.isAbsolute(relative)) {
        errors.push({
          file: path.relative(root, file),
          rule: 'docs-link',
          message: `Relative link "${rawTarget}" leaves the repository`,
        })
        continue
      }
      if (!fs.existsSync(resolved)) {
        errors.push({
          file: path.relative(root, file),
          rule: 'docs-link',
          message: `Broken relative link "${rawTarget}"`,
        })
        continue
      }
      if (rawFragment && resolved.endsWith('.md')) {
        let fragment: string
        try {
          fragment = decodeURIComponent(rawFragment)
        } catch {
          fragment = rawFragment
        }
        if (!anchorsFor(resolved).has(fragment)) {
          errors.push({
            file: path.relative(root, file),
            rule: 'docs-anchor',
            message: `Broken anchor "#${fragment}" in link "${rawTarget}"`,
          })
        }
      }
    }
  }
  return { files, errors }
}
