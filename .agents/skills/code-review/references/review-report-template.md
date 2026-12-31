# Code Review: <target>

**Review mode:** PR review | Branch review

**Ready to merge?** Yes | No | With fixes

**Findings:** <N> Critical · <N> Important · <N> Minor

## Summary

<2–3 sentence assessment of what changed, the main risk or strength, and why the verdict is justified.>

## Scope

| Field           | Value                                                                              |
| --------------- | ---------------------------------------------------------------------------------- |
| Target          | <PR #N \| branch name>                                                             |
| Base...head     | `<base-sha>` ... `<head-sha>`                                                      |
| Changes         | <N> commits · <N> files · +<A>/-<D>                                                |
| Reviewers       | <1 reviewer \| 2–5 subagents with scopes>                                          |
| Working tree    | <PR: not applicable \| Branch: committed + staged + unstaged + untracked reviewed> |
| Checks          | <commands/PR checks observed and outcomes; or "Not run: reason">                   |
| Exclusions      | <vendored skills, ignored files, binary/large files skipped>                       |
| Coverage limits | <review passes not completed, missing context, unavailable tooling>                |

## Strengths

- **<area>** — <specific strength with `file:line` reference>

## Issues

If a severity group has no findings, replace its entries with `_None._`; otherwise use numbered findings with `C1`,
`I1`, and `M1` IDs.

### Critical (Must Fix)

1. **C1 — <concise title>**
   - **Where:** `<file>:<line>`
   - **Problem:** <what is wrong>
   - **Impact:** <why it matters>
   - **Evidence:** <code path, failing test, command output, or repository rule>
   - **Fix:** <concrete correction>

### Important (Should Fix)

_None._

### Minor (Nice to Have)

_None._

## Declined to judge

- <behavior considered and set aside> — <reason>

## Recommendations

- <non-blocking improvement>

## Open questions

- <question or assumption for the author; omit when none>
