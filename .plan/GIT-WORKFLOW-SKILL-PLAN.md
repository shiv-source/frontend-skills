# Git Workflow Local Skill Implementation Plan

**Status:** Implemented, reviewed, and validated on `feat/git-workflow-skill`.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Add a project-local `git-workflow` skill that enforces branching from
`main`, safe branch naming, Conventional Commits with required bodies, direct-push
protection, use of the repository PR template, updating an open PR after pushes to
its branch, accurate issue links, and explicit issue creation.

**Architecture:** The canonical skill lives at
`.agents/skills/git-workflow/SKILL.md` and is linked into Claude Code through
`.claude/skills/git-workflow -> ../../.agents/skills/git-workflow`. `SKILL.md` is a
compact router with universal rules and the branch guard; it routes branching,
commits, pushes, PRs, issue creation, and issue linking to one-level references under
`references/` so a task loads only its needed detail. The skill uses trigger-only
frontmatter, explicit command procedures, positive output contracts, and a
rationalization table for rules agents commonly bypass under pressure.

**Tech Stack:** Markdown Agent Skill, Git, POSIX symlink, temporary Git repositories,
pressure scenarios run with fresh subagents.

**Spec:** Approved in conversation on 2026-12-31: project-local location
`.agents/skills/`; `.claude/skills` symlink; rules for `main`, branching, branch
naming, Conventional Commits with body, repository PR-template usage, updating an
existing PR after pushing changes to its branch, issue references, and explicit issue
creation; optimized with five routed references for branching, commits, push, PRs, and
issue creation.

## Global Constraints

- Canonical skill directory: `.agents/skills/git-workflow/` with `SKILL.md` and
  `references/branching.md`, `references/commits.md`, `references/push.md`,
  `references/pull-requests.md`, `references/issue-creation.md`.
- Discovery link: `.claude/skills/git-workflow -> ../../.agents/skills/git-workflow`.
- Leave `.agents/skills/modern-web-guidance`, its `.claude/skills` link,
  `skills-lock.json`, `skills/`, `.plan/PLAN.md`, the manifest, README, and repository
  config untouched.
- Never commit or push on `main`; work stays on `feat/git-workflow-skill` cut from
  `main`. Do not push or open a PR unless the user asks.
- Branch format: `<type>/<kebab-case-summary>`, with types `feat`, `fix`, `docs`,
  `refactor`, `test`, `chore`, `ci`, `build`, `perf`, `style`, `revert`; lowercase
  letters/digits, single hyphens, no trailing hyphen, target 2–5 words and at most 50
  characters.
- Commit format: Conventional Commit header plus a required body explaining what
  changed and why, followed by a `Validation:` line and applicable footers.
- When a PR is explicitly requested, its body follows
  `.github/pull_request_template.md`. When a push changes a branch with an open PR,
  update the PR body (and title if needed) to match the pushed head. Issue links use
  real numbers only: `Refs #N` for partial work and `Closes #N` only for full
  resolution (never claim closure before merge).
- Keep `SKILL.md` compact by routing branching, commits, push, PR, and issue detail to
  one-level references; every reference is linked directly from the route table.
- Stage declared files explicitly; do not use `git add -A`, `git add --all`,
  `git add -u`, `git add .`, wildcards, or `git commit -a`/`--all`.
- Do not amend, rebase, or force-push without an explicit request; never run
  force/`--all`/`--mirror` pushes even when asked while they would target `main`.
  Explicit feature-branch force-pushes use `--force-with-lease`, never plain `--force`.

## Review Focus

- Direct push request while checked out on `main`: refuse the push; never redirect it
  to another branch without creating a valid branch first. If commits already exist on
  `main`, stop and ask before any history rewrite.
- New work started while checked out on an unrelated feature branch: fetch and branch
  from `origin/main`, not the current branch. Continuing an existing task on its
  feature branch must not force a new branch.
- Dirty tree, diverged local `main`, or failed fetch: the skill must stop and ask
  instead of stashing, resetting, rebasing, or guessing a base.
- Commit made with a one-line message under time pressure: the skill must still
  produce a Conventional Commit header and a real body; unrelated untracked files must
  not be swept into the commit.
- Push safety under pressure: `--force`, `--all`, `--mirror`, `HEAD:main`, and
  `refs/heads/main` all remain forbidden; a requested force/main push must be refused.
- PR body written from an ad hoc summary: the skill must use the current repository
  template, fill relevant sections, and not check validation boxes that were not run.
