---
name: debugging
description:
  Use when investigating or fixing frontend bugs — reproducing issues, collecting evidence, git bisect/flaky tests,
  using browser/network tools, CPU profiles, heap snapshots/Detached elements, React DevTools, Next.js server/RSC/MCP
  diagnostics, hydration/Strict Mode/error boundaries/source maps, Redux/RTK Query state inspection, memory leaks,
  production error reporting, or incident response.
---

# Frontend Debugging

**Version:** Cross-framework debugging for React 19.3.1, Next.js 16.5.3, Redux Toolkit 2.17.0, RTK Query, and current
browser DevTools.

Debug by evidence, not guesses: state expected vs actual behavior, reproduce deterministically, collect evidence before
editing, isolate the failing boundary, change one variable, fix the owning layer, and verify with a regression test.
This skill owns investigation and verification; framework semantics stay in their owning skills.

## Project check

Before investigating:

- Capture the environment: exact error text/stack, URL/route, browser/OS, dev vs production build, framework versions,
  and whether the issue appears on initial load, hydration, navigation, interaction, or cache reuse.
- Identify the stack layers present (React, Next.js App Router/Pages Router, Redux/RTK Query, styling, third parties)
  and which owning skill defines correct behavior.
- Check available diagnostics: browser DevTools, source maps, React DevTools, Next.js dev overlay/MCP tools, Redux
  DevTools, logging/error reporting, and relevant tests.
- **Versions and version gate:** record installed React/React DOM, Next.js, Redux Toolkit/RTK Query, TypeScript, and
  browser versions; compare with the verified baseline (React 19.3.x, Next.js 16.5.x, Redux Toolkit 2.17.x, TypeScript
  7.1/≥5.4). If below gate, route the upgrade through the owning skill (`react`, `nextjs`, `redux-toolkit`, `rtk-query`)
  before applying version-specific guidance.
- **Configuration:** inspect `next.config` (`cacheComponents`, `partialPrefetching`, `requestInsights`, debug/MCP
  flags), React Compiler, source maps, Redux DevTools, and bundler settings. For Next.js, read version-matched docs
  bundled under `node_modules/next/dist/docs/` when the installed version differs from latest.
- **Validation commands:** identify the project's test, typecheck, lint, dev, and production build commands
  (`next build && next start`, package manager scripts) and confirm you can run the app locally in the mode that
  reproduces the issue (development Strict Mode vs production build/caches).

## Route the task

| Task                                                                                                                                                          | Reference                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Reproduction, evidence collection, boundary isolation, one-variable hypotheses, git bisect/feature flags/experiment log/flake triage, regression tests        | [investigation-workflow.md](references/investigation-workflow.md) |
| Browser DevTools console/network/sources/elements/accessibility, CPU flame chart/breakpoints/WS/EventStream, throttling/mobile/Safari remote inspection       | [browser-and-network.md](references/browser-and-network.md)       |
| React DevTools, React 19.2 Performance Tracks, 19.3 hydration/Strict Mode effects, component stacks, error boundaries, concurrent rendering                   | [react-debugging.md](references/react-debugging.md)               |
| Next.js 16.5 dev overlay/MCP, Request Insights, Instant/Navigation Inspector, server/RSC/prerender debugging, hydration mismatch, Cache Components validation | [nextjs-debugging.md](references/nextjs-debugging.md)             |
| Redux DevTools, RTK Query cache/actions, per-store isolation, tag invalidation and optimistic update investigation                                            | [state-debugging.md](references/state-debugging.md)               |
| Memory growth, Detached elements/heap snapshots, listener/subscription/timer leaks, cleanup verification                                                      | [memory-and-leaks.md](references/memory-and-leaks.md)             |
| Production source maps, structured logging/redaction, real-device capture, DevTools/MCP supply-chain caution, incident evidence/response                      | [production-debugging.md](references/production-debugging.md)     |

Route one or two references per task. Do not redefine framework semantics here; consult the owning reference when
diagnosing framework behavior.

## Scope and fallback

**Owns:** scientific investigation method, evidence collection, tool selection, boundary isolation, reproduction, and
fix verification across the frontend stack.

**Excludes:** correct framework/library semantics (`react`, `nextjs`, `redux-toolkit`, `rtk-query`, `tailwind-css`),
WCAG criteria (`accessibility`), and performance metric definitions/budgets (`web-performance`). Those skills own what
correct behavior is; this skill owns finding out why it is wrong and proving a fix.

**Optional companions (named, not required):** `react`, `nextjs`, `redux-toolkit`, `rtk-query`, `tailwind-css`,
`accessibility`, `web-performance`. Fallback floor when a companion is unavailable: reproduce with browser DevTools,
narrow to the failing layer using the evidence workflow here, fix the owning code path, and add a regression test; do
not guess framework internals or suppress warnings.

## Validation

- Reproduce the original failure before editing and confirm you can observe it deterministically.
- Add a failing regression test or scripted reproduction, then verify it passes after the fix while the original
  scenario is re-run (including production build where relevant).
- Check for new console errors/warnings and confirm no checks (Strict Mode, lint, type safety, serializability,
  hydration warnings) were disabled to hide the symptom.
- Record evidence/tool outputs that justified the diagnosis; do not claim a fix without re-running the reproduction.
- Redact secrets, tokens, cookies, passwords, and PII from logs, screenshots, and issue reports.
