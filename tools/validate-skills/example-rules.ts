import {
  DEPRECATED_API_PATTERNS,
  EXEMPT_FENCE_INFO_RE,
  SKIP_EXTRACTION_INFO_RE,
} from '../shared/example-conventions.ts'
import { extractExampleSegments, sha256Short } from '../shared/examples.ts'
import type { CodeFence } from '../shared/markdown.ts'
import { validateExamplePath } from './example-path.ts'
import type { ValidationError } from './skill-contract.ts'
import type { BaselineUsage } from './types.ts'

/** True when a fence mentions any deprecated API pattern. */
function fenceHasDeprecatedApi(body: string): { id: string; pattern: RegExp }[] {
  return DEPRECATED_API_PATTERNS.filter(({ pattern }) => pattern.test(body))
}

/** Require path labels or an explicit fragment marker on runnable TS/TSX fences. */
export function validateExamplePaths(
  file: string,
  fences: CodeFence[],
  errors: ValidationError[],
  usage: BaselineUsage,
): void {
  const fullFile = `${usage.skillPath}/${file}`
  for (const fence of fences) {
    const language = (fence.info.split(/\s+/)[0] ?? '').toLowerCase()
    if (!['ts', 'tsx', 'typescript'].includes(language)) continue
    if (SKIP_EXTRACTION_INFO_RE.test(fence.info)) continue
    const parsed = extractExampleSegments(fence)
    if (!parsed.labeled) {
      const key = `${fullFile}|${parsed.contentHash}`
      const baselined = usage.baseline.unlabeledFences.some(
        (entry) => entry.file === fullFile && entry.hash === parsed.contentHash,
      )
      if (baselined) {
        usage.usedUnlabeled.add(key)
      } else {
        errors.push({
          file,
          rule: 'path-label',
          message: `TS/TSX fence at line ${fence.startLine} is missing a leading path comment (// path/to/File.tsx) or an explicit fragment marker`,
        })
      }
      continue
    }
    for (const segment of parsed.segments) {
      for (const message of validateExamplePath(segment)) {
        errors.push({ file, rule: 'path-label', message: `${message} (fence at line ${fence.startLine})` })
      }
    }
  }
}

/** Require anti-pattern/migration labels around deprecated API patterns. */
export function validateDeprecatedApis(
  file: string,
  fences: CodeFence[],
  errors: ValidationError[],
  usage: BaselineUsage,
): void {
  const fullFile = `${usage.skillPath}/${file}`
  for (const fence of fences) {
    if (EXEMPT_FENCE_INFO_RE.test(fence.info)) continue
    const body = fence.body.join('\n')
    const contentHash = sha256Short(body)
    for (const { id } of fenceHasDeprecatedApi(body)) {
      const key = `${fullFile}|${id}|${contentHash}`
      const baselined = usage.baseline.deprecatedApiFences.some(
        (entry) => entry.file === fullFile && entry.pattern === id && entry.hash === contentHash,
      )
      if (baselined) {
        usage.usedDeprecated.add(key)
      } else {
        errors.push({
          file,
          rule: 'deprecated-api',
          message: `Deprecated or removed API pattern "${id}" appears in a code fence at line ${fence.startLine}; label the fence with anti-pattern or migration`,
        })
      }
    }
  }
}
