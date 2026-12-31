---
title: Debugging Research
description: Research evidence for cross-framework debugging workflow and current browser, React, Next.js, Redux, and TypeScript tools.
status: research
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - research
  - debugging
  - tooling
target: cross-framework frontend debugging for React 19.3, Next.js 16.5, Redux Toolkit 2.17, RTK Query, TypeScript, and browser runtimes.
owner_of: the investigation process, evidence collection, tool selection, reproduction, and verification of fixes.
related:
  - docs/research/index.md
  - docs/research/version-matrix.md
---

# Debugging Research

The debugging skill is framework-aware but does not redefine framework
semantics. It tells the agent how to find evidence and when to consult the
owning framework skill.

## Investigation workflow

1. **State expected vs actual behavior** in one sentence. Capture the exact
   error text, stack trace, URL, build mode, and environment.
2. **Reproduce reliably.** Find the smallest route, component, action, or
   request that fails. Note whether it happens in development, production,
   build, hydration, or only after client navigation.
3. **Collect evidence before editing.** Use console, network, React DevTools,
   Next.js DevTools/MCP, Redux DevTools, source maps, and performance traces.
4. **Isolate the boundary.** Determine whether the failure is in server render,
   client hydration, an event handler, a cache layer, a data request, or a
   third-party script.
5. **Form one falsifiable hypothesis** and change one variable. Avoid shotgun
   edits that make causality unknowable.
6. **Fix the owning layer.** Do not silence a warning, disable a check, or mask
   a hydration mismatch with `suppressHydrationWarning` without understanding
   the cause.
7. **Verify with a regression test and a production build.** Re-run the original
   reproduction and check for new warnings or errors.

## Browser and runtime tools

- **Chrome/Firefox/Safari DevTools:** console, network waterfall, source maps,
  breakpoints, DOM/accessibility inspection, storage, performance, and memory
  profiles.
- **Network panel:** inspect cache headers, duplicate requests, failed retries,
  request priority, redirect chains, and whether a response came from the
  service worker, memory cache, disk cache, or network.
- **Sources and source maps:** map minified production stacks to source. Verify
  source maps are generated for production when server-side error tracking is
  expected to be useful.
- **Performance panel:** trace main-thread tasks, long tasks, layout shifts,
  style recalculation, and interactions. Use field data to decide which
  interaction or route deserves a trace.
- **Memory panel:** compare heap snapshots, find detached DOM nodes, and inspect
  listener/subscription growth. Suspect leaks after repeated navigation,
  open/close cycles, or store resets.

## React debugging

- **React Developer Tools** provides Components and Profiler panels in the
  browser extension (Chrome, Firefox, Edge) and standalone `react-devtools` for
  other browsers. Use it to inspect props, state, hooks, component boundaries,
  and render causes.
- React 19.2 added **Performance Tracks** to Chrome DevTools performance
  profiles:
  - a Scheduler track showing blocking vs transition priority work and waits;
  - a Components track showing the component tree rendered or running effects,
    with labels `Mount`, `Unmount`, `Reconnect`, and `Disconnect` (the
    Scheduler subtrack shows `Blocking` work);
  - a Server track with `Server Requests`/`Server Components` for RSC/server
    work; tracks are development/profiling diagnostics and production tracing
    is off by default.
- React 19.3 runs Strict Mode Effects twice during hydration, matching
  client-rendered roots. A double effect or duplicate request in development
  Strict Mode is expected if cleanup is correct; it is not automatically a
  production bug.
- Hydration mismatches usually mean the server and client rendered different
  output: time/randomness, `window`/`localStorage` reads during render,
  browser-only values, locale/timezone differences, or state seeded after
  mount. Find the first mismatching text or attribute.
- Component stacks are more useful than raw DOM stacks. Error boundaries and
  React 19 root error callbacks (`onUncaughtError`, `onCaughtError`,
  `onRecoverableError`) are places to capture reporting.
