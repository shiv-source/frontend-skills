import { parse } from 'yaml'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export interface WorkflowStep {
  uses?: string
  run?: string
  with?: Record<string, unknown>
  env?: Record<string, unknown>
}

export interface WorkflowJob {
  'timeout-minutes'?: number
  steps: WorkflowStep[]
}

export interface WorkflowTrigger {
  schedule?: Array<{ cron: string }>
  workflow_dispatch?: unknown
}

export interface WorkflowConcurrency {
  group?: string
  'cancel-in-progress'?: boolean
}

export interface GitHubWorkflow {
  on: WorkflowTrigger
  permissions?: Record<string, string>
  concurrency?: WorkflowConcurrency
  jobs: Record<string, WorkflowJob>
}

/** True when a decoded YAML value has the workflow structure used by tests. */
function isWorkflow(value: unknown): value is GitHubWorkflow {
  if (!isRecord(value) || !isRecord(value.on) || !isRecord(value.jobs)) return false
  return Object.values(value.jobs).every((job) => isRecord(job) && Array.isArray(job.steps))
}

/** Parse a workflow YAML file and verify its top-level structure. */
export function parseWorkflow(text: string): GitHubWorkflow {
  const value: unknown = parse(text)
  if (!isWorkflow(value)) throw new Error('Workflow YAML must be an object with on triggers and jobs with steps')
  return value
}
