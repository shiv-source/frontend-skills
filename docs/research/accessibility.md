---
title: Accessibility Research
description: Research evidence for WCAG 2.2 AA, WAI-ARIA 1.2, APG patterns, and accessibility testing.
status: research
verified: '2026-12-30'
updatedAt: '2027-01-01'
tags:
  - research
  - accessibility
  - wcag
target: WCAG 2.2 Level AA and WAI-ARIA 1.2.
owner_of: accessible semantics, names and states, keyboard and focus behavior, forms and errors, ARIA usage, visual and motion accommodations, assistive-technology testing, and WCAG conformance evidence.
related:
  - docs/research/index.md
  - docs/research/version-matrix.md
---

# Accessibility Research

Accessibility is independent of React, Next.js, Redux, and Tailwind versions.
Framework skills own how to implement behavior; this skill owns what must be
true for users.

## Standards status

| Standard | Status | Use |
| --- | --- | --- |
| **WCAG 2.2** | W3C Recommendation, 2024-12-12 | Production target: Level AA. Backward-compatible with WCAG 2.1 and 2.0. |
| **WAI-ARIA 1.2** | W3C Recommendation | Target ARIA semantics for custom widgets. Use native HTML first. |
| **WAI-ARIA 1.3** | Working Draft, published 2026-06-04 | Track, but do not present draft-only behavior as the production requirement. |
| **ARIA Authoring Practices Guide (APG)** | W3C WAI guidance | Refer to patterns and functional examples for keyboard behavior and roles; it is guidance, not a conformance standard by itself. |

WCAG 2.2 removed 4.1.1 Parsing. New success criteria include:

- 2.4.11 Focus Not Obscured (Minimum), AA
- 2.4.12 Focus Not Obscured (Enhanced), AAA
- 2.4.13 Focus Appearance, AAA
- 2.5.7 Dragging Movements, AA
- 2.5.8 Target Size (Minimum), AA
- 3.2.6 Consistent Help, A
- 3.3.7 Redundant Entry, A
- 3.3.8 Accessible Authentication (Minimum), AA
- 3.3.9 Accessible Authentication (Enhanced), AAA

Existing 2.1 requirements still apply, including 4.5:1 normal-text contrast,
3:1 large-text contrast, 3:1 non-text contrast, keyboard operability, visible
focus, reflow at 320 CSS px equivalent, 200% text resize, and text spacing
overrides. Check exact exceptions in the W3C specification when writing
examples.

## Core guidance areas

### Semantics and names

- Prefer native HTML elements with the right behavior: `button` for actions,
  `a` for navigation, `label` for controls, headings for structure, landmarks
  for regions, and lists for lists.
- Give every interactive control an accessible name. Prefer a visible `<label>`;
  use `aria-label` or `aria-labelledby` when no visible label is possible.
- Do not add ARIA roles that duplicate native semantics. Use ARIA only when the
  native element cannot express the required pattern, and implement its full
  keyboard and state contract.
- Keep the accessibility tree synchronized with visible state. Do not hide
  focusable content with `display: none` or `visibility: hidden` while leaving
  it in the tab order.
- Decorative images use empty `alt`; informative images get concise text; complex
  images need an equivalent description.

### Keyboard and focus

- Every interactive action must work from a keyboard, not only pointer hover or
  drag.
- Maintain a logical focus order. Do not use positive `tabindex`.
- Visible focus must remain visible and not be obscured by sticky headers,
  toolbars, overlays, or footers (WCAG 2.4.11).
- Move focus deliberately when content appears or disappears:
  - Open dialogs move focus into the dialog and return it to the trigger.
  - Menus and comboboxes use the APG keyboard model for their pattern.
  - Route changes move focus to the new page heading or main region, and update
    the document title.
- Use `inert` or correct focus management for modal surfaces instead of trying
  to trap `Tab` with fragile key listeners. Native `<dialog>` and popover
  patterns should be preferred where they fit.
- Avoid triggering unexpected focus moves on page load or scroll.
- Dragging interactions need a single-pointer alternative (WCAG 2.5.7).
- Target size should meet the 24×24 CSS px minimum or its documented spacing
  exception (WCAG 2.5.8); do not rely on hover-only hit areas.

### Forms, errors, and authentication

