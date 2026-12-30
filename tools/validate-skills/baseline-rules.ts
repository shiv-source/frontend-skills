import type { ValidationError } from './skill-contract.ts'
import type { BaselineUsage } from './types.ts'

/** Report baseline entries that no longer match any current fence. */
export function validateStaleBaseline(usage: BaselineUsage, errors: ValidationError[]): void {
  const prefix = `${usage.skillPath}/`
  // Baseline entries use skill-relative file paths; strip the skill prefix for display.
  const displayFile = (fullFile: string): string =>
    fullFile.startsWith(prefix) ? fullFile.slice(prefix.length) : fullFile
  for (const entry of usage.baseline.unlabeledFences) {
    if (!entry.file.startsWith(prefix)) continue
    const key = `${entry.file}|${entry.hash}`
    // Any unused baseline entry means the fence changed or was fixed; stale entries must fail.
    if (!usage.usedUnlabeled.has(key)) {
      errors.push({
        file: displayFile(entry.file),
        rule: 'baseline',
        message: `Stale baseline entry for fence at line ${entry.line} (${entry.hash}); the fence changed or was fixed — remove or update tools/verify-examples/verify-examples-baseline.json`,
      })
    }
  }
  for (const entry of usage.baseline.deprecatedApiFences) {
    if (!entry.file.startsWith(prefix)) continue
    const key = `${entry.file}|${entry.pattern}|${entry.hash}`
    if (!usage.usedDeprecated.has(key)) {
      errors.push({
        file: displayFile(entry.file),
        rule: 'baseline',
        message: `Stale deprecated-API baseline entry "${entry.pattern}" for fence at line ${entry.line} (${entry.hash}); remove or update tools/verify-examples/verify-examples-baseline.json`,
      })
    }
  }
}
