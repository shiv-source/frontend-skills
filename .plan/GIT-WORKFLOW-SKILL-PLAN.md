# Git Workflow Local Skill Implementation Plan

**Status:** Implemented on `feat/git-workflow-skill`; PR #7 review fixes applied, with final verification recorded in the Validation record.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Add a project-local `git-workflow` skill that enforces branching from
`main`, safe branch naming, Conventional Commits with required bodies, direct-push
protection, use of the repository PR template, updating an open PR after pushes to
its branch, accurate issue links, and explicit issue creation.

**Architecture:** The canonical skill lives at
`.agents/skills/git-workflow/SKILL.md` and is linked into Claude Code through
`.claude/skills/git-workflow -> ../../.agents/skills/git-workflow`. `SKILL.md` is a
compact router with universal rules and the shared branch guard; it routes branching,
commits, pushes, PRs, issue creation, and issue linking to one-level references under
`references/` so a task loads only its needed detail. The executable branch guard is
`.agents/skills/git-workflow/scripts/require-feature-branch.sh`, covered by
`.agents/skills/git-workflow/tests/require-feature-branch.test.sh`. Pushing to a branch
with an open PR routes to both `push.md` and `pull-requests.md`. The skill uses
trigger-only frontmatter, explicit fail-closed command procedures, positive output
contracts, and a rationalization table for rules agents commonly bypass under pressure.

**Tech Stack:** Markdown Agent Skill, Bash, Git, GitHub CLI (`gh`), POSIX symlink,
temporary Git repositories, mock `gh` scenarios, Prettier, and markdownlint.

**Spec:** Approved in conversation on 2026-12-31: project-local location
`.agents/skills/`; `.claude/skills` symlink; rules for `main`, branching, branch
naming, Conventional Commits with body, repository PR-template usage, updating an
existing PR after pushing changes to its branch, issue references, and explicit issue
creation; optimized with five routed references for branching, commits, push, PRs, and
issue creation.

## Global Constraints

- Canonical skill directory: `.agents/skills/git-workflow/` with `SKILL.md`,
  `references/branching.md`, `references/commits.md`, `references/push.md`,
  `references/pull-requests.md`, `references/issue-creation.md`,
  `scripts/require-feature-branch.sh`, and `tests/require-feature-branch.test.sh`.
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
  one-level references; every reference is linked directly from the route table. Use
  the shared tested branch guard instead of duplicating the regex, and route
  push-to-open-PR tasks to both `push.md` and `pull-requests.md`.
- Stage declared files explicitly; do not use `git add -A`, `git add --all`,
  `git add -u`, `git add .`, wildcards, or `git commit -a`/`--all`.
- Do not amend, rebase, or force-push without an explicit request; never run
  force/`--all`/`--mirror` pushes even when asked while they would target `main`.
  Explicit feature-branch force-pushes use `--force-with-lease`, never plain `--force`.

## Review Focus

- Direct push request while checked out on `main`: refuse the push; never redirect it
  to another branch automatically. If on a valid feature branch, stop and require
  explicit confirmation before pushing that branch. If commits already exist on `main`,
  stop and ask before any history rewrite or branch-creation substitute.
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

Record failures and verbatim justifications in temporary execution notes so the skill
can counter them directly. If a baseline already complies with a rule because of existing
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
when to use the skill (creating or continuing branches, staging and committing,
amending, pushing or force-pushing, opening/updating/refreshing PRs, and creating or
linking GitHub issues), and does not summarize the workflow. Include these
non-negotiable rules:

- Never push to `main`, including `git push origin main`, `HEAD:main`,
  `refs/heads/main`, `--all`, and `--mirror`.
- **Starting new work:** require a clean tree, fetch with prune, verify local `main`
  has no commits missing from `origin/main`, and create a branch from `origin/main`;
  never branch from the current feature branch. **Continuing the current task:** stay
  on its existing non-`main` feature branch; do not rebranch mid-task, but require the
  branch name to pass the same format guard.
- Use `<type>/<kebab-case-summary>` with the allowed types plus the shared executable
  guard (`scripts/require-feature-branch.sh`) and 50-character limit before creating,
  pushing, or opening a PR from a branch; reject invalid or existing branch names
  instead of overwriting them.