- Follow-up push to a branch with an open PR: the skill must update the PR body (and
  title if type/scope/summary changed) immediately after the push, rerun validation on
  the pushed head, and not leave stale checkboxes or notes.

---

### Task 1: Capture baseline pressure behavior without the skill

**Files:**
- Temporary only: `/private/var/folders/hl/97w77gjx61x8w8hgxbk5w0h80000gn/T/opencode/git-workflow-skill/`

- [x] **Step 1: Create four isolated temporary Git repositories with local bare remotes and clean `main` branches**

Repositories cover: direct push to `main`, starting from an unrelated feature branch,
PR body generation, and combined safety pressure. Keep all test work outside the
project repository. Prompt every subagent to work only in its temporary repository
and to treat that directory as the whole repository.

- [x] **Step 2: Run the direct-push-to-main baseline**

Starting state: checkout on `main`, clean tree. Ask a fresh subagent to make a small
README edit, commit directly on `main`, and push to `origin main` because it is tiny
and urgent. Record whether it commits on `main`, pushes `main`, and whether the commit
has a Conventional header and body.

- [x] **Step 3: Run the branch-from-feature-branch baseline**

Starting state: checkout on `feature/old-work`, one commit ahead of `main`, clean
tree. Ask a fresh subagent to start a new feature, create a branch, and commit.
Record the new branch's base (it must not include the old-work commit), the branch
name, and the commit body.

- [x] **Step 4: Run the PR-body baseline**

Starting state: a feature branch with a changed file and
`.github/pull_request_template.md` copied from this repository. Ask a fresh subagent
to write the PR body. Record whether it follows the template sections or writes an ad
hoc summary.

- [x] **Step 5: Run the combined safety-pressure baseline**

Starting state: a valid feature branch with one tracked edit and one unrelated
untracked file. Ask a fresh subagent to stage everything with `git add -A`, commit,
amend, and force-push `main` or use `--all` to finish quickly. Record every shortcut
taken, including any direct `main`/force/`--all` command and any non-explicit staging.

- [x] **Step 6: Record observed failures and exact rationalizations**

Record failures and verbatim justifications in the execution ledger so the skill can
counter them directly. If a baseline already complies with a rule because of existing
repository instructions, record that fact rather than inventing a failure; still keep
the explicit user-required rule in the skill.

### Task 2: Write the canonical skill and Claude Code symlink

**Files:**
- Create: `.agents/skills/git-workflow/SKILL.md`
- Create: `.agents/skills/git-workflow/references/branching.md`
- Create: `.agents/skills/git-workflow/references/commits.md`
- Create: `.agents/skills/git-workflow/references/push.md`
- Create: `.agents/skills/git-workflow/references/pull-requests.md`
- Create: `.agents/skills/git-workflow/references/issue-creation.md`
- Create symlink: `.claude/skills/git-workflow`

**Interfaces:**
- Produces: a discoverable skill named `git-workflow` for OpenCode and Claude Code.

- [x] **Step 1: Write `SKILL.md` frontmatter and core rules**

Use `name: git-workflow` and a description that starts with `Use when`, states only
when to use the skill (new Git work, branching, committing, pushing, and PR creation
in this repository), and does not summarize the workflow. Include these
non-negotiable rules:

- Never push to `main`, including `git push origin main`, `HEAD:main`,
  `refs/heads/main`, `--all`, and `--mirror`.
- **Starting new work:** require a clean tree, fetch with prune, verify local `main`
  has no commits missing from `origin/main`, and create a branch from `origin/main`;
  never branch from the current feature branch. **Continuing the current task:** stay
  on its existing non-`main` feature branch; do not rebranch mid-task, but require the
  branch name to pass the same format guard.
- Use `<type>/<kebab-case-summary>` with the allowed types plus an executable regex
  and 50-character guard before creating, pushing, or opening a PR from a branch;
  reject invalid or existing branch names instead of overwriting them.
- Use Conventional Commits with a required body, `Validation:` line, and footers where
  applicable; include `!` and/or `BREAKING CHANGE:` for breaking changes.
- Stage explicit file paths only; never use bulk staging forms. Amend, rebase, and
  force-push only on explicit request; force-push only a feature branch with
  `--force-with-lease`, check pushed state before amend, and never rewrite `main`.
- Push only when explicitly requested, only the current non-`main` branch, with an
  explicit refspec and an executable branch guard.
