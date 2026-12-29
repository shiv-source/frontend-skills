# Skill Conventions

**Verified:** 2026-12-30  
**Scope:** directory layout, frontmatter, progressive disclosure, and repository
placement for the eight authored skills.

## Repository observations

- `skills/` exists and is empty.
- `.agents/skills/modern-web-guidance/` contains a vendored third-party skill.
  `skills-lock.json` records its source, commit, hash, and path.
- `.claude/skills/modern-web-guidance` is a symlink to
  `../../.agents/skills/modern-web-guidance`.
- `.gitignore` currently ignores `.plans/`, where the original task brief was
  moved to `.plans/task.md`.
- Git was initialized on branch `main` during planning. The existing scaffold
  is recorded in a baseline commit before authored work begins.
- The implementation plan lives at `.plan/PLAN.md`.

These files are existing local state. The vendored skill and lockfile must not
be modified as part of authoring the eight skills.

## Upstream Agent Skills contract

A skill is a directory containing at least `SKILL.md`. Optional conventional
directories are `references/`, `scripts/`, and `assets/`.

### Required frontmatter

| Field | Requirement |
| --- | --- |
| `name` | 1–64 characters; lowercase `a-z`, digits, and hyphens only; no leading/trailing hyphen; no consecutive hyphens; must match the directory name. |
| `description` | 1–1024 characters; non-empty; describe what the skill does and when to use it, including trigger keywords. |

Optional fields are `license`, `compatibility` (≤ 500 characters),
`metadata` (string-to-string map), and experimental `allowed-tools`. Most skills
do not need `compatibility`.

### Progressive disclosure

- Metadata (`name`, `description`) is loaded at startup for discovery.
- The `SKILL.md` body should stay under 500 lines and under roughly 5,000
  tokens. It holds judgment and routing, not reference depth.
- `references/`, `scripts/`, and `assets/` load only when a task needs them.
- Files referenced from `SKILL.md` should be one level deep, and links should be
  relative to the skill root.

The reference validator is `skills-ref validate ./my-skill` from the Agent
Skills project. Repository-specific checks are still needed for size budgets,
source sections, and cross-skill independence.

## Repository decisions

1. **Authored skills live under `skills/<name>/`.** Use the task's exact names:
   `react`, `nextjs`, `accessibility`, `web-performance`, `redux-toolkit`,
   `rtk-query`, `tailwind-css`, and `debugging`.
2. **Installed/local skills stay under `.agents/skills/`.** Do not move the
   vendored `modern-web-guidance` skill, edit its lock entry, or use that
   directory as the authoring location.
3. **Do not create `.claude/skills` entries for product skills** unless the user
   asks for local discovery. The existing `.claude` link belongs to the vendored
   skill; authored skills are consumed from `skills/` or installed by users.
4. **Use the portable Agent Skills format.** No Claude-only features are
   required. Markdown links and relative paths must work in any compatible
   agent.
5. **Each skill installs and works alone.** A skill may mention an optional
   companion by name, but it must not require a sibling skill to exist, link
   outside its own directory, or copy another skill's full body of knowledge.
6. **One level of references.** `SKILL.md` routes to every reference directly.
   References do not chain into other references.
7. **No shared hidden core skill.** The deliverable is exactly eight
   self-contained skills; shared concepts are owned by the skill best positioned
   to maintain them and linked as optional handoffs.

## Proposed file shape

```text
skills/<name>/
├── SKILL.md
└── references/
    ├── <focused-topic>.md
    └── <focused-topic>.md
```

Every reference should open with `## Read this when`, carry a `**Version:**`
line, and end with `## Sources`. Every reference must be linked from the owning
`SKILL.md`.

## Sources

- [Agent Skills specification](https://agentskills.io/specification) — layout,
  frontmatter limits, progressive disclosure, and file references (accessed
  2026-12-30).
- Local repository: `.agents/skills/modern-web-guidance/SKILL.md`,
  `skills-lock.json`, `.claude/skills/modern-web-guidance`, `.gitignore`
  (inspected 2026-12-30).
