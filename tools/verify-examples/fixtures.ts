import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { exampleNodeModules } from './context.ts'

/** Run the Tailwind CLI fixture and return an error message, or null on success. */
export function runTailwindFixture(root: string): string | null {
  const nodeModules = exampleNodeModules(root)
  const cli = path.join(nodeModules, '@tailwindcss', 'cli', 'dist', 'index.mjs')
  if (!fs.existsSync(cli)) return null
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-tailwind-'))
  try {
    fs.symlinkSync(nodeModules, path.join(tempDir, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir')
    fs.writeFileSync(
      path.join(tempDir, 'input.css'),
      `@import 'tailwindcss' source(none);\n@source './index.html';\n@theme { --color-brand-500: oklch(0.62 0.17 250); --color-brand-700: oklch(0.5 0.19 250); }\n@utility indent-* { text-indent: --value(integer, --default(4)); }\n`,
    )
    fs.writeFileSync(
      path.join(tempDir, 'index.html'),
      '<div class="@container-size h-48 bg-brand-500 hover:bg-brand-700 focus-visible:outline-brand-700 aria-invalid:border-red-700 outline-hidden forced-colors:bg-black indent-2 inset-s-4"></div>\n',
    )
    execFileSync(process.execPath, [cli, '-i', 'input.css', '-o', 'out.css'], {
      cwd: tempDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60_000,
    })
    const css = fs.readFileSync(path.join(tempDir, 'out.css'), 'utf8')
    const expected = [
      '.bg-brand-500',
      '.hover\\:bg-brand-700',
      '.focus-visible\\:outline-brand-700',
      '.aria-invalid\\:border-red-700',
      '.outline-hidden',
      '.forced-colors\\:bg-black',
      '.indent-2',
      '.inset-s-4',
      '.\\@container-size',
    ]
    const missing = expected.filter((selector) => !css.includes(selector))
    return missing.length > 0 ? `missing emitted selectors: ${missing.join(', ')}` : null
  } catch (error) {
    const failure = error as { stdout?: unknown; stderr?: unknown; message?: string }
    return `${String(failure.stdout ?? '')}${String(failure.stderr ?? '')}`.trim() || failure.message || 'unknown error'
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true })
  }
}

/** Build a minimal Next.js app with webpack and return an error message, or null. */
export function runNextFixture(root: string): string | null {
  const nodeModules = exampleNodeModules(root)
  const nextBin = path.join(nodeModules, 'next', 'dist', 'bin', 'next')
  if (!fs.existsSync(nextBin)) return null
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-next-fixture-'))
  try {
    fs.symlinkSync(nodeModules, path.join(tempDir, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir')
    fs.mkdirSync(path.join(tempDir, 'app'), { recursive: true })
    fs.writeFileSync(
      path.join(tempDir, 'app', 'layout.tsx'),
      'import type { ReactNode } from \'react\'\nexport default function RootLayout({ children }: { children: ReactNode }) {\n  return (<html lang="en"><body>{children}</body></html>)\n}\n',
    )
    fs.writeFileSync(
      path.join(tempDir, 'app', 'page.tsx'),
      'export default function HomePage() {\n  return <main>Minimal fixture</main>\n}\n',
    )
    fs.writeFileSync(
      path.join(tempDir, 'next.config.ts'),
      "import type { NextConfig } from 'next'\nconst config: NextConfig = {}\nexport default config\n",
    )
    fs.writeFileSync(
      path.join(tempDir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'ES2024',
          lib: ['ES2024', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          moduleResolution: 'Bundler',
          jsx: 'preserve',
          strict: true,
          noEmit: true,
          skipLibCheck: true,
          esModuleInterop: true,
          allowSyntheticDefaultImports: true,
          resolveJsonModule: true,
          isolatedModules: true,
          incremental: true,
          plugins: [{ name: 'next' }],
        },
        include: ['next-env.d.ts', '.next/types/**/*.ts', '**/*.ts', '**/*.tsx'],
        exclude: ['node_modules'],
      }),
    )
    execFileSync(process.execPath, [nextBin, 'build', '--webpack', '.'], {
      cwd: tempDir,
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 180_000,
      maxBuffer: 10 * 1024 * 1024,
    })
    return null
  } catch (error) {
    const failure = error as { stdout?: unknown; stderr?: unknown; message?: string }
    const detail = `${String(failure.stdout ?? '')}${String(failure.stderr ?? '')}`.trim()
    return detail.slice(-1000) || failure.message || 'unknown error'
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true })
  }
}

/** True when the generated example deps package includes Next.js. */
export function hasNextDependency(root: string): boolean {
  try {
    const file = path.join(root, 'tools', 'verify-examples', 'deps', 'package.json')
    const pkg: unknown = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (typeof pkg !== 'object' || pkg === null || Array.isArray(pkg)) return false
    const dependencies = (pkg as Record<string, unknown>).dependencies
    return (
      typeof dependencies === 'object' &&
      dependencies !== null &&
      !Array.isArray(dependencies) &&
      typeof (dependencies as Record<string, unknown>).next === 'string'
    )
  } catch {
    return false
  }
}