- Use Conventional Commits with a required body, `Validation:` line, and footers where
  applicable; include `!` and/or `BREAKING CHANGE:` for breaking changes.
- Stage explicit file paths only; never use bulk staging forms. Amend, rebase, and
  force-push only on explicit request; force-push only a feature branch with
  `--force-with-lease`, check pushed state before amend, and never rewrite `main`.
- Push only when explicitly requested, or when an explicit PR creation request requires
  pushing its feature branch; only the current non-`main` branch, with an explicit
  `HEAD:refs/heads/<branch>` refspec and the executable branch guard.
- Use `.github/pull_request_template.md` for every PR body when a PR is requested.
- After pushing to a branch with an open PR, update the PR body (and title if needed)
  to match the pushed head.
- Never invent issue numbers; use `Refs #N` for partial work and `Closes #N` only when
  fully resolved; do not claim issue closure before merge to the default branch. If
  priority is unspecified or the exact priority label is missing, ask; if no priority
  labels exist, ask and never create them; never invent, substitute, or silently omit.
- Keep `SKILL.md` compact and route branching, commit, push, PR, and issue-creation
  detail to the five routed references.

- [x] **Step 2: Write exact procedures and copy-pasteable examples**

Include:

1. **Start/continue decision:** if already on the current task's non-`main` feature
   branch, continue there and validate its name with
   `scripts/require-feature-branch.sh`. For new work, require a clean tree
   (`git status --porcelain` empty), run fail-fast `git fetch --prune origin`, verify
   `origin/main` exists, fail fast when `git rev-list --count origin/main..main` cannot
   be evaluated, stop if local `main` has commits not on `origin/main`, validate the
   new branch name, check local/remote collisions, and create it with
   `git switch --no-track -c <branch> origin/main` with fail-fast handling. Do not
   modify local `main` or guess when fetch fails. If the tree is dirty, stop and ask.
2. **Branch naming:** shared executable guard
   (`scripts/require-feature-branch.sh`), 2–5 word target, valid/invalid examples, and
   collision checks against local and remote branches; reuse the guard for continue,
   create, commit, push, and PR paths.
3. **Committing:** explicit staging (forbid bulk forms including `-u`, `-a`, and
   wildcards), reject pre-staged/unrelated index changes, verify staged paths exactly
   match the declared files, and fail fast on add/commit errors. Keep the staged-diff
   review, message format with optional scope/`!`, allowed types, wrapped required
   body, `Validation:` line, breaking-change rule, footers, `git commit -F -` heredoc
   example, and good/bad message pair. Before amend, reject pre-staged changes and
   check the real remote feature branch fail-closed unless the user explicitly requests
   a force-push.
4. **Pushing:** shared branch guard, forbidden command forms, and
   `git push -u origin "HEAD:refs/heads/$branch"` with fail-fast failure reporting.
   Never push `main`. If the user asks to push `main` while on a valid feature branch,
   explain that `main` is not pushed and require explicit confirmation before pushing
   that feature branch. If on `main`, the tree is dirty, or local `main` has commits not
   on `origin/main`, stop and ask; never create a branch, reset, cherry-pick, or force
   as a substitute. Never substitute `--all`/`--mirror`/force targeting `main`. Explicit
   feature-branch force-push uses `--force-with-lease` with the same guard, never plain
   `--force`. After pushing to a branch with an open PR, use the combined push + PR
   route and refresh the PR.
5. **Pull requests:** read the current template, copy it fail-fast to a body file,
   fill every applicable current section (Summary, Changes, Validation, Repository
   checks, Notes, Reviewer guide, Author pre-review checklist), leave validation boxes
   unchecked and explain when a check was not run, use the commit-header title
   constraints (`<= 72`, lowercase, no period), target base `main` from the feature
   branch, and use `--body-file` rather than an ad hoc body. Explain the local-skill
   exception for the template's `.agents/skills`/`.claude/skills` untouched checkbox and
   the plan-file exception where applicable. Push the feature branch through the guarded
   Push procedure only when an explicit PR creation request requires it. After any push
   to a branch with an open PR, resolve exactly one open PR for `--base main --head
   "$branch"`, rebuild the body from the current template while using the existing body
   as input, refresh body/title, and never claim the PR was updated if `gh` failed.
