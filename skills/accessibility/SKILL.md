---
name: accessibility
description:
  Use when building, reviewing, or auditing WCAG 2.2 AA accessibility — semantic HTML, accessible names, forms and
  errors, keyboard and focus management, ARIA widgets, contrast, motion, zoom/reflow, or assistive-technology testing.
---

# Accessibility Engineering

**Version:** WCAG 2.2 Level AA (W3C Recommendation 2024-12-12), WAI-ARIA 1.2 Recommendation, WAI-ARIA APG, axe-core
4.14.1.

Build with native HTML first: correct elements provide names, roles, keyboard behavior, and states for free. Add ARIA
only when native semantics cannot express the pattern, and then implement the complete keyboard and state contract. This
skill is framework-neutral and owns what must be true for users; framework skills own how to implement it.

## Project check

Before applying guidance:

- Confirm the target is WCAG 2.2 AA and WAI-ARIA 1.2. WAI-ARIA 1.3 is a Working Draft — track it, but do not treat
  draft-only behavior as a requirement.
- Inspect existing components, design tokens, and CSS for semantic HTML use, focus styles, color contrast, motion, and
  responsive behavior.
- Identify the framework and styling layer in use; hand implementation mechanics to the matching skill (`react`,
  `nextjs`, `tailwind-css`) rather than writing framework-specific requirements here.
- Identify the test setup: automated tools (`axe-core`, `@axe-core/playwright` 4.14.1) are a floor; plan manual
  keyboard, screen-reader, zoom, and reduced-motion checks.

## Route the task

| Task                                                                                                                                                                    | Reference                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Semantic HTML, landmarks, headings, accessible names, links/buttons, images, forms, error association, redundant entry, accessible authentication, consistent help      | [semantics-and-forms.md](references/semantics-and-forms.md)     |
| Keyboard operability, focus order and visibility, focus management, dialogs and modal focus, route-change focus, dragging alternatives, target size, focus not obscured | [keyboard-and-focus.md](references/keyboard-and-focus.md)       |
| WAI-ARIA 1.2 roles/states/properties, APG widget patterns (dialog, disclosure, menu, tabs, combobox, slider), live regions, avoiding redundant ARIA                     | [aria-and-widgets.md](references/aria-and-widgets.md)           |
| Contrast, color independence, zoom/reflow, text spacing, reduced motion, animation, autoplay, forced colors                                                             | [perception-and-motion.md](references/perception-and-motion.md) |
| Automated scanning, keyboard test scripts, screen-reader testing, evidence recording, conformance claims                                                                | [testing-and-audit.md](references/testing-and-audit.md)         |

Route one or two references per task.

## Scope and fallback

**Owns:** WCAG 2.2 AA success criteria, WAI-ARIA 1.2/APG patterns, semantic HTML, accessible names, keyboard and focus
behavior, forms and errors, live regions, contrast, motion, zoom/reflow, and accessibility testing evidence.

**Excludes:** framework APIs (React/Next.js), Tailwind syntax, Core Web Vitals measurement, debugging method, and
general performance budgets.

**Optional companions (named, not required):** `react`, `nextjs`, and `tailwind-css` for implementation specifics;
`web-performance` for motion performance and Core Web Vitals; `debugging` for isolating a defect. Fallback floor when a
companion is unavailable: use native HTML elements with visible labels, standard focus management, semantic
landmarks/headings, and manual keyboard plus screen-reader checks described in this skill; do not wait for another skill
to meet WCAG requirements.

## Validation

- Run automated checks (`axe-core` or `@axe-core/playwright`) on key pages and component stories; treat findings as a
  floor and fix every violation.
- Perform manual keyboard-only navigation: all actions reachable, logical order, visible focus, no traps, dialog focus
  in/out, route-change focus, and no focus obscured by sticky UI.
- Test with at least one screen reader on the target platform (for example NVDA + Firefox on Windows, VoiceOver + Safari
  on macOS/iOS); verify names, roles, states, live announcements, and error association.
- Verify zoom at 200–400%, reflow at 320 CSS px equivalent, 200% text resize, text-spacing overrides, reduced motion,
  forced colors/high contrast, and mobile touch targets.
- Record tested flows, browsers, assistive technology versions, and known limitations. Never claim "WCAG compliant" from
  automated scans alone.
- Re-check criteria and thresholds against the W3C WCAG 2.2 specification and APG when changing guidance.
