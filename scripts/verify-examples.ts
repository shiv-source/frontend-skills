#!/usr/bin/env node
import { isEntryPoint } from './lib/cli.ts'
import { runVerifyExamples } from './lib/example-verifier.ts'

if (isEntryPoint(import.meta.url)) {
  process.exitCode = runVerifyExamples(process.argv.slice(2))
}
