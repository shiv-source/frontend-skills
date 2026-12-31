# Issue Linking

## Read this when

Use when linking or closing existing GitHub issues in a branch, commit, or PR, or when choosing between `Refs` and
closing keywords such as `Closes`. Creating a new issue is a separate task; use the issue-creation route in `SKILL.md`.

## Rules

- Never invent, guess, or renumber an issue. Use only a number from the user or repository context.
- When `gh` is available, verify with `gh issue view <number> --json number,title,state`:
  - If the lookup reports not found, ask before referencing the issue at all.
  - If the issue is already closed, ask before using a closing keyword; `Refs` can still link a related closed issue
    when the user intends it.
  - If verification fails (network/auth), use only a user-supplied number as `Refs`; ask before using `Closes` or omit
    the link until the issue is verified.
- Branch names may include the issue number as a kebab-case segment: `fix/123-login-timeout`. Never use `#` in a branch
  name; the branch must still pass the branch guard in `SKILL.md`.
- Commit footers go after a blank line, one line per issue:
  - `Refs #123` for partial or intermediate work.
  - `Closes #123` only when the commit/PR fully resolves the issue. GitHub also accepts `Fixes #123` and
    `Resolves #123`; prefer `Closes` here.
- In PR bodies, put `Closes #123` in Summary or Notes when merging fully resolves the issue; use `Refs #123` for related
  or partial work. Keep the template's `Task` line for a plan task ID, not an issue-closing keyword.
- Closing keywords take effect only when the commit or PR reaches the default branch (normally PR merge). Do not claim
  an issue is closed from a feature-branch mention alone.
- If no issue applies, omit the footer; never leave `Closes #<number>` placeholders.

## Commit example

```text
fix(auth): handle expired refresh tokens

Refresh tokens expiring mid-request now trigger one retry instead of
a logout loop.

Validation: pnpm test -- auth; pnpm run typecheck

Refs #456
Closes #123
```

## PR description example

```markdown
## Summary

Handle expired refresh tokens during in-flight requests.

- **Task:** N/A
- **Type:** fix
- **Scope:** Auth request retry

Closes #123 Refs #456
```

## Validation

- `git log -1 --format=%B` shows the intended footer with the real issue number.
- `gh issue view <number> --json number,title,state` confirms issue state when available.
- The PR body links the issue without replacing template structure or ticking unrun validation boxes.
- Do not claim closure before merge to the default branch.
