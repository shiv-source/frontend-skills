---
title: Debugging Skill Design
description: Design record for the evidence-first cross-framework frontend debugging skill and its tooling boundaries.
status: approved
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - design
  - debugging
related:
  - docs/research/debugging.md
  - docs/skill-architecture.md
  - docs/authoring.md
---

# Debugging Skill Design

## Intent

Add a framework-neutral `debugging` skill for investigating and fixing frontend bugs. Debug by evidence, not guesses:
state expected versus actual behavior, reproduce deterministically, collect evidence before editing, isolate the failing
boundary, change one variable, fix the owning layer, and verify with a regression test. This skill owns investigation
and verification; framework semantics stay in their owning skills.

Implemented at [skills/debugging/SKILL.md](../../skills/debugging/SKILL.md).

## Goals

- Cover reproduction, evidence collection, boundary isolation, one-variable hypotheses, bisect/flake triage, and
  regression tests.
- Provide current tooling guidance for browser DevTools, React 19 debugging, Next.js 16.5 diagnostics, Redux/RTK Query
  state, memory/leaks, and production/incident debugging.
- Require a project check for environment, stack layers, available diagnostics, installed versions, configuration, and
  validation commands.
- Keep debugging framework-aware without redefining framework or library semantics.
- Protect secrets, tokens, cookies, and PII in logs, screenshots, and reports.
- Remain self-contained with named optional companions and a fallback floor.

## Non-goals

- Defining correct React, Next.js, Redux, RTK Query, Tailwind, accessibility, or performance behavior.
- Teaching application architecture, fixing unrelated bugs, or suppressing warnings to make symptoms disappear.
- Assuming a framework version below the verified baseline without routing through the owning upgrade guidance.
- Debugging non-web runtimes or providing vendor-specific analytics setup.

## Anti-goals

The skill fails if it:

- guesses at a cause or edits code before reproducing the failure deterministically;
- changes multiple variables at once or skips evidence collection and fix verification;
- disables lint, type checks, Strict Mode, serializability, or hydration warnings to hide a symptom;
- redefines framework semantics instead of consulting the owning skill or framework documentation;
- exposes secrets, tokens, cookies, passwords, or PII in logs, screenshots, or issue reports;
- treats DevTools or MCP tools as trusted without supply-chain and data-handling caution;
- claims a fix without re-running the reproduction or adding a regression test;
- links to a sibling skill or requires a companion.

## Constraints

- Baseline: React 19.3.1, Next.js 16.5.3, Redux Toolkit 2.17.0, RTK Query, TypeScript 7.1.2/≥ 5.4, and current browser
  DevTools.
- For Next.js, prefer version-matched docs bundled under `node_modules/next/dist/docs/` when the installed version
  differs from latest.
- References are flat files under `references/`, routed once from `SKILL.md`, and stay within repository budgets.
- Tooling and version claims are backed by [docs/research/debugging.md](../research/debugging.md) and official browser,
  React, Next.js, and Redux sources.

## Approaches considered

1. **Flat references split by investigation phase and stack layer. Chosen.** Separates the general investigation
   workflow, browser/network tools, React debugging, Next.js debugging, state debugging, memory/leaks, and production
   debugging.
2. **One browser DevTools guide.** Rejected: React, Next.js, Redux, memory, and production evidence require distinct
   workflows and tools.
3. **Framework-specific debugging skills.** Rejected: the investigation method is shared, and framework semantics are
   already owned by framework skills.

## Skill structure

```text
skills/debugging/
  SKILL.md
  references/
    investigation-workflow.md
    browser-and-network.md
    react-debugging.md
    nextjs-debugging.md
    state-debugging.md
    memory-and-leaks.md
    production-debugging.md
```

| Reference                   | Responsibility                                                                                                                           |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `investigation-workflow.md` | Reproduction, evidence collection, boundary isolation, hypotheses, bisect/flake triage, experiment log, regression tests.                |
| `browser-and-network.md`    | Console/network/sources/elements/accessibility, CPU profiles, breakpoints, WS/EventStream, throttling, remote inspection.                |
| `react-debugging.md`        | React DevTools, Performance Tracks, hydration/Strict Mode effects, component stacks, error boundaries, concurrent rendering.             |
| `nextjs-debugging.md`       | Dev overlay/MCP, Request Insights, Instant/Navigation Inspector, server/RSC/prerender debugging, hydration mismatches, Cache Components. |
| `state-debugging.md`        | Redux DevTools, RTK Query cache/actions, per-store isolation, tag invalidation, optimistic update investigation.                         |
| `memory-and-leaks.md`       | Memory growth, detached elements, heap snapshots, listeners/subscriptions/timers, cleanup verification.                                  |
| `production-debugging.md`   | Source maps, structured logging/redaction, real-device capture, supply-chain caution, incident evidence/response.                        |

## Ownership and routing

- `debugging` owns the scientific investigation workflow, evidence collection, tool selection, boundary isolation,
  reproduction, and fix verification across the frontend stack.
- `react`, `nextjs`, `redux-toolkit`, `rtk-query`, `tailwind-css`, `accessibility`, and `web-performance` own what
  correct behavior is; debugging uses them as references when diagnosing framework behavior.
- `SKILL.md` routes one or two references per task and keeps a browser-DevTools fallback when companions are
  unavailable.

## Validation

- Reproduce the original failure before editing and confirm deterministic observation.
- Add a failing regression test or scripted reproduction, then verify it passes after the fix and re-run the original
  scenario, including production build where relevant.
- Check for new console errors/warnings and confirm no checks were disabled to hide the symptom.
- Record evidence/tool outputs that justified the diagnosis; do not claim a fix without re-running reproduction.
- Redact secrets and PII from logs, screenshots, and issue reports.
- Validate the skill with the repository validator and verify tooling/version claims against official sources.