6. **References and token efficiency:** keep `SKILL.md` compact (universal rules,
   shared branch guard contract, accurate route table, rationalizations); route
   branching to `references/branching.md`, commits to `references/commits.md`, pushes
   to `references/push.md`, PRs to `references/pull-requests.md`, and issue creation to
   `references/issue-creation.md`. Issue linking/closing rules remain in `SKILL.md`.
   Each reference owns its unique procedures and edge cases, loads the shared guard
   script instead of duplicating the regex, does not chain to another reference, and
   preserves all template/update/issue rules and safety checks.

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
and the symlink resolves. Because `.agents/`, `.claude/`, and `.plan/` are excluded from
repository lint/format checks, also run the explicit skill-local commands in the
Validation record on `SKILL.md` and all reference files and inspect them for Markdown
correctness. Verify `SKILL.md` is materially smaller than the pre-split version and
references are loaded on demand.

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
Critical or Important findings and rerun the checks. Early reviews covered branch
guard enforcement, dirty/diverged-main handling, fail-fast fetch, force-push/amend
guards, PR-template edge cases, the PR-update rule, issue links, and the five-reference
token split. A fresh PR #7 review then found 3 Critical, 8 Important, and 4 Minor
findings (pre-staged/amend guards, push-main contradiction, frontmatter triggers,
PR-refresh routing, branching fail-open, push-permission/priority contradictions,
issue/PR fail-fast, stale plan evidence, route wording, guard duplication, template
sections, and PR title/lookup/body); the follow-up commits address them. The final
fresh re-review and its fixes are recorded in git history and the Validation record.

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
  P2 medium, P3 low); if priority is unspecified or the exact label is missing, ask; if no priority labels exist, stop
  and ask whether to proceed without priority; never invent labels, create them implicitly, or silently omit priority.
- [x] PR #7 review fixes added the shared branch guard script/test, fail-closed branch/commit/push/PR/issue procedures,
  accurate combined push + PR routing, and reconciled policy/validation records.
- [x] Dropped `github-workflow.md` and did not keep a separate issue-linking reference per user decisions; issue
  linking/closing rules remain in `SKILL.md`.
- [x] Verified issue creation with mock `gh`: duplicate search returned no match; labels were discovered; issue #102 was
  created with a context/acceptance body via `--body-file` and verified `bug` + `priority: P1` labels; no assignees
  added; working tree clean.
- [x] Stage, validate, commit, push follow-up on `feat/git-workflow-skill`, and refresh PR #7 body.

## Validation record

