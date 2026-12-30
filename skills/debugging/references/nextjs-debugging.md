# Next.js Debugging

**Version:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 7.1.2.

## Read this when

- Diagnosing Next.js boundary errors, caching/stale data, hydration mismatches, slow navigation, build/bundle issues, or
  using DevTools/MCP.
- Choosing between dev overlay insights, Request Insights, Navigation Inspector, bundle analyzer, and version-matched
  docs.

## Built-in diagnostics and MCP

Next.js 16 exposes a development MCP endpoint at `/_next/mcp`. `next-devtools-mcp` (experimental agent tooling, never
required) discovers running dev servers and exposes:

| Tool           | Use                                                                   |
| -------------- | --------------------------------------------------------------------- |
| `nextjs_index` | Discover running Next.js dev servers and their available tools        |
| `nextjs_call`  | Invoke a runtime tool on a discovered server                          |
| `nextjs_docs`  | Locate version-matched docs bundled in `node_modules/next/dist/docs/` |
| `browser_eval` | Point the agent at `agent-browser` for real-browser verification      |

Runtime tools include `get_errors` (current global/browser/build errors with source-mapped stacks), `get_logs` (dev logs
path), `get_page_metadata` (runtime metadata for current page; needs open browser session), `get_project_metadata`,
`get_routes`, `get_server_action_by_id`, `get_compilation_issues` (Turbopack only), `compile_route` (Turbopack only),
and `get_request_insights` (requires `experimental.requestInsights`).

- Prefer version-matched docs bundled in `node_modules/next/dist/docs/` (or `nextjs_docs`) over external docs when the
  installed Next version differs from the latest.
- Next.js 16.3+ writes an `AGENTS.md` block pointing agents to those bundled docs.

## Request Insights, Instant Insights, Navigation Inspector

- **Request Insights** (`experimental.requestInsights`, 16.5) shows where a slow development request spends time:
  compilation, module loading, data fetching, and rendering. It keeps the 500 most recent requests in memory.
- **Instant Insights** (16.3) surfaces navigations that are not instant.
- **Navigation Inspector** (16.3) pauses a load/navigation at the shell so loading states can be inspected; prefetching
  is disabled in development, so use the Inspector/production build for prefetch behavior.
- **Turbopack Bundle Analyzer** and `next build --analyze` (16.5) inspect production JavaScript/CSS and trace module
  imports; `next analyze` writes/analyzes a report without producing build artifacts and supports snapshots/export.

## Cache Components diagnostics

Blocking-prerender errors/insights identify uncached data or request-time APIs outside Suspense. The error overlay names
the component and offers cache vs stream fixes; these insights appear in the dev overlay/logs/MCP, not in the HTTP
status.

When data looks stale or unexpectedly cached:

- Check `'use cache'`, `cacheLife`, `cacheTag`, and whether storage is `'use cache: remote'`/handler vs in-memory.
- Check invalidation: `updateTag` (Server Action, read-your-writes), `revalidateTag(tag, profile)`, `revalidatePath`.
- Check whether the page was built/prerendered vs rendered at request time; inspect `ensureStatic`/`instant` validation
  insights.
- Multi-instance setups: verify shared cache handler and `refreshTags` tag coordination.

## Failure classes and where to look

- **Server/client boundary violations:** importing server-only code into a Client Component, hooks/Context in a Server
  Component, non-serializable props, or secrets leaked through props. Inspect the RSC error/overlay and component
  boundary.
- **Hydration mismatch:** compare server HTML and first client render; find the first divergent node (time/random,
  browser globals, locale, state seeded after mount); use React root recoverable-error reporting.
- **Suspense/loading regressions:** awaiting request data or client hooks in the wrong component blocks the shell; use
  Instant Insights, Navigation Inspector, and `@next/playwright` `instant()` tests.
- **Build/bundler:** Turbopack is default; webpack is deprecated. Check version-matched docs for config keys and use
  compile/compilation-issues MCP tools while iterating instead of running full builds repeatedly.
- **Server Action failures:** inspect action ID mapping (`get_server_action_by_id`), origin/CSRF rejection, body size
  limit, closure/encryption config, and server logs; see the server-actions reference.

## Anti-patterns

- Guessing cache behavior without checking the effective cache model (`cacheComponents`, `'use cache'`, tags) or
  invalidation calls.
- Treating dev-only prefetch behavior as production behavior.
- Suppressing hydration warnings instead of finding the mismatch.
- Using experimental MCP/DevTools integration as a hard dependency in workflows or CI.
- Ignoring version-matched bundled docs and following latest-version instructions for an older installed Next.
- Running full builds for every iteration instead of using dev overlay/compile tools first.

## Validation

- Reproduce the issue in dev, inspect overlay/Request Insights/DevTools, then verify in `next build && next start`.
- Confirm the diagnosed cause with evidence: component/route name from insights, cache tag/invalidation trace, hydration
  mismatch node, or bundle report.
- Re-run the failing navigation/flow and confirm insights/errors are gone; add a Playwright/`instant()`/unit test as
  appropriate.
- Verify against bundled version-matched docs; note any experimental flags used only as diagnostics, not required in
  production.

## Sources

- [Next.js MCP server guide](https://nextjs.org/docs/app/guides/mcp) and
  [DevTools guide](https://nextjs.org/docs/app/guides/devtools) (accessed 2026-12-30).
- [Next.js 16.5 release notes](https://nextjs.org/blog/next-16-5) and
  [Next.js 16.3 release notes](https://nextjs.org/blog/next-16-3) (accessed 2026-12-30).
- [Next.js Cache Components migration guide](https://nextjs.org/docs/app/guides/migrating-to-cache-components) and
  [instant navigation](https://nextjs.org/docs/app/guides/instant-navigation) (accessed 2026-12-30).
- [Next.js CLI](https://nextjs.org/docs/app/api-reference/cli/next) — `next analyze` and `next build --analyze`
  (accessed 2026-12-30).