- Concurrent rendering can make timing nondeterministic. A render may be
  interrupted or discarded, so side effects in render are bugs and console
  "render counts" are not a reliable measure of work. Use React DevTools and
  Performance Tracks.
- React 19.2's `useEffectEvent` has strict rules; lint failures are usually
  design feedback, not something to suppress.

## Next.js debugging

### Built-in diagnostics and MCP

Next.js 16 exposes a development MCP endpoint at `/_next/mcp`.
`next-devtools-mcp` discovers running dev servers and exposes these tools:

| Tool | Use |
| --- | --- |
| `nextjs_index` | Discover running Next.js dev servers and their available tools. |
| `nextjs_call` | Invoke a runtime tool on a discovered server. |
| `nextjs_docs` | Locate version-matched docs bundled in `node_modules/next/dist/docs/`. |
| `browser_eval` | Point the agent at `agent-browser` for real-browser verification. |

Runtime tools include:

- `get_errors`: current global, browser, and build errors with source-mapped
  stacks.
- `get_logs`: path to development logs containing browser console and server
  output.
- `get_page_metadata`: runtime metadata for the current page; requires an open
  browser session.
- `get_project_metadata`: project path and dev server URL.
- `get_routes`: route tree grouped by router type.
- `get_server_action_by_id`: map a Server Action ID to its source file/export.
- `get_compilation_issues`: module-graph compilation issues; Turbopack only.
- `compile_route`: compile a route without an HTTP request; Turbopack only.
- `get_request_insights`: recent App Router request timelines, server fetches,
  and cache behavior; requires `experimental.requestInsights`.

Next 16.5 adds **Request Insights** (`experimental.requestInsights`) to show
where a slow development request spends time: compilation, module loading, data
fetching, and rendering. The 500 most recent requests are kept in memory.

### Navigation and rendering diagnostics

- **Instant Insights** (16.3) surfaces navigations that are not instant.
- **Navigation Inspector** (16.3) pauses a load/navigation at the shell so the
  loading state can be inspected; prefetching is disabled in development.
- **Turbopack Bundle Analyzer** and `next build --analyze` (16.5) inspect
  production JavaScript/CSS and trace module imports. `next analyze` writes a
  report; build-time analysis matches the production compilation.
- Next.js 16.3+ writes a version-matched `AGENTS.md` block pointing agents to
  bundled docs.

### Failure classes

- **Server/client boundary violations:** importing server-only code into a
  Client Component, using hooks/context in a Server Component, passing
  non-serializable props, or leaking secrets through props.
- **Cache Components validation:** blocking-prerender errors/insights identify
  uncached data or request-time APIs outside Suspense. The error overlay names
  the component and offers cache vs stream fixes. These insights appear in the
  dev overlay/log/MCP, not in the HTTP status.
- **Stale or unexpected cache:** check `use cache`, `cacheLife`, `cacheTag`,
  `'use cache: remote'` vs in-memory storage, invalidation with `updateTag` /
  `revalidateTag(tag, profile)` / `revalidatePath`, and build vs request
  rendering.
- **Hydration mismatch:** server HTML and first client render differ. Find the
  first divergent node; do not suppress blindly.
- **Suspense/loading regressions:** awaiting request data or hooks in the wrong
  component blocks the shell. Use Instant Insights, Navigation Inspector, and
  `@next/playwright`'s `instant()` helper.
- **Build/bundler:** Turbopack is the default; webpack is deprecated. Check
  version-matched docs for config keys and use the compilation MCP tools before
  running full builds while iterating.

## Redux and RTK Query debugging

- `configureStore` enables Redux DevTools support by default in every
  environment; gate it with `devTools: process.env.NODE_ENV !== 'production'`.
  Inspect the action log, state diff, and time-travel history; name actions
  meaningfully.
- RTK 2.15 makes RTK Query runtime state per store. Cross-request or
  cross-test leakage is no longer explained by a shared API closure; inspect
  the specific store and its middleware.