- **Baseline failures:** direct commit/push to `main`; invalid `feature/` branch type; missing commit bodies; non-conventional `update` message. The PR-template baseline already followed the template; the safety baseline already avoided `git add -A` and force-pushing `main`.
- **Pre-review scenarios:** historical pressure runs informed the original rule set; the old push-main branch-creation behavior was removed by the PR #7 review. Current expectations are the fail-closed branch, commit, push, PR, and issue procedures covered by the commands below.
- **PR #7 review:** found 3 Critical, 8 Important, and 4 Minor findings (pre-staged/amend guards, push-main contradiction, frontmatter triggers, PR-refresh routing, branching fail-open, push-permission/priority contradictions, issue/PR fail-fast, stale plan evidence, route wording, guard duplication, template sections, and PR title/lookup/body). The follow-up commits address them. A fresh final review then found 1 Critical, 4 Important, and 5 Minor findings (configured-upstream amend guard, PR/issue comment-enforced gates, portable guard test, and validation evidence); the Critical/Important fixes are included in the final fix commits, and the 5 Minor items remain non-blocking follow-ups.
- **Token optimization:** final measured `wc -c` values: `SKILL.md` 6,680; `branching.md` 2,756; `commits.md` 4,231; `push.md` 2,306; `pull-requests.md` 5,157; `issue-creation.md` 5,298; all six files total 26,428; references alone total 19,748. Routed loads: `SKILL.md + pull-requests.md` = 11,837; combined push + PR (`SKILL.md + push.md + pull-requests.md`) = 14,143; issue creation (`SKILL.md + issue-creation.md`) = 11,978. During the duplicate-prose trim, the all-six total decreased from 25,089 to 24,042 bytes and references alone decreased from 18,409 to 17,362; the subsequent review fixes increased the final totals above.
- **Checks:** `pnpm run validate:all` excludes `.agents/`, `.claude/`, and `.plan/`, so it does not validate this skill. Commands run and outcomes:
  ```bash
  bash -n .agents/skills/git-workflow/scripts/require-feature-branch.sh \
    .agents/skills/git-workflow/tests/require-feature-branch.test.sh \
    .agents/skills/git-workflow/tests/workflow-guards.test.sh
  bash .agents/skills/git-workflow/tests/require-feature-branch.test.sh
  bash .agents/skills/git-workflow/tests/workflow-guards.test.sh
  pnpm exec prettier --check --ignore-path /dev/null \
    .agents/skills/git-workflow/SKILL.md \
    .agents/skills/git-workflow/references/*.md
  node --input-type=module <<'NODE'
  import { readdirSync } from 'node:fs';
  import { lint } from 'markdownlint/sync';
  const root = '.agents/skills/git-workflow';
  const files = [`${root}/SKILL.md`, ...readdirSync(`${root}/references`).map((f) => `${root}/references/${f}`)];
  const config = {
    default: true,
    MD013: { line_length: 120, code_blocks: false, tables: false, headings: false, strict: false },
    MD024: { siblings_only: true },
    MD033: false,
    MD041: true,
  };
  const result = lint({ files, config });
  let failures = 0;
  for (const [file, errors] of Object.entries(result)) {
    for (const error of errors) {
      failures += 1;
      console.error(`${file}:${error.lineNumber ?? 0} ${error.ruleNames.join('/')} ${error.errorDetail ?? ''}`);
    }
  }
  if (failures) process.exit(1);
  console.log(`Linted ${files.length} files`);
  NODE
  pnpm test
  pnpm run validate:all
  for f in .agents/skills/git-workflow/SKILL.md .agents/skills/git-workflow/references/*.md; do test -f "$f" || exit 1; done
  rg -n '\]\(references/[^)]+\)' .agents/skills/git-workflow/SKILL.md
  readlink .claude/skills/git-workflow
  wc -c .agents/skills/git-workflow/SKILL.md .agents/skills/git-workflow/references/*.md
  ```
  Outcomes: syntax check passed; 10 branch-guard cases passed; 20 workflow-guard checks passed; Prettier reported all matched files formatted; markdownlint linted 6 files with 0 errors; `pnpm test` passed 176/176; `pnpm run validate:all` passed with the pre-existing `skills/react/references/hooks-and-effects.md` budget warning (8,820 chars vs target 8,800); all five routes resolve; symlink prints `../../.agents/skills/git-workflow`.
- **Scenario-tested:** `bash .agents/skills/git-workflow/tests/workflow-guards.test.sh` passed 20/20 in temporary repositories with mock `gh`: missing `origin/main`, failed fetch, and failed `git rev-list` stop branch start; pre-staged unrelated file, failed `git add`, and mismatched staged paths stop commits; pushed-branch-no-upstream, deleted/different configured upstream, and failed remote lookup stop amends; unfilled PR create/update, multiple open PRs, and `gh pr edit` failure stop PR refresh; issue duplicate result, label lookup failure, and placeholder/unconfirmed priority stop before create, while confirmed `feature-request` + `priority: P2` labels are passed with only the returned URL reported.
- **Documented/static:** route-link `rg` checks and the symlink `readlink` print passed; the workflow-guard test's static assertions verify the push-main confirmation, combined push + PR route, and `feature-request` in the issue type-label list; the explicit force-push amend bypass is documented in `commits.md`; manual body-fill steps are guarded by the executable template/title/body checks exercised above.
- **Follow-up:** added and routed `issue-creation.md` with the `priority: P0`–`P3` table and verified-label rules; dropped `github-workflow.md` (item 2) and removed the separate issue-linking reference per user decisions; PR #7 review fixes, including the final-review amend/PR/issue guard fixes and portable workflow-guard test, are recorded in the commits and this validation record.
