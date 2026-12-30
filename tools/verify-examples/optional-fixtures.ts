import type { CliStream } from '../shared/cli.ts'
import { hasNextDependency, runNextFixture, runTailwindFixture } from './fixtures.ts'
import type { ExampleRecord, WorkspaceIssue } from './types.ts'

/** Run optional Tailwind and Next.js fixture builds for present skills. */
export function runOptionalFixtures(
  groups: Map<string, ExampleRecord[]>,
  root: string,
  workspaceIssues: WorkspaceIssue[],
  stdout: CliStream,
): void {
  const skillSet = new Set([...groups.keys()].map((key) => key.split(':')[0]))
  if (skillSet.has('tailwind-css')) {
    const tailwindIssue = runTailwindFixture(root)
    if (tailwindIssue) workspaceIssues.push({ label: 'tailwind-css fixture', detail: tailwindIssue })
    else stdout.write('Verified Tailwind 4.3.5 compile fixture\n')
  }
  if (skillSet.has('nextjs') && hasNextDependency(root)) {
    const nextIssue = runNextFixture(root)
    if (nextIssue) workspaceIssues.push({ label: 'nextjs minimal build fixture', detail: nextIssue })
    else stdout.write('Verified Next.js minimal build fixture\n')
  }
}