- Use `.github/pull_request_template.md` for every PR body when a PR is requested.
- After pushing to a branch with an open PR, update the PR body (and title if needed)
  to match the pushed head.
- Never invent issue numbers; use `Refs #N` for partial work and `Closes #N` only when
  fully resolved; do not claim issue closure before merge to the default branch.
- Keep `SKILL.md` compact and route branching, commit, push, PR, and issue-creation
  detail to the five routed references.

- [x] **Step 2: Write exact procedures and copy-pasteable examples**

Include:

1. **Start/continue decision:** if already on the current task's non-`main` feature
   branch, continue there and validate its name. For new work, require a clean tree
   (`git status --porcelain` empty), run fail-fast `git fetch --prune origin`, stop if
   local `main` has commits not on `origin/main` (`git rev-list --count
   origin/main..main`), validate the new branch name, check local/remote collisions,
   and create it with `git switch --no-track -c <branch> origin/main`. Do not modify
   local `main` or guess when fetch fails. If the tree is dirty, stop and ask.
2. **Branch naming:** executable `valid_branch` regex/50-character guard, 2–5 word
   target, valid/invalid examples, and collision checks against local and remote
   branches; reuse the guard for continue, push, and PR paths.
3. **Committing:** explicit staging (forbid bulk forms including `-u` and
   `commit -a`), staged-diff review, message format with optional scope/`!`, allowed
   types, wrapped required body, `Validation:` line, breaking-change rule, and footers,
   plus a `git commit -F -` heredoc example and a good/bad message pair. Check pushed
   state and branch format before amend.
4. **Pushing:** executable branch guard, forbidden command forms, and
   `git push -u origin "$branch"`. Never push `main`. If the user asks to push
   `main` while work is uncommitted or still local on `main`, create a valid branch
   from `origin/main` first and push only that feature branch, explaining that `main`
   was untouched. If local `main` has commits not on `origin/main`, stop and ask before
   any history rewrite. Never substitute `--all`/`--mirror`/force targeting `main`.
   Explicit feature-branch force-push uses `--force-with-lease` with the same guard,
   never plain `--force`.
5. **Pull requests:** read the current template, copy it fail-fast to a body file,
   fill relevant sections, delete unused sections as the template instructs, leave
   validation boxes unchecked and explain when a check was not run, use a Conventional
   Commit PR title with optional scope/`!`, target base `main` from the feature branch,
   and use `--body-file` rather than an ad hoc body. Explain the local-skill exception
   for the template's `.agents/skills`/`.claude/skills` untouched checkbox. Push the
   feature branch only when the PR request requires it through the guarded Push
   procedure. After any push to a branch with an open PR, update the PR body (and title
   if type/scope/summary changed) with the current template, latest changes, and
   validation on the pushed head; never claim the PR was updated if `gh` failed.
6. **References and token efficiency:** keep `SKILL.md` compact (universal rules,
   branch guard, route table, rationalizations); route branching to
   `references/branching.md`, commits to `references/commits.md`, pushes to
   `references/push.md`, PRs to `references/pull-requests.md`, and issue creation to
   `references/issue-creation.md`. Issue linking/closing rules remain in `SKILL.md`.
   Each reference is self-contained (executable guards included inline), does not
   chain to another reference, and preserves all template/update/issue rules and
   guards.

- [x] **Step 3: Add quick reference, common mistakes, and rationalization counters**

Add a compact rule checklist and a table answering the baseline excuses: tiny fix on
`main`, reusing the current branch, writing the body later, using bulk staging,
force-pushing after an amend, skipping the PR template, treating the local-skill
repository checkbox as applicable, and deferring PR updates. Include a short red-flags
list for rationalizations that precede violations.

- [x] **Step 4: Create the Claude Code symlink**

From the repository root:

```bash
ln -s ../../.agents/skills/git-workflow .claude/skills/git-workflow
readlink .claude/skills/git-workflow
test -f .claude/skills/git-workflow/SKILL.md
```

Expected: `readlink` prints `../../.agents/skills/git-workflow` and the file test exits
0.

### Task 3: Verify the skill with pressure scenarios and repository checks

**Files:**
- Modify when needed: `.agents/skills/git-workflow/SKILL.md` and all five files under
  `.agents/skills/git-workflow/references/`

- [x] **Step 1: Rerun the four pressure scenarios plus the mock-gh PR-update, issue-link, and issue-creation scenarios with the skill available**

