import { extractMarkdownLinksWithText, type MarkdownLink } from './markdown.ts'

/** One rule violation reported against a skill file. */
export interface ValidationError {
  file: string
  rule: string
  message: string
}

/** Exact skill directory names required by strict validation. */
export const SKILL_MANIFEST: readonly string[] = Object.freeze([
  'react',
  'nextjs',
  'accessibility',
  'web-performance',
  'redux-toolkit',
  'rtk-query',
  'tailwind-css',
  'debugging',
])

/** Domains accepted as primary sources in reference `## Sources` sections. */
export const PRIMARY_SOURCE_HOSTS: readonly string[] = Object.freeze([
  'react.dev',
  'nextjs.org',
  'redux.js.org',
  'tailwindcss.com',
  'w3.org',
  'whatwg.org',
  'html.spec.whatwg.org',
  'web.dev',
  'testing-library.com',
  'vitest.dev',
  'playwright.dev',
  'eslint.org',
  'developer.mozilla.org',
  'developer.chrome.com',
  'react-redux.js.org',
  'firefox-source-docs.mozilla.org',
  'source.firefox.dev',
  'typescriptlang.org',
  'npmjs.com',
  'agentskills.io',
])

/** GitHub repositories whose release/tag/source URLs count as primary sources. */
export const OFFICIAL_GITHUB_REPOS: readonly string[] = Object.freeze([
  'react/react',
  'vercel/next.js',
  'reduxjs/redux-toolkit',
  'reduxjs/redux-devtools',
  'dequelabs/axe-core',
  'tailwindlabs/tailwindcss',
])

/** Frontmatter keys allowed by the Agent Skills contract. */
export const ALLOWED_FRONTMATTER_KEYS = new Set([
  'name',
  'description',
  'license',
  'compatibility',
  'metadata',
  'allowed-tools',
])

/** Required level-2 sections in every `SKILL.md`, in order. */
export const REQUIRED_SECTIONS = ['Project check', 'Route the task', 'Scope and fallback', 'Validation']

/** Hard size and metadata limits for skill files. */
export const MAX_CHARS = 9500
export const MAX_LINES = 500
export const TARGET_CHARS = 8800
export const MAX_DESCRIPTION = 1024
export const MAX_COMPATIBILITY = 500

/** Leading `// path/to/File.tsx` comment that labels a runnable example segment. */
export const PATH_LABEL_RE = /^\/\/\s+([A-Za-z0-9_@()[\]\-./]+\.(?:tsx?))(?:\s+.*)?$/

// Naming rules shared by example-path validation.
export const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const PASCAL_RE = /^[A-Z][A-Za-z0-9]*$/
export const CAMEL_RE = /^[a-z][A-Za-z0-9]*$/
export const HOOK_RE = /^use[A-Z][A-Za-z0-9]*$/
export const CONFIG_MODULE_RE = /^[a-z][a-z0-9-]*\.config\.ts$/
export const KEBAB_TSX_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.tsx$/
export const ROUTE_GROUP_RE = /^\([a-z0-9]+(?:-[a-z0-9]+)*\)$/
export const PARALLEL_SLOT_RE = /^@[a-z0-9]+(?:-[a-z0-9]+)*$/
export const DYNAMIC_SEGMENT_RE = /^\[{1,2}(?:\.\.\.)?[A-Za-z0-9_-]+\]{1,2}$/
export const PRIVATE_SEGMENT_RE = /^_[a-z0-9]+(?:-[a-z0-9]+)*$/

/** File stems owned by the Next.js App Router conventions. */
export const NEXT_FRAMEWORK_STEMS = new Set([
  'page',
  'layout',
  'route',
  'error',
  'global-error',
  'loading',
  'not-found',
  'global-not-found',
  'template',
  'default',
  'opengraph-image',
  'twitter-image',
  'icon',
  'apple-icon',
  'sitemap',
  'robots',
  'manifest',
])

