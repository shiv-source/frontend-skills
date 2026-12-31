---
title: Accessibility Skill Design
description:
  Design record for the framework-neutral WCAG 2.2 AA and WAI-ARIA 1.2 accessibility skill and its coverage map.
status: approved
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - design
  - accessibility
related:
  - docs/research/accessibility.md
  - docs/skill-architecture.md
  - docs/authoring.md
---

# Accessibility Skill Design

## Intent

Add a framework-neutral `accessibility` skill that defines what must be true for users under WCAG 2.2 Level AA and
WAI-ARIA 1.2. Framework skills own how to implement behavior inside their APIs; this skill owns requirements, native
HTML first, APG patterns, and conformance evidence.

Implemented at [skills/accessibility/SKILL.md](../../skills/accessibility/SKILL.md).

## Goals

- Cover all 55 WCAG 2.2 Level A/AA success criteria through a clear reference ownership map.
- Start with native HTML semantics and add ARIA only when native elements cannot express the pattern.
- Cover semantics/navigation, forms/errors, keyboard/focus, pointer/touch, ARIA/APG widgets, perception/motion, media
  alternatives, and manual plus automated testing.
- Treat automated scanning as a floor and require manual keyboard, screen-reader, zoom/reflow, reduced-motion, media,
  pointer/touch, and conformance evidence.
- Stay framework-neutral: no React, Next.js, or Tailwind APIs are requirements.
- Remain self-contained with no required companion skill.

## Non-goals

- Framework or styling APIs, Core Web Vitals measurement, general debugging method, or performance budgets.
- Treating WAI-ARIA 1.3 draft features as requirements; target WAI-ARIA 1.2.
- Claiming conformance from automated scans alone.
- Providing implementation-specific component libraries or framework hooks.

## Anti-goals

The skill fails if it:

- prefers ARIA over native semantics or omits the complete keyboard and state contract for custom widgets;
- states that axe or another scanner proves WCAG conformance;
- depends on React, Next.js, or Tailwind-specific behavior;
- misses manual keyboard, screen-reader, reflow, motion, media, or pointer/touch verification;
- treats WAI-ARIA 1.3 draft behavior as a requirement;
- gives generic "add ARIA" advice without role, state, focus, and keyboard behavior;
- omits error prevention, redundant entry, accessible authentication, focus not obscured, dragging alternatives, or
  target-size guidance from WCAG 2.2.

## Constraints

- Baseline: WCAG 2.2 Level AA (W3C Recommendation), WAI-ARIA 1.2 Recommendation, WAI-ARIA APG, axe-core 4.14.1.
- References are flat files under `references/`, routed once from `SKILL.md`, and stay within repository budgets.
- Guidance must be verifiable against W3C/WHATWG specifications and primary accessibility documentation.
- No sibling skill link or hard dependency; handoffs name framework and specialist companions only.

## Approaches considered

1. **Framework-neutral references grouped by user risk. Chosen.** Separates semantic structure, forms, keyboard/focus,
   pointer/touch, ARIA widgets, perception/motion, media, and testing so a task loads only its relevant criteria.
2. **Framework-specific accessibility skill.** Rejected: requirements apply across frameworks and styling layers;
   framework implementation belongs to framework skills.
3. **Single WCAG checklist.** Rejected: criteria alone do not teach native-first patterns, keyboard behavior, APG
   widgets, or testing evidence, and a single file would exceed practical routing.

## Skill structure

```text
skills/accessibility/
  SKILL.md
  references/
    semantics-and-navigation.md
    forms-and-errors.md
    keyboard-and-focus.md
    pointer-and-touch.md
    aria-and-widgets.md
    perception-and-motion.md
    media-and-alternatives.md
    testing-and-audit.md
```

| Reference                     | Responsibility                                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `semantics-and-navigation.md` | Semantic HTML, landmarks, headings, page title, skip links, `lang`, links/images/SVG, tables, navigation.     |
| `forms-and-errors.md`         | Labels, accessible names, input purpose, validation/errors/summaries, status messages, error prevention.      |
| `keyboard-and-focus.md`       | Keyboard operability, shortcuts, focus order/visibility, dialogs, inert, scrollable regions, route focus.     |
| `pointer-and-touch.md`        | Pointer gestures/cancellation, motion actuation, dragging, target size, orientation, touch/hover behavior.    |
| `aria-and-widgets.md`         | ARIA roles/states, APG widgets, live regions, tooltips/popovers, hover/focus content, native-first decisions. |
| `perception-and-motion.md`    | Contrast, zoom/reflow, text spacing, reduced motion, forced colors, images of text.                           |
| `media-and-alternatives.md`   | Audio/video alternatives, captions, transcripts, audio description, media controls.                           |
| `testing-and-audit.md`        | Automated scanning, axe tags, manual keyboard/AT testing, media/pointer checks, WCAG-EM/ACR evidence.         |

## Ownership and routing

- `accessibility` owns WCAG 2.2 AA criteria, WAI-ARIA 1.2/APG guidance, semantic HTML, forms, keyboard/focus,
  pointer/touch, perception/motion, media alternatives, and conformance testing.
- Framework and styling skills implement these criteria in their APIs; React, Next.js, and Tailwind must not be required
  to use this skill.
- `SKILL.md` routes one or two references per task and includes a self-contained fallback without companions.

## Validation

- Run automated checks with the full WCAG 2.2 AA tag set; review incomplete results manually and treat scans as a floor.
- Perform manual keyboard-only navigation and a documented screen-reader/AT matrix.
- Verify zoom, reflow, text resize/spacing, reduced motion, forced colors, media alternatives, and pointer/touch
  targets.
- Record tested flows, browsers, AT versions, scope, and limitations; never claim conformance from scans alone.
- Re-check criteria and thresholds against the W3C WCAG 2.2 specification and APG before changing guidance.
