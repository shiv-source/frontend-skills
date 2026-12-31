import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { TestContext } from 'node:test'
import { stringify } from 'yaml'
import type { FrontendSkillsLock, LockPackage } from '../../shared/version-manifest.ts'

export const testLock: FrontendSkillsLock = {
  schemaVersion: 1,
  description: 'Tracked skill package versions.',
  packages: [
    {
      name: 'react',
      line: '19.3.x',
      verified: '19.3.1',
      skills: ['react'],
      verifiedAt: '2026-12-30T00:00:00.000Z',
      releaseUrl: 'https://github.com/facebook/react/releases',
      sourceUrl: 'https://github.com/facebook/react',
    },
    {
      name: '@types/react',
      line: '19.3.x',
      verified: '19.3.4',
      skills: ['react'],
      verifiedAt: '2026-12-30T00:00:00.000Z',
      releaseUrl: 'https://www.npmjs.com/package/@types/react',
      sourceUrl: 'https://github.com/DefinitelyTyped/DefinitelyTyped',
    },
  ],
}

export function manifest(packages: LockPackage[] = [testLock.packages[0]]) {
  const entries = packages.map(({ name, ...entry }) => [name, entry] as const)
  return {
    $schema: './schemas/frontend-skills-lock.schema.json',
    schemaVersion: 1,
    description: 'Tracked skill package versions.',
    packages: Object.fromEntries(entries),
  }
}

/** Create a temporary example-deps workspace for drift tests. */
export function depsWorkspace(t: TestContext, packageJson: unknown, lockfile: unknown): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'version-deps-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const dir = path.join(root, 'tools/verify-examples/deps')
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(packageJson, null, 2) + '\n')
  fs.writeFileSync(path.join(root, 'pnpm-lock.yaml'), stringify(lockfile))
  return root
}

export interface PnpmLockDependency {
  specifier: string
  version: string
}

export interface DepsPnpmImporter {
  dependencies: Record<string, PnpmLockDependency>
  devDependencies?: Record<string, PnpmLockDependency>
}

export interface ExpectedPnpmLockfile {
  lockfileVersion: '9.0'
  importers: {
    '.': { devDependencies: Record<string, PnpmLockDependency> }
    'tools/verify-examples/deps': DepsPnpmImporter
  }
}

export function expectedLockfile(dependencies: Record<string, string>): ExpectedPnpmLockfile {
  return {
    lockfileVersion: '9.0',
    importers: {
      '.': { devDependencies: {} },
      'tools/verify-examples/deps': {
        dependencies: Object.fromEntries(
          Object.entries(dependencies).map(([name, version]) => [name, { specifier: version, version }]),
        ),
      },
    },
  }
}
