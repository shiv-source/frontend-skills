---
title: Tailwind CSS Skill Design
description:
  'Design record for the Tailwind CSS 4.3 CSS-first skill: setup, tokens, variants, build integrations, and boundaries.'
status: approved
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - design
  - tailwind
related:
  - docs/research/tailwind-css.md
  - docs/skill-architecture.md
  - docs/authoring.md
---

# Tailwind CSS Skill Design

## Intent

Add a standalone `tailwind-css` skill for Tailwind CSS 4.3 configuration, tokens, utilities, variants, source scanning,
and build integrations. Tailwind 4 is CSS-first and build-time with zero runtime: the generated CSS is the shipped
artifact. WCAG criteria belong to `accessibility`, Core Web Vitals measurement to `web-performance`, and framework
internals to `nextjs`/`react`.

Implemented at [skills/tailwind-css/SKILL.md](../../skills/tailwind-css/SKILL.md).

## Goals

- Teach CSS-first setup with `@import "tailwindcss";`, `@theme`, `@source`, `@utility`, and the integration for the
  project's actual bundler.
- Cover setup/sources, theme/tokens, v3 migration, responsive/container queries, variants, cascade/layers,
  forms/controls, composition/maintainability, accessible styling mechanics, and build/output behavior.
- Require a project check for version, browser floor, bundler integration, CSS entry, source scanning, and
  official-guide divergence.
- Keep Tailwind-specific accessibility and performance mechanics narrow while deferring WCAG and Core Web Vitals
  ownership to specialist skills.
- Keep examples compiling against Tailwind 4.3 and matching first-party package versions.

## Non-goals

- WCAG conformance requirements, Core Web Vitals measurement, or performance budgets.
- React/Next.js component or framework behavior, or general debugging workflow.
- Tailwind v3 configuration as the default for new projects; v3 patterns are migration material.
- Runtime class resolution or shipping an unused CSS runtime.

## Anti-goals

The skill fails if it:

- teaches `@tailwind base/components/utilities` or `@config` as the current default instead of migration material;
- mixes two build integrations for the same build (for example Turbopack loader plus PostCSS);
- accepts dynamically constructed class strings or blanket `@source inline(...)` as normal practice;
- claims WCAG compliance or performance budgets from Tailwind syntax alone;
- recommends Tailwind v4 for projects below its browser floor instead of the v3.4 fallback;
- presents deprecated `start-*`/`end-*` utilities or `@apply` chains as preferred patterns;
- links to a sibling skill or requires another skill.

## Constraints

- Baseline: Tailwind CSS 4.3.5 with matching `@tailwindcss/*` 4.3.5 packages; browser floor Safari 16.4+, Chrome 111+,
  Firefox 128+; build-time zero-runtime CSS.
- Next.js 16.5 defaults to Turbopack: `@tailwindcss/turbopack` under `turbopack.rules`, or `@tailwindcss/postcss` for
  webpack/Rspack; never both.
- References are flat files under `references/`, routed once from `SKILL.md`, and stay within repository budgets.
- Version and feature claims are backed by [docs/research/tailwind-css.md](../research/tailwind-css.md), official
  Tailwind CSS sources, and Next.js CSS documentation where they differ.

## Approaches considered

1. **Flat references split by Tailwind layer. Chosen.** Separates setup, tokens, migration, responsiveness, variants,
   cascade, forms, composition, accessible styling, and build output.
2. **One Tailwind configuration guide.** Rejected: setup, theme tokens, variants, migration, and build output are
   distinct tasks and would overload every query.
3. **Fold Tailwind into a framework skill.** Rejected: Tailwind spans Vite, Next.js, webpack, Rspack, and PostCSS
   projects; framework skills own only their integration points.

## Skill structure

```text
skills/tailwind-css/
  SKILL.md
  references/
    setup-and-sources.md
    theme-and-tokens.md
    migration-from-v3.md
    responsive-and-containers.md
    variants-and-states.md
    cascade-and-layers.md
    forms-and-controls.md
    composition-and-maintainability.md
    accessible-styling.md
    build-and-output.md
```

| Reference                            | Responsibility                                                                                                 |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `setup-and-sources.md`               | Installation, CSS entry, Vite/Next.js/PostCSS/webpack integrations, source detection, `@source`, `@reference`. |
| `theme-and-tokens.md`                | `@theme` tokens/namespaces/keyframes, palettes, dark mode/runtime theming, `color-scheme`.                     |
| `migration-from-v3.md`               | Browser floor, upgrade tool, directive/config mapping, renamed utilities, `@plugin`, v3.4 fallback.            |
| `responsive-and-containers.md`       | Responsive breakpoints, container queries, logical properties.                                                 |
| `variants-and-states.md`             | Full variant catalog, stacking, comma alternatives, state/group/peer/aria/data/supports/media variants.        |
| `cascade-and-layers.md`              | Cascade layers/order, subpath imports, preflight customization, specificity, `@apply` in CSS Modules.          |
| `forms-and-controls.md`              | Form/control variants, validation/autofill states, file/accent utilities, field sizing, color scheme.          |
| `composition-and-maintainability.md` | Class composition, custom utilities, avoiding `@apply` chains, merging, deprecated utilities.                  |
| `accessible-styling.md`              | Focus/reduced-motion/forced-colors/error-state mechanics; deferred WCAG criteria.                              |
| `build-and-output.md`                | Scanning/output mechanics, CSS size, inline source discipline, new utilities, minification, deferred budgets.  |

## Ownership and routing

- `tailwind-css` owns Tailwind v4.3 installation/build integrations, CSS-first configuration, tokens, utilities,
  responsive/container variants, class composition, source scanning, and Tailwind-specific output mechanics.
- `accessibility` owns WCAG criteria and semantics; `web-performance` owns Core Web Vitals; `react` and `nextjs` own
  framework behavior; `debugging` owns troubleshooting method.
- `SKILL.md` routes one or two references per task and includes a local fallback when companions are unavailable.

## Validation

- Compile representative CSS with the project integration and confirm expected utilities are emitted.
- Confirm the CSS entry uses `@import "tailwindcss";` and only one build integration is configured.
- Search primary class usage for dynamic strings and blanket `@source inline(...)`; verify deprecated utilities and v3
  directives appear only as migration notes.
- Check generated CSS size/route splitting where relevant, deferring budgets to `web-performance` and criteria to
  `accessibility`.
- Verify feature claims against Tailwind 4.3 docs/release notes, Next.js 16.5 CSS docs, and installed versions.
- Validate the skill with the repository validator and keep references within budget and source rules.
