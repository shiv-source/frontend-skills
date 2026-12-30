/** One documentation link or anchor failure. */
export interface DocsValidationError {
  file: string
  rule: string
  message: string
}

/** Files checked and errors found by the docs validator. */
export interface DocsValidationResult {
  files: string[]
  errors: DocsValidationError[]
}
