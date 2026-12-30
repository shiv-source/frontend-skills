import type { BaselineFailureEntry } from '../shared/examples.ts'
import type { WorkspaceFailure } from './types.ts'

/** Stable identity for an attributed example failure. */
export function failureKey(entry: { file: string; path: string; hash: string }): string {
  return `${entry.file}|${entry.path}|${entry.hash}`
}

/** Stable identity for an unlabeled fence baseline entry. */
export function unlabeledKey(entry: { file: string; hash: string }): string {
  return `${entry.file}|${entry.hash}`
}

/** Stable identity for a deprecated-API fence baseline entry. */
export function deprecatedKey(entry: { file: string; pattern: string; hash: string }): string {
  return `${entry.file}|${entry.pattern}|${entry.hash}`
}

/** Convert observed failures to sorted, compact baseline entries. */
export function sortFailures(entries: WorkspaceFailure[]): BaselineFailureEntry[] {
  return entries
    .map((failure) => ({
      file: failure.file,
      line: failure.line,
      path: failure.path,
      hash: failure.hash,
      ...(failure.errors[0] ? { reason: failure.errors[0].slice(0, 200) } : {}),
    }))
    .sort(
      (a, b) =>
        a.file.localeCompare(b.file) || a.line - b.line || a.path.localeCompare(b.path) || a.hash.localeCompare(b.hash),
    )
}
