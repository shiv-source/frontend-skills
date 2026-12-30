#!/usr/bin/env node
import { isEntryPoint } from './lib/cli.ts'
import { runCli } from './lib/skills-cli.ts'

if (isEntryPoint(import.meta.url)) {
  process.exitCode = runCli(process.argv.slice(2))
}