- RTK Query exposes request lifecycle actions and cache state in DevTools.
  RTK 2.14 added `createApiActionSanitizer(api)` (display-only: it appends the
  `(endpointName)` suffix to displayed action types; dispatched actions, payload,
  and meta are unchanged, so it does not redact data) and cache entry
  selectors. Configure custom `devTools.actionSanitizer`/`stateSanitizer`
  hooks to strip sensitive payload, meta, and cache fields; use typed cache
  selectors instead of internal shapes.
- Common failures:
  - missing API reducer or middleware;
  - duplicate server data stored in a slice;
  - incorrect tag invalidation causing refetch storms or no refetch;
  - optimistic update with no rollback;
  - stale closures in listener middleware (RTK 2.16 added `checkCurrent`);
  - timers/subscriptions left behind after tests.
- In Next.js, do not debug client Redux state in Server Components: hooks and
  context do not run there. Check the client boundary first.

## Production debugging and safety

- Emit structured errors with route, release, request ID, and component stack;
  capture source-mapped stacks where supported.
- Use RUM for client errors and Core Web Vitals; correlate with deployed
  release identifiers.
- Treat logs, analytics, and error reports as data egress: redact tokens,
  cookies, passwords, PII, and raw request bodies. Do not paste secrets into
  issues or AI prompts.
- Reproduce with sanitized fixtures. Validate that a "fix" works with production
  builds, caching enabled, and the real reverse-proxy/CDN behavior.
- Add a regression test for the original failure. A fix without verification is
  only a hypothesis.

## Scope boundaries

- **Debugging owns:** the scientific method, evidence collection, tool
  selection, diagnosis, and fix verification across the stack.
- **React, Next.js, Redux Toolkit, RTK Query own:** correct API semantics and
  architecture. Debugging notes should point to those rules rather than
  restating them.
- **Web performance owns:** metric definitions, thresholds, budgets, and
  attribution methodology. Debugging owns using traces and profiles to locate a
  specific regression.
- **Accessibility owns:** behavioral requirements. Debugging owns diagnosing
  why focus, announcements, or semantics fail.

## Anti-patterns to call out

- Shotgun edits without a reproduction or hypothesis.
- Treating a warning as noise and suppressing it.
- Disabling Strict Mode, lint rules, serializability checks, or type checks to
  hide a symptom.
- Concluding "it only happens in dev" without checking Strict Mode causes and
  production builds.
- Debugging with `console.log` inside render on a hot path, altering timing.
- Guessing cache behavior without reading the effective Next.js cache model.
- Inspecting client state from a Server Component.
- Logging secrets, cookies, tokens, or user data.
- Assuming `createApiActionSanitizer` redacts payloads, or shipping production
  builds with Redux DevTools enabled by default.
- Declaring a fix complete without re-running the original scenario and a test.

## Sources

- [React Developer Tools](https://react.dev/learn/react-developer-tools) and
  [React 19.2 Performance Tracks](https://react.dev/blog/2025/10/01/react-19-2)
  (accessed 2026-12-30).
- [React 19.3 release notes](https://react.dev/blog/2026/09/09/react-19-3)
  (accessed 2026-12-30).
- [Next.js MCP server guide](https://nextjs.org/docs/app/guides/mcp)
  (accessed 2026-12-30).
- [Next.js 16.5 release notes](https://nextjs.org/blog/next-16-5) and
  [Next.js 16.3 release notes](https://nextjs.org/blog/next-16-3) (accessed
  2026-12-30).
- [Next.js Cache Components migration guide](https://nextjs.org/docs/app/guides/migrating-to-cache-components)
  (accessed 2026-12-30).
- [Redux Toolkit getting started](https://redux.js.org/toolkit/introduction/getting-started)
  and [Redux Toolkit releases](https://github.com/reduxjs/redux-toolkit/releases)
  (accessed 2026-12-30).
- [`configureStore`](https://redux.js.org/toolkit/api/configureStore) and
  [`createApiActionSanitizer`](https://redux.js.org/toolkit/rtk-query/api/createApiActionSanitizer)
  (accessed 2026-12-30).
