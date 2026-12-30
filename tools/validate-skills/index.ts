#!/usr/bin/env node
import { isEntryPoint } from '../shared/cli.ts'
import { runCli } from './cli.ts'

if (isEntryPoint(import.meta.url)) {
  process.exitCode = runCli(process.argv.slice(2))
}
