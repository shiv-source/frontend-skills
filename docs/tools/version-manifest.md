# version-manifest

Validates `frontend-skills-lock.json` and its generated dependency workspace, and validates version drift between the
manifest and repository docs/skills.

## Usage

```bash
pnpm run validate:manifest
pnpm run sync:example-deps
pnpm exec tsx tools/version-manifest/index.ts [--write]
```

### Flags

| Flag      | Effect                                                                                                                                                            |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--write` | Regenerate `tools/verify-examples/deps/package.json`, refresh `pnpm-lock.yaml`, and reinstall the workspace before validating. Equivalent to `sync:example-deps`. |
| `--help`  | Print usage and exit 0.                                                                                                                                           |

Unknown flags print `Unknown flag: <flag>` and exit 1.

## What it checks

- Schema and metadata in `frontend-skills-lock.json`: package-name keys, `line`, `verified`, `verifiedAt`, `releaseUrl`,
  `sourceUrl`, `skills`, optional `group`, top-level `description`, and non-future ISO timestamps.
- Semver lines, lockstep groups (`tailwind`, `next`, `axe`) sharing line and verified version, skill references, and
  HTTPS URL parsing.
- Generated `tools/verify-examples/deps/package.json` exact contents and the `tools/verify-examples/deps` importer in
  root `pnpm-lock.yaml`.
- Root `package.json` tooling allowlist, shared-version drift, disallowed dependency maps, and the root pnpm importer.
- Version drift in `docs/research/version-matrix.md`, `docs/authoring.md`, skill `**Version:**` lines, and reference
  `**Version:**` lines; every skill directory must be mapped.
- Skill `**Version:**` tokens must match manifest verified versions for that skill, ignoring Node.js runtime floors in
  reference lines.

## Output and exit codes

- Exit `0`: `Manifest valid: N packages`
- Exit `1`: validation errors on stderr and `Manifest validation failed with N error(s)` on stdout; file read/parse
  failures print an error and exit 1.

```text
$ pnpm run validate:manifest
Manifest valid: 28 packages
```

## Generated dependency workspace

`pnpm run sync:example-deps` writes `tools/verify-examples/deps/package.json`, runs
`pnpm install --lockfile-only --ignore-scripts --no-frozen-lockfile` and `pnpm install --frozen-lockfile`, then
validates the workspace. It is the only supported way to refresh the pinned example dependency workspace; do not
hand-edit generated files.

## Files and tests

- Entry: `tools/version-manifest/index.ts`; CLI: `tools/version-manifest/cli.ts`
- Validation: `validate.ts`, `deps.ts`, `drift.ts`
- Manifest types/loader: `tools/shared/version-manifest.ts`
- Tests: `tools/version-manifest/tests/*.test.ts`
- Format guide: [version manifest guide](../version-manifest.md)

## Related

- [Version manifest guide](../version-manifest.md)
- [Version matrix](../research/version-matrix.md)
- [Tool guides](index.md)