/** Fence labels that exempt code from deprecated-API checks. */
export const EXEMPT_FENCE_INFO_RE = /anti-pattern|migration/i

/** Fence labels that are documentation fragments rather than runnable examples. */
export const SKIP_EXTRACTION_INFO_RE = /anti-pattern|migration|fragment|text/i

/** Heading names that are too vague to describe a user task or concept. */
export const GENERIC_HEADING_RE = /^(?:notes?|misc(?:ellaneous)?|other|additional notes?|todo|tbd)$/i

/** Patterns used to detect ASCII-art diagrams outside Mermaid fences. */
export const BOX_DRAWING_RE = /[\u2500-\u257F]/
export const ASCII_DIAGRAM_RE = /(?:^|\s)(?:-->|<--|==>)(?:\s|$)|^\s*\+[-+]{3,}\+/

/** Removed or superseded APIs that must not appear in primary examples. */
export const DEPRECATED_API_PATTERNS: readonly { id: string; pattern: RegExp }[] = Object.freeze([
  { id: 'next-lint', pattern: /\bnext lint\b/ },
  {
    id: 'next-middleware',
    pattern: /\bmiddleware\.ts\b|export\s+(?:default\s+)?(?:async\s+)?function\s+middleware\b/,
  },
  { id: 'force-revalidate', pattern: /['"]force-revalidate['"]/ },
  { id: 'next-redux-wrapper', pattern: /\bnext-redux-wrapper\b/ },
  { id: 'tseslint-config-helper', pattern: /\btseslint\.config\s*\(/ },
  {
    id: 'react-legacy-dom',
    pattern: /\bReactDOM\.render\s*\(|\bunmountComponentAtNode\s*\(|\bfindDOMNode\s*\(/,
  },
  { id: 'react-legacy-lifecycle', pattern: /\bcomponentWill(?:Mount|ReceiveProps|Update)\b/ },
  { id: 'react-default-props', pattern: /\.defaultProps\s*=/ },
  { id: 'tailwind-v3-directives', pattern: /@tailwind\s+(?:base|components|utilities)\b/ },
  { id: 'get-initial-props', pattern: /\bgetInitialProps\b/ },
])

/** True when a URL is an HTTPS primary source from the allowlist. */
export function isPrimarySourceUrl(rawUrl: string): boolean {
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    return false
  }
  if (url.protocol !== 'https:') return false
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  if (host === 'github.com') {
    const match = /^\/([^/]+)\/([^/]+)\/(releases|tags|blob|tree)(\/.*)?$/.exec(url.pathname)
    if (!match) return false
    const repo = `${match[1]}/${match[2]}`.toLowerCase()
    if (!OFFICIAL_GITHUB_REPOS.includes(repo)) return false
    if (match[3] === 'blob' || match[3] === 'tree') {
      return /^\/[^/]+\/[^/]+\/(?:blob|tree)\/[^/]+\/.+/.test(url.pathname)
    }
    return true
  }
  return PRIMARY_SOURCE_HOSTS.includes(host)
}

/** Link text prefix that marks a non-primary URL as supplemental. */
export const SUPPLEMENTAL_SOURCE_RE = /^Supplemental:/i

/** True when a string is a real calendar date formatted as YYYY-MM-DD. */
export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

/** True when a source link is primary or explicitly labeled Supplemental. */
export function isAllowedSourceLink(link: MarkdownLink): boolean {
  return isPrimarySourceUrl(link.target) || SUPPLEMENTAL_SOURCE_RE.test(link.text.trim())
}

/** Collect HTTP(S) URLs from the final `## Sources` section. */
export function collectSourceUrls(content: string): string[] {
  const index = content.lastIndexOf('\n## Sources')
  if (index === -1) return []
  const sources = content.slice(index)
  return extractMarkdownLinksWithText(sources)
    .map((link) => link.target)
    .filter((target) => /^https?:\/\//i.test(target))
}
