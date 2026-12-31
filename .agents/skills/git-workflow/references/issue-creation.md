# Issue Creation

## Read this when

Use only when the user explicitly asks to create a GitHub issue.

## Rules

- Create an issue only on explicit request; never create one as a side effect of committing, pushing, or opening a PR.
- Check for duplicates first with a distinctive search; if a duplicate exists, report it and ask before creating
  another.
- Use `.github/ISSUE_TEMPLATE/` when the repository provides one; this repository has none currently, so do not invent a
  template.
- Title: concise, specific, plain language; avoid vague titles such as "bug" or "issue".
- Body: include context/background, expected vs actual behavior or requested outcome, reproduction steps or acceptance
  criteria, and scope/constraints. Never include secrets, tokens, or personal data.
- Discover existing labels before creating: `gh label list --limit 100 --json name --jq '.[].name'`. Use exact names;
  never invent or substitute labels.
- Apply an existing type label when relevant: `bug`, `enhancement`, `documentation`, `question`, `accessibility`.
- When priority labels exist, every new issue gets exactly one priority label from the table below. If the user did not
  specify priority, ask; if the matching label is missing, stop and ask; never invent, substitute, or implicitly create
  a label. If no priority labels exist, stop and ask whether to proceed without priority; never create labels or
  silently omit priority.
- Add assignees or a milestone only when requested or clearly required by repository convention.
- Report only the issue number and URL returned by `gh issue create`. If `gh` fails or is unauthenticated, provide the
  prepared title/body and say the issue was not created; never claim success or invent a number.
- When the created issue will be linked later, use only the returned number and follow the issue rules in `SKILL.md`.

## Priority labels

Use only labels that already exist in the repository; verify exact names before creating.

| Label          | Meaning  | Typical use                                                 |
| -------------- | -------- | ----------------------------------------------------------- |
| `priority: P0` | Critical | Security issue, data loss, broken release/CI, urgent outage |
| `priority: P1` | High     | Core workflow broken; handle next                           |
| `priority: P2` | Medium   | Normal bug or feature; scheduled work                       |
| `priority: P3` | Low      | Nice-to-have, minor cleanup, documentation polish           |

If no priority labels exist, stop and ask whether to proceed without priority; never create labels or silently omit
priority.

## Create an issue

```bash
gh issue list --state all --search "<distinctive keywords>" --limit 20 --json number,title,state,url ||
  { echo "Duplicate search failed; no issue created" >&2; exit 1; }
# Review results. If a duplicate exists, stop and ask before creating another issue.

gh label list --limit 100 --json name --jq '.[].name' ||
  { echo "Label lookup failed; no issue created" >&2; exit 1; }
# Confirm exact existing labels and user-confirmed priority before continuing.
# Omit the type label argument only when no existing type label applies.
# The priority label is required when priority labels exist and must never be guessed.

type_label="<verified-type-label>"
priority_label="<verified-priority-label>"

body="$(mktemp)" || { echo "mktemp failed" >&2; exit 1; }
trap 'rm -f "$body"' EXIT
# Write the issue body to "$body".

gh issue create --title "<concise specific title>" --body-file "$body" \
  --label "$type_label" --label "$priority_label" ||
  { echo "Issue creation failed; issue not created" >&2; exit 1; }
```

## Validation

- An issue was created only because the user explicitly requested it, duplicate search succeeded, and no existing match
  was found.
- Title is specific; body covers context, expected outcome or acceptance criteria, and scope; no secrets are included.
- Type and priority labels were verified existing; exactly one priority label was applied when priority labels exist;
  missing required labels or a repository with no priority labels stopped and asked instead of guessing or omitting.
- Duplicate search, label lookup, and issue creation failures all stop with “issue not created”; the reported number/URL
  came only from a successful `gh issue create`.
