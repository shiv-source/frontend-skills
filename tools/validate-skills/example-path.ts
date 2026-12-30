import {
  CAMEL_RE,
  CONFIG_MODULE_RE,
  DYNAMIC_SEGMENT_RE,
  HOOK_RE,
  KEBAB_RE,
  KEBAB_TSX_RE,
  NEXT_FRAMEWORK_STEMS,
  PARALLEL_SLOT_RE,
  PASCAL_RE,
  PRIVATE_SEGMENT_RE,
  ROUTE_GROUP_RE,
} from './skill-contract.ts'

/** True when a TS/TSX body exports a declaration with the expected component name. */
function hasMatchingExport(body: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`export\\s+(?:default\\s+)?(?:async\\s+)?(?:function|const|class)\\s+${escaped}\\b`).test(body)
}

/** Check the relative POSIX path and .ts/.tsx extension of an example path. */
function validateExamplePathShape(target: string): string[] {
  if (
    target.includes('\\') ||
    target.startsWith('/') ||
    target.split('/').some((part) => part === '' || part === '.' || part === '..')
  ) {
    return [`Example path "${target}" must be a relative POSIX path without "." or ".." segments`]
  }
  if (!/\.(?:ts|tsx)$/.test(target)) {
    return [`Example path "${target}" must end in .ts or .tsx`]
  }
  return []
}

/** Check directory naming rules, including Next.js route syntax. */
function validateExampleDirectories(dirs: string[], target: string, errors: string[]): void {
  for (const dir of dirs) {
    if (dir === '_components' || dir === '_lib') continue
    if (
      KEBAB_RE.test(dir) ||
      ROUTE_GROUP_RE.test(dir) ||
      PARALLEL_SLOT_RE.test(dir) ||
      DYNAMIC_SEGMENT_RE.test(dir) ||
      PRIVATE_SEGMENT_RE.test(dir)
    ) {
      continue
    }
    errors.push(
      `Directory "${dir}" in "${target}" must use lowercase kebab-case, a route group, a parallel slot, or a dynamic segment`,
    )
  }
}

/** Inputs needed to check one example segment's file and folder naming. */
interface ExampleFileNameContext {
  target: string
  dirs: string[]
  file: string
  stem: string
  extension: string
  isTest: boolean
  body: string
}

/** Check file and folder naming rules for hooks, components, pages, and modules. */
function validateExampleFileName(context: ExampleFileNameContext, errors: string[]): void {
  const { target, dirs, file, stem, extension, isTest, body } = context
  const isNextAppPath = target.startsWith('app/')
  const isNextFrameworkFile = isNextAppPath && NEXT_FRAMEWORK_STEMS.has(stem)
  const inComponents = dirs.includes('components') || dirs.includes('_components')
  const inPages = dirs[0] === 'pages'

  if (dirs.includes('hooks')) {
    if (!HOOK_RE.test(stem)) {
      errors.push(`Hook file "${target}" must be named use<Name>.ts or use<Name>.tsx`)
    }
  } else if (!isNextFrameworkFile && (inComponents || inPages)) {
    // Component folders require PascalCase .tsx files exporting the same name.
    if (extension === '.tsx') {
      if (!PASCAL_RE.test(stem)) {
        errors.push(`Component file "${target}" must be PascalCase`)
      } else if (!isTest && !hasMatchingExport(body, stem)) {
        errors.push(`Component file "${target}" must export "${stem}"`)
      }
    } else if (!CAMEL_RE.test(stem)) {
      errors.push(`Component helper module "${target}" must be camelCase`)
    }
    if (inPages) {
      if (dirs[dirs.length - 1] === 'pages') {
        errors.push(`Page file "${target}" must live under a pages/<route>/ folder`)
      }
    } else if (!dirs.includes('_components') && dirs[dirs.length - 1] === 'components') {
      errors.push(
        `Component file "${target}" must live in a kebab-case component folder (components/<name>/<Component>.tsx)`,
      )
    }
  } else if (!isNextFrameworkFile) {
    // Framework files (page.tsx, route.ts, ...) are exempt from generic module naming.
    if (extension === '.ts') {
      if (!CAMEL_RE.test(stem) && !CONFIG_MODULE_RE.test(file)) {
        errors.push(`TypeScript module "${target}" must be camelCase (or a *.config.ts file)`)
      }
    } else if (!PASCAL_RE.test(stem) && !KEBAB_TSX_RE.test(file)) {
      errors.push(`TSX module "${target}" must be PascalCase or a lowercase kebab-case entry file`)
    }
  }
}

/** Validate an example segment path against repository naming conventions. */
export function validateExamplePath(segment: { path: string; body: string }): string[] {
  const errors: string[] = []
  const target = segment.path
  const shapeErrors = validateExamplePathShape(target)
  if (shapeErrors.length > 0) return shapeErrors

  const parts = target.split('/')
  const file = parts[parts.length - 1]
  const dirs = parts.slice(0, -1)
  const extension = file.endsWith('.tsx') ? '.tsx' : '.ts'
  const base = file.slice(0, -extension.length)
  const isTest = base.endsWith('.test')
  const stem = isTest ? base.slice(0, -'.test'.length) : base

  validateExampleDirectories(dirs, target, errors)
  validateExampleFileName({ target, dirs, file, stem, extension, isTest, body: segment.body }, errors)
  return errors
}
