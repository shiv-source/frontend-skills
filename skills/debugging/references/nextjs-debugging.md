# Next.js Debugging

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2.

## Read this when

- Diagnosing Next.js server/RSC/prerender errors, boundary errors, caching/stale data, hydration mismatches, slow
  navigation, or build/bundle issues.
- Choosing between dev overlay insights, Request Insights, Navigation Inspector, bundle analyzer, and version-matched
  docs.

## Built-in diagnostics and MCP

Next.js 16 exposes a development MCP endpoint at `/_next/mcp`. `next-devtools-mcp` (experimental agent tooling, never
required) discovers running dev servers and exposes `nextjs_index`, `nextjs_call`, `nextjs_docs`, and `browser_eval`.
Runtime tools include `get_errors` (current global/browser/build errors with source-mapped stacks), `get_logs`,
`get_page_metadata` (needs an open browser session), `get_project_metadata`, `get_routes`, `get_server_action_by_id`,
`get_compilation_issues`/`compile_route` (Turbopack only), and `get_request_insights` (requires
`experimental.requestInsights`).

- Prefer docs bundled in `node_modules/next/dist/docs/` (or `nextjs_docs`) when the installed version differs from
  latest. Next.js 16.3+ writes an `AGENTS.md` block pointing agents there.
- The MCP endpoint is enabled by default; disable it with `experimental.mcpServer: false` and restart dev when unused.

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    requestInsights: true, // enables Request Insights/CLI and MCP get_request_insights
    mcpServer: false, // opt out of the local /_next/mcp endpoint when unused
  },
}

export default nextConfig
```

## Server, RSC, and prerender debugging

- Attach the Node inspector with `NODE_OPTIONS='--inspect' next dev` (or `next start`/`next build`); use
  `chrome://inspect` or your editor debugger and never expose the port publicly.
- Capture CPU profiles with `next dev|build|start --experimental-cpu-prof`; profiles land in `.next-profiles/` and open
  in Chrome DevTools Performance → Load profile. For dev, inspect `dev-server-*` (request/render process).
- For prerender errors, `next build --debug-prerender` generates server source maps and detailed stacks/code frames
  while continuing across routes. It is development-only: never deploy a `--debug-prerender` build.
- Narrow slow builds with `next build --debug-build-paths="app/page.tsx,!app/admin/**"` (paths/globs, `!` excludes); it
  does not narrow type checking. Use `--debug` for verbose rewrites/redirects/headers, `--profile` for production React
  profiling (may cost performance), and `--no-mangling` only for debugging stack traces.

## Request Insights, Instant Insights, Navigation Inspector

- **Request Insights** (`experimental.requestInsights`, 16.5) shows where a dev request spends time: compilation, module
  loading, data fetching, and rendering (500 most recent requests in memory). Enable it, restart dev, then use the
  DevTools panel, overlay, or `next experimental-request-insights list` / `get <id>` (`--route`, `--sort start`,
  `--json`, `--url`).
- **Instant Insights** (16.3) surfaces non-instant navigations and requires Cache Components. Default
  `experimental.instantInsights.validationLevel: 'warning'` validates every Page/Default segment; `'manual-warning'`
  validates only segments opting in with `export const instant = true`. `export const instant = false` opts a segment
  out of validation.
- **Navigation Inspector** (16.3) requires Cache Components; it pauses at the shell so loading states can be inspected.
  Dev disables prefetching, so do not use it to judge prefetch behavior—measure in a production test build/Playwright.
- **Turbopack Bundle Analyzer** and `next build --analyze` (16.5) inspect production JS/CSS and module imports;
  `next analyze` writes/analyzes a report without build artifacts and supports snapshots/export.

## Dev cache-bypass gotcha

`next dev` bypasses caches. DevTools **Disable cache**, Draft Mode, or a hard reload also skips Cache Components/Instant
Insights and Instant Navigation validation, causing false negatives. Use the DevTools **Cache** indicator and verify
cache/instant behavior in a production build with caches enabled.

## Cache Components diagnostics

Blocking-prerender insights identify uncached data or request-time APIs outside Suspense. The overlay names the
component with Stream/Cache/Block cards, including `export const instant = false` for blocking routes. When data looks
stale:

- Check `'use cache'`, `cacheLife`, `cacheTag`, and `'use cache: remote'`/handler vs in-memory storage.
- Check `updateTag` (Server Action read-your-writes), `revalidateTag(tag, profile)`, `revalidatePath`.
- Check build/prerender vs request-time rendering and `instant`/validation-level settings.
- Multi-instance setups: verify shared cache handlers and `refreshTags` coordination.

## Failure classes and where to look

- **Server/client boundary violations:** server-only imports in Client Components, hooks/Context in Server Components,
  non-serializable props, or secrets in props. Inspect RSC error/overlay and component boundary.
- **Hydration mismatch:** follow the end-to-end hydration workflow in the React debugging reference; use the dev
  overlay, `get_errors`, and console server/client diff, then fix time/random/browser-only/locale/state causes.
- **Suspense/loading regressions:** await request data/client hooks in the wrong component blocks the shell; use Instant
  Insights, Navigation Inspector, and `@next/playwright` `instant()` tests.
- **Build/bundler:** Turbopack is default; webpack is deprecated. Check bundled docs for config keys and use
  compile/compilation-issues MCP tools before full builds.
- **Server Action failures:** inspect `get_server_action_by_id`, origin/CSRF rejection, body size limit,
  closure/encryption config, and server logs; see the `nextjs` skill for Server Action rules.

## Anti-patterns

- Guessing cache behavior without checking the effective model (`cacheComponents`, `'use cache'`, tags) or invalidation.
- Diagnosing cache/navigation with Disable cache, Draft Mode, hard reload, dev prefetch, or Navigation Inspector.
- Deploying `--debug-prerender`/`--no-mangling` builds or exposing the inspector port.
- Suppressing hydration warnings instead of finding the mismatch.
- Depending on experimental MCP/DevTools integration in workflows/CI or ignoring bundled version-matched docs.

## Validation

- Reproduce in dev, inspect overlay/Request Insights/DevTools, then verify in `next build && next start`.
- Confirm causes with evidence: server stack/code frame, insight route/component, cache/invalidation trace, hydration
  node, or bundle report; re-run the flow and add a Playwright/`instant()`/unit test when appropriate.
- Note experimental flags/debug builds are diagnostics, never required in production.

## Sources

- [Next.js MCP server guide](https://nextjs.org/docs/app/guides/mcp),
  [DevTools guide](https://nextjs.org/docs/app/guides/devtools), and
  [request insights](https://nextjs.org/docs/app/guides/request-insights) (accessed 2026-12-30).
- [Next.js debugging guide](https://nextjs.org/docs/app/guides/debugging) and
  [CLI reference](https://nextjs.org/docs/app/api-reference/cli/next) (accessed 2026-12-30).
- [Next.js 16.5 release notes](https://nextjs.org/blog/next-16-5) and
  [Next.js 16.3 release notes](https://nextjs.org/blog/next-16-3) (accessed 2026-12-30).
- [Cache Components migration guide](https://nextjs.org/docs/app/guides/migrating-to-cache-components),
  [instant navigation](https://nextjs.org/docs/app/guides/instant-navigation), and
  [`instant` segment config](https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config/instant)
  (accessed 2026-12-30).