- Every input has a programmatic label; placeholder text is not a label.
- Instructions and required indicators are programmatic and visible.
- Validate after interaction and on submit; do not block typing with premature
  errors.
- Announce errors in an accessible way and tie each message to its field with
  the appropriate described-by/error relationship. Error text must not rely on
  color alone.
- Preserve user input on error and avoid requiring the same information twice
  in a flow (WCAG 3.3.7).
- Allow paste and password managers in authentication; do not block
  autocomplete or require cognitive tests without an alternative
  (WCAG 3.3.8).
- Keep help mechanisms in a consistent location if provided (WCAG 3.2.6).

### ARIA and custom widgets

- Follow the APG's interaction model for dialog, disclosure, menu, tabs,
  combobox, slider, and similar patterns. Implement the keyboard contract,
  roles, states, and focus behavior together.
- Expose state with ARIA properties only where native semantics do not already
  provide it (`aria-expanded`, `aria-selected`, `aria-checked`,
  `aria-current`, `aria-invalid`).
- Live regions announce dynamic changes sparingly. Do not use assertive
  announcements for routine updates or put rapidly updating content into a live
  region.
- Keep accessible names stable while loading; do not replace a button's name
  with an icon-only loading state without a programmatic label.

### Perception and motion

- Meet contrast for text, interactive component boundaries, focus indicators,
  and meaningful graphics.
- Do not convey information by color alone.
- Respect `prefers-reduced-motion`; avoid large motion, parallax, or autoplay
  that cannot be paused/stopped where required.
- Support zoom, text resizing, reflow, and user text-spacing overrides without
  losing content or functionality.
- Support keyboard access without hover-only reveal patterns.

## Testing and evidence

Automated tools are a floor, not proof of conformance:

- `axe-core` (current 4.14.1) and `@axe-core/playwright` (4.14.1) can catch a
  subset of issues in CI and component tests.
- Run browser automation for keyboard paths, focus order, dialog escape/return,
  error announcements, and regressions.
- Manually test with a keyboard, a screen reader (for example NVDA + Firefox on
  Windows, VoiceOver + Safari on macOS/iOS), zoom at 200–400%, reduced motion,
  high contrast/forced colors, and mobile touch.
- Record the tested flows, assistive technology, and browser versions. State
  known limitations instead of claiming "WCAG compliant" from automation alone.
- Automated checks should not become the definition of accessibility. Tests
  verify behavior; criteria live in WCAG and the pattern specifications.

## Scope boundaries

- **Accessibility owns:** WCAG 2.2 AA, WAI-ARIA 1.2/APG patterns, semantic HTML,
  focus, keyboard, announcements, forms, perception, motion, and testing.
- **React / Next.js / Tailwind own:** framework-specific implementation
  mechanics and utility classes. Those skills should reference accessibility
  requirements rather than redefine them.
- **Web performance owns:** motion performance and Core Web Vitals. Accessibility
  owns whether motion is safe and controllable.
- **Debugging owns:** diagnosing why an accessibility behavior fails; it should
  not restate the conformance rules.

## Anti-patterns to call out

- Clickable `div` or `span` without role, keyboard handling, and focus.
- Removing focus outlines or relying on hover-only focus styling.
- Positive `tabindex` values or focus traps implemented with unconditional
  `keydown` walls.
- Using `aria-label` on an element with no semantic role, or adding redundant
  ARIA to native controls.
- Placeholder-only labels and error messages communicated only by color or
  border.
- Autofocusing a dialog's destructive action or moving focus on page load.
- Blocking password managers, paste, or autofill.
- `aria-live="assertive"` for every status update.
- Animations that ignore reduced-motion preferences.
- Claiming compliance from an axe scan alone.

## Sources

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) (accessed
  2026-12-30).
- [WAI-ARIA 1.3 Working Draft](https://www.w3.org/TR/wai-aria-1.3/) — used to
  confirm that 1.3 is not yet the production target (accessed 2026-12-30).
- [WAI-ARIA 1.2 Recommendation](https://www.w3.org/TR/wai-aria-1.2/) (accessed
  2026-12-30).
- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) (accessed
  2026-12-30).
- npm metadata for `axe-core` and `@axe-core/playwright` (accessed 2026-12-30).
