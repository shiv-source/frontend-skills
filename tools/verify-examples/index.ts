#!/usr/bin/env node
import { isEntryPoint } from '../shared/cli.ts'
import { runVerifyExamples } from './cli.ts'

if (isEntryPoint(import.meta.url)) {
  process.exitCode = runVerifyExamples(process.argv.slice(2))
}
