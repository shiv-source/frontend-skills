---
title: Documentation Metadata
description:
  'Frontmatter contract for Markdown files under docs/: fields, status values per directory, tags, and related paths.'
status: normative
updatedAt: '2027-01-01'
tags:
  - metadata
  - documentation
  - frontmatter
  - markdown
related:
  - docs/index.md
  - docs/authoring.md
---

# Documentation Metadata

Every Markdown file under `docs/` starts with a YAML frontmatter block. This document owns the field contract, the
allowed `status` values, and the tag and `related` conventions. The old inline metadata labels (`**Verified:**`,
`**Status:**`, `**Target:**`, `**Owner of:**`, `**Related:**`) live in frontmatter instead.

## Frontmatter template

Use this shape at the top of every file, followed by a blank line and the H1 title:

```yaml
---
title: Document Title
description: One or two sentences describing what the document covers and what it owns.
status: guide
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - tooling
  - documentation
related:
  - docs/authoring.md
---
```

Dates are quoted ISO `YYYY-MM-DD` strings. `title` must match the H1. `verified` is omitted when the document makes no
version or source claims.

## Fields

| Field         | Required | Type          | Meaning                                                                                                |
| ------------- | -------- | ------------- | ------------------------------------------------------------------------------------------------------ |
| `title`       | Yes      | string        | Document title; matches the H1.                                                                        |
| `description` | Yes      | string        | One or two sentences on the document's purpose and ownership.                                          |
| `status`      | Yes      | enum          | One of `normative`, `guide`, `draft`, `proposed`, `approved`, `rejected`, `superseded`, or `research`. |
| `verified`    | No       | ISO date      | Date the document's claims were checked against sources. Not the last-edit date.                       |
| `updatedAt`   | Yes      | ISO date      | Date of the most recent content or metadata edit.                                                      |
| `tags`        | Yes      | list          | Two to four lowercase kebab-case tags. See tags below.                                                 |
| `related`     | Yes      | list of paths | Repo-root-relative paths to closely related documents, for example `docs/authoring.md`.                |
| `target`      | No       | string        | Research files only: scope of the verified framework or standard versions.                             |
| `owner_of`    | No       | string        | Research files only: concerns the research file supplies evidence for.                                 |

## Status values per directory

| Directory        | Status enum                                         | Files and meaning                                                                                                                                                                           |
| ---------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/`          | `[normative, guide]`                                | `normative` (enforced) for `authoring.md`, `skill-architecture.md`, and `metadata.md`; `guide` for navigation and reference guides.                                                         |
| `docs/design/`   | `[draft, proposed, approved, rejected, superseded]` | Design records: `draft` is in progress, `proposed` awaits approval, `approved` is in force, `rejected` is declined, `superseded` is replaced. The navigation index `index.md` uses `guide`. |
| `docs/tools/`    | `[guide]`                                           | CLI guides for tooling under `tools/`.                                                                                                                                                      |
| `docs/research/` | `[research]`                                        | Evidence base for skill claims; `verified`, `target`, and `owner_of` may appear in addition to the core fields.                                                                             |

The enum values are typed in `tools/validate-docs/metadata.ts` (`DocsStatus`, `DesignDocStatus`, `DocsArea`,
`DocsStatusByArea`), with `docsAreaForFile` and `allowedStatusesForFile` resolving the allowed enum for a repo-relative
path. `pnpm run validate:docs` runs `validateDocMetadata` to enforce these fields, status values, dates, tags, and
related paths for every Markdown file under `docs/`.

## Tags

Use two to four lowercase kebab-case tags per file from this shared vocabulary:

- General: `architecture`, `authoring`, `conventions`, `debugging`, `design`, `documentation`, `examples`,
  `frontmatter`, `index`, `links`, `manifest`, `markdown`, `metadata`, `migration`, `navigation`, `ownership`,
  `recipes`, `research`, `skills`, `sources`, `tooling`, `typescript`, `validation`, `versioning`.
- Topics: `accessibility`, `nextjs`, `performance`, `react`, `redux`, `rtk-query`, `tailwind`, `wcag`.

## Related paths

Use repo-root-relative paths such as `docs/authoring.md` or `docs/index.md`. Every path listed in `related` must resolve
to an existing file. Keep the list short and prefer ownership and navigation neighbors over every link in the body.
