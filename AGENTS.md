# Repository Policy for Agents

This repository authors eight standalone, version-gated frontend skills under `skills/`. Read
[.plan/PLAN.md](.plan/PLAN.md) for the active task, then use the normative documents below. Do not duplicate their rules
elsewhere.

`.plan/PLAN.md` remains the operational entry point. The skills hardening tasks H00–H23 and their status, steps, and
acceptance live in [.plan/SKILLS-HARDENING-PLAN.md](.plan/SKILLS-HARDENING-PLAN.md) and are registered in
`.plan/PLAN.md`; each hardening commit updates its task status in both places (the canonical `.plan/PLAN.md` row plus
the hardening plan's mirror).

## Normative documents

| Concern                                                                  | Owner document                                                     |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Task breakdown, progress, commit rules, example verification             | [.plan/PLAN.md](.plan/PLAN.md)                                     |
| Skills hardening tasks, status, steps, closure matrix                    | [.plan/SKILLS-HARDENING-PLAN.md](.plan/SKILLS-HARDENING-PLAN.md)   |
| Skill ownership, boundaries, skill contract, formatting rules            | [docs/skill-architecture.md](docs/skill-architecture.md)           |
| Editorial, source, version-gate, TypeScript, security, maintenance rules | [docs/authoring.md](docs/authoring.md)                             |
| Documentation map                                                        | [docs/index.md](docs/index.md)                                     |
| Verified version baseline and deprecations                               | [docs/research/version-matrix.md](docs/research/version-matrix.md) |
| Dated source-backed research                                             | [docs/research/index.md](docs/research/index.md)                   |

## Repository rules

1. **Scope discipline.** Implement only the active task's declared scope plus its `.plan/PLAN.md` status row. Verified
   research corrections are the only other allowed file changes, as defined in the plan.
2. **Skill placement.** Authored skills live in `skills/<name>/`. Locally installed and vendored skills stay in
   `.agents/skills/`. Never edit the vendored `modern-web-guidance` skill, the `.claude/skills` symlink, or
   `skills-lock.json`.
3. **Standalone skills.** No skill may require or link to a sibling skill. Optional handoffs name the companion and
   include a self-contained fallback.
4. **One owner per concept.** Follow the ownership matrix in [docs/skill-architecture.md](docs/skill-architecture.md).
5. **Version gates.** Follow [docs/authoring.md](docs/authoring.md) and the version matrix; teach current stable APIs
   and label deprecated or experimental APIs only as migration or anti-pattern notes.
6. **Formatting.** Authored Markdown uses Prettier `printWidth` 120 and passes `markdownlint-cli2` with
   `.markdownlint-cli2.jsonc`. Diagrams use Mermaid fenced blocks, not ASCII art. Do not reformat `docs/research/`,
   `.plan/PLAN.md`, `.agents/`, or `.claude/`.
7. **Evidence.** Every reference ends with primary sources and an access date. Verify claims against official
   documentation before changing them.
8. **Known conflicts.** Do not copy forward: Redux's Next.js `dynamic = 'force-dynamic'` example (conflicts with Cache
   Components); RTK Query's Pages Router `next-redux-wrapper` SSR recipe (does not apply to the App Router); WAI-ARIA
   1.3 (draft; target 1.2); Next.js 16.5 experimental features as defaults.

## Validation

On a fresh clone, run `npm ci` and `npm ci --prefix tools/verify-examples/deps` before tests or example verification.

- `npm test` — validator unit tests.
- `npm run validate` — docs links, manifest checks, existing skills, Markdown lint, formatting.
- `npm run validate:all` — strict eight-skill validation, isolation smoke check, docs validation, lint, and formatting.
- `npm run validate:manifest` — validate `frontend-skills-lock.json`, generated example deps, root tooling, and version
  drift in docs and skills.
- `npm run sync:example-deps` — regenerate `tools/verify-examples/deps/` from the manifest after a version change.
- `npm run check:releases` — report newer package versions from npm; `--create-issues` opens deduplicated GitHub issues.
- `npx tsx tools/validate-skills/index.ts <skill-path>` — validate one skill.
- Run the example verification procedure in [docs/authoring.md](docs/authoring.md) for code-bearing skill tasks and
  record results in the commit body.

## Git workflow

- One plan task per commit with the task's Conventional Commit message, plus a validation block in the body.
- Stage declared files explicitly; never use `git add -A`; never commit unrelated or untracked files.
- Never amend, rebase, force-push, or push unless explicitly requested.
- Check `git status --short` before and after each commit.
- Never modify or overwrite unrelated user changes.
