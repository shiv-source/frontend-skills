/** Leading `// path/to/File.tsx` comment that labels a runnable example segment. */
export const PATH_LABEL_RE = /^\/\/\s+([A-Za-z0-9_@()[\]\-./]+\.(?:tsx?))(?:\s+.*)?$/

/** Fence labels that exempt code from deprecated-API checks. */
export const EXEMPT_FENCE_INFO_RE = /anti-pattern|migration/i

/** Fence labels that are documentation fragments rather than runnable examples. */
export const SKIP_EXTRACTION_INFO_RE = /anti-pattern|migration|fragment|text/i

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
