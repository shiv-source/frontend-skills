import type { ExampleBaseline } from '../shared/examples.ts'
import type { ValidationError } from './skill-contract.ts'

/** Per-skill baseline state used while validating content rules. */
export interface BaselineUsage {
  skillPath: string
  baseline: ExampleBaseline
  usedUnlabeled: Set<string>
  usedDeprecated: Set<string>
}

/** Validation outcome for one skill directory. */
export interface SkillValidationResult {
  dir: string
  errors: ValidationError[]
}

/** Options controlling baseline, display path, and date-sensitive checks. */
export interface ValidateSkillOptions {
  baseline?: ExampleBaseline
  skillPath?: string
  now?: Date
}
