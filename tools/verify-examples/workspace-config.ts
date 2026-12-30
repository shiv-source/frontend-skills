/** Build the strict tsconfig used for temporary example workspaces. */
export function buildTsconfig(files: string[]): string {
  return `${JSON.stringify(
    {
      compilerOptions: {
        target: 'ES2024',
        lib: ['ES2024', 'DOM', 'DOM.Iterable'],
        module: 'ESNext',
        moduleResolution: 'Bundler',
        jsx: 'react-jsx',
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        resolveJsonModule: true,
        isolatedModules: true,
        forceConsistentCasingInFileNames: true,
        types: ['node'],
      },
      files,
    },
    null,
    2,
  )}\n`
}

/** Ambient module declarations for CSS imports in example workspaces. */
export const GLOBALS_DTS = `declare module '*.module.css' {
  const classes: Record<string, string>
  export default classes
}
declare module '*.css';
`

/** Next.js ambient references needed by generated route types. */
export const NEXT_ENV_DTS = `/// <reference types="next" />
/// <reference types="next/image-types/global" />
`
