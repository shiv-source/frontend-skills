import type { BaselineDeprecatedEntry, BaselineUnlabeledEntry, ExampleSegment } from '../shared/examples.ts'

/** A labeled example segment together with the Markdown location it came from. */
export interface ExampleRecord {
  mdFile: string
  fenceLine: number
  info: string
  segment: ExampleSegment
}

/** An example compilation failure attributed to a source segment. */
export interface WorkspaceFailure {
  file: string
  line: number
  path: string
  hash: string
  errors: string[]
}

/** A failure not attributable to a single example segment. */
export interface WorkspaceIssue {
  label: string
  detail: string
}

/** Current convention debt found across all skill Markdown files. */
export interface ConventionDebt {
  unlabeledFences: BaselineUnlabeledEntry[]
  deprecatedApiFences: BaselineDeprecatedEntry[]
}

/** Child-process or runtime failure details captured from external tools. */
export interface ExecFailure {
  stdout?: unknown
  stderr?: unknown
  message?: string
}