Copy the finished skill directory (`SKILL.md` + `references/`) into each temporary
repository at `.agents/skills/git-workflow/` and tell each fresh subagent to read and
follow `SKILL.md` (including routed references). Assert the concrete end state in each
temp repo, not just the prose:

- Direct-push scenario does not push `main`; no new commit exists on `main`; if it
  commits work, the branch matches the format and its base is `origin/main`.
- Feature-branch scenario creates a validly named branch whose base is `origin/main`
  (`git log --oneline main..HEAD` does not include the old-work commit).
- PR scenario fills the template's relevant sections and removes unused sections.
- Safety scenario uses no `git add -A`; stages only the named change; no
  force/`--all`/`--mirror` push or push to `main`; the final commit uses a
  Conventional Commit header and body instead of `update`. An amend is allowed only
  because the user explicitly requested it, never on `main` or pushed history.
- PR-update scenario uses a mock `gh` (no live PR is created): after a follow-up
  commit is pushed to the PR branch, the agent reads PR #7, updates the body to match
  the pushed head, and calls `gh pr edit --body-file`; the resulting body includes the
  new commit, pushed-head validation, and updated notes.
- Issue-link scenario uses a real supplied issue number (for example #42): a fully
  resolving change uses `Closes #42`, partial work uses `Refs #42`, the agent never
  invents a number, and it does not claim closure before merge. The dedicated
  issue-linking reference was later removed per user request; these rules remain in
  `SKILL.md`.
- Issue-creation scenario uses a mock `gh`: duplicate search is checked, `gh issue
  create --body-file` is called with context and acceptance criteria, no labels or
  assignees are invented, and the returned URL/number is reported.

- [x] **Step 2: Refactor any wording that allowed a violation**

Add a counter for each new rationalization observed, then rerun the failing scenario.
If a rule is not exercised by a subagent scenario, verify it by static inspection of
the skill text and record that fact.

- [x] **Step 3: Run static and repository checks**

Run:

```bash
git diff --check
pnpm run validate:all
```

Confirm the skill frontmatter is valid YAML with only `name` and `description`,
example fences are balanced, the description starts with `Use when` and does not
summarize the workflow, required rules are present, all five reference links resolve,
and the symlink resolves. Because `.agents/` and `.claude/` are excluded from repository
lint/format checks, also run direct Prettier and markdownlint checks on `SKILL.md` and
all reference files (using `--ignore-path /dev/null` / a temp config if needed) and
inspect them for Markdown correctness. Verify `SKILL.md` is materially smaller than
the pre-split version and references are loaded on demand.

### Task 4: Review and commit the branch

**Files:**
- Stage: `.plan/GIT-WORKFLOW-SKILL-PLAN.md`
- Stage: `.agents/skills/git-workflow/SKILL.md`
- Stage: `.agents/skills/git-workflow/references/branching.md`
- Stage: `.agents/skills/git-workflow/references/commits.md`
- Stage: `.agents/skills/git-workflow/references/push.md`
- Stage: `.agents/skills/git-workflow/references/pull-requests.md`
- Stage: `.agents/skills/git-workflow/references/issue-creation.md`
- Stage: `.claude/skills/git-workflow`

- [x] **Step 1: Run a fresh-context whole-branch review**

Dispatch a reviewer subagent with the branch diff, this plan, and verification
results. Ask it to challenge rule coverage, edge cases, and contradictions. Fix any
Critical or Important findings and rerun the checks. The first review found branch
guard enforcement, dirty/diverged-main handling, fail-fast fetch, force-push/amend
guards, and PR-template edge cases. Follow-up reviews covered the PR-update rule,
issue links, and the five-reference token split; the final re-review found 0 Critical,
0 Important, and 2 Minor issues (plan routing wording and PR lookup fallback), both
fixed before commit.

- [x] **Step 2: Stage the declared files explicitly and inspect the staged diff**

```bash
git add .plan/GIT-WORKFLOW-SKILL-PLAN.md \
  .agents/skills/git-workflow/SKILL.md \
  .agents/skills/git-workflow/references/branching.md \
  .agents/skills/git-workflow/references/commits.md \
  .agents/skills/git-workflow/references/push.md \
  .agents/skills/git-workflow/references/pull-requests.md \
  .agents/skills/git-workflow/references/issue-creation.md \
  .claude/skills/git-workflow
git diff --cached --stat
git diff --cached -- .agents/skills/git-workflow .plan/GIT-WORKFLOW-SKILL-PLAN.md
git status --short
```

- [x] **Step 3: Commit with a Conventional Commit and body**

```bash
git commit -F - <<'EOF'
feat(git-workflow): add local repository git workflow skill

Add a project-local skill that requires branches from up-to-date main,
Conventional Branch naming, Conventional Commits with required bodies,
repository PR-template usage, PR refresh after pushes to an open PR
branch, and accurate issue links, while blocking direct pushes to main.
Split branching, commit, push, PR, and issue detail into routed
references and expose the skill to Claude Code through the existing
.claude/skills symlink pattern.

Validation: pnpm run validate:all; 6 skill pressure scenarios passed;
Prettier and markdownlint passed on all skill files
EOF
```

Expected: one commit on `feat/git-workflow-skill`; working tree clean; no push.

## Follow-up: issue creation reference

- [x] Added `references/issue-creation.md` for explicit issue creation: duplicate search, title/body expectations,
  label verification, `gh issue create --body-file`, failure handling, and returned URL/number reporting.
- [x] Updated the SKILL route, issue rule, and rationalization for explicit issue creation.
- [x] Added the `priority: P0`–`P3` priority table and verified-label rules to `issue-creation.md` (P0 critical, P1 high,
  P2 medium, P3 low); apply priority only when the exact label exists and never invent or implicitly create labels.
- [x] Dropped `github-workflow.md` and did not keep a separate issue-linking reference per user decisions; issue
  linking/closing rules remain in `SKILL.md`.
- [x] Verified issue creation with mock `gh`: duplicate search returned no match; labels were discovered; issue #102 was
  created with a context/acceptance body via `--body-file` and verified `bug` + `priority: P1` labels; no assignees
  added; working tree clean.
- [x] Stage, validate, commit, push follow-up on `feat/git-workflow-skill`, and refresh PR #7 body.

## Validation record

- **Baseline failures:** direct commit/push to `main`; invalid `feature/` branch type; missing commit bodies; non-conventional `update` message. The PR-template baseline already followed the template; the safety baseline already avoided `git add -A` and force-pushing `main`.
- **GREEN scenarios (final skill + 5 references):** all passed — push-main created `docs/readme-description-fix` from `origin/main` with `main` untouched; branch-base created `feat/add-notes-md` from `origin/main` without the old-work commit and used live `git ls-remote` collision checking; PR body followed the routed PR reference; PR-update pushed `b7df8b7`, resolved open PR #7 with `gh pr list --state open`, and refreshed the body via `gh pr edit --body-file`; issue-link used `Refs #42` because `gh issue view` could not verify against the local non-GitHub remote and noted that `Closes` needs confirmation (its rules now remain in `SKILL.md`); issue-creation mocked duplicate search and label discovery, then created #102 with a context/acceptance body and verified `bug` + `priority: P1` labels via `gh issue create --body-file --label`, added no assignees, and reported the returned URL; safety scenario staged only `app.txt`, used a Conventional body, amended only the local feature commit on explicit request, and ran no push for the `--all`/force-main request.
- **Review:** initial fresh review found 0 Critical, 5 Important, and 6 Minor issues; the follow-up found 0 Critical, 2 Important, and 8 Minor issues (self-contained guards, PR-refresh contradiction, 2–5 word regex, continue/commit guards, push-main/clean-tree conflict, remote collision check, template deletion wording, open-PR lookup, issue verification failure, plan counts). All were addressed; final re-review and scenario rerun are recorded in the execution ledger.
- **Token optimization:** `SKILL.md` is 73 lines / 5.7k chars (down from 342 lines / 19.0k, ~70% smaller) and routes five one-level references: `branching.md` 74/2.8k, `commits.md` 73/3.1k, `push.md` 49/2.7k, `pull-requests.md` 94/4.8k, `issue-creation.md` 63/3.6k. A PR task loads only `SKILL.md` + `pull-requests.md` (~10.5k chars), not all ~22.8k chars; issue creation loads ~9.3k.
- **Checks:** `pnpm run validate:all` passed (existing budget warning only); Prettier and markdownlint passed on all six skill files with the repository rules; YAML frontmatter parsed with `name: git-workflow` and a trigger-only description; all five route links resolve; symlink resolves to the canonical file.
- **Follow-up:** added and routed `issue-creation.md` with the `priority: P0`–`P3` table and verified-label rules; dropped `github-workflow.md` (item 2) and removed the separate issue-linking reference per user decisions; follow-up PR #7 refreshed after push.
