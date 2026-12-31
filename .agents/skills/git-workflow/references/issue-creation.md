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
- Add labels, assignees, or a milestone only when requested or clearly required by repository convention. Verify a label
  exists before using `--label`; never invent labels.
- Report only the issue number and URL returned by `gh issue create`. If `gh` fails or is unauthenticated, provide the
  prepared title/body and say the issue was not created; never claim success or invent a number.
- When the created issue will be linked later, use only the returned number and follow the `Refs`/`Closes` rules in the
  issue-linking route in `SKILL.md`.

## Create an issue

```bash
gh issue list --state all --search "<distinctive keywords>" --limit 20 --json number,title,state,url
# Review the results. If a duplicate exists, stop and ask before creating another issue.

body="$(mktemp)" || { echo "mktemp failed" >&2; exit 1; }
trap 'rm -f "$body"' EXIT
# Write the issue body to "$body".

gh issue create --title "<concise specific title>" --body-file "$body"
```

If a requested label is needed, verify it first:

```bash
gh label list --search "<label>" --json name --jq '.[].name'
```

## Validation

- An issue was created only because the user explicitly requested it, and duplicate search found no existing match.
- Title is specific; body covers context, expected outcome or acceptance criteria, and scope; no secrets are included.
- Labels/assignees/milestone were requested or verified; none were invented.
- The reported number/URL came from `gh issue create`; a failed command is reported as not created.
