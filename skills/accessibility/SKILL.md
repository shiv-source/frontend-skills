---
name: accessibility
description:
  Use when building, reviewing, or auditing WCAG 2.2 AA accessibility (a11y), including semantic HTML, landmarks, skip
  links, lang, accessible names, forms and errors, keyboard shortcuts, focus management, dialogs and popovers, ARIA/APG
  widgets, screen readers (NVDA, VoiceOver, JAWS, TalkBack), captions and audio description, hover/focus content, touch
  and pointer targets, contrast, motion, zoom/reflow, or AT testing.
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
- Inspect existing components, design tokens, and CSS for semantic HTML use, focus styles, color contrast, motion, media
  alternatives, pointer/touch behavior, and responsive behavior.
- Identify the framework and styling layer in use; hand implementation mechanics to the project's framework skill rather
  than writing framework-specific requirements here.
- Identify the test setup: automated tools (`axe-core`, `@axe-core/playwright` 4.14.1) are a floor; plan manual
  keyboard, screen-reader, zoom, reduced-motion, media, pointer/touch, and conformance checks.

## Route the task

| Task                                                                                                                                                                       | Reference                                                             |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Semantic HTML, landmarks, headings, page title, skip links, `lang`, links/images/SVG, tables, multiple ways, consistent nav/id, sensory instructions                       | [semantics-and-navigation.md](references/semantics-and-navigation.md) |
| Labels, accessible names/label-in-name, input purpose, on-input, forms, validation/errors/summaries, status messages, error prevention, redundant entry, auth, help/timing | [forms-and-errors.md](references/forms-and-errors.md)                 |
| Keyboard operability, shortcuts, no keyboard trap, focus order/visibility, dialogs, hiding/inert, scrollable regions, popovers, route-change focus, focus not obscured     | [keyboard-and-focus.md](references/keyboard-and-focus.md)             |
| Pointer gestures/cancellation, motion actuation, dragging, target size, orientation, touch and hover behavior                                                              | [pointer-and-touch.md](references/pointer-and-touch.md)               |
| WAI-ARIA roles/states, APG widgets, live regions, tooltips/popovers, content on hover/focus, native-first decision tree, avoiding redundant ARIA                           | [aria-and-widgets.md](references/aria-and-widgets.md)                 |
| Contrast/color independence, zoom/reflow, text spacing, reduced motion/animation/autoplay, images of text, forced colors/dark themes                                       | [perception-and-motion.md](references/perception-and-motion.md)       |
| Audio-only/video-only alternatives, captions, transcripts, audio description, live captions, media player controls, images of text                                         | [media-and-alternatives.md](references/media-and-alternatives.md)     |
| Automated scanning, axe tags/incomplete review, keyboard and AT testing, media/pointer/touch checks, WCAG-EM/ACR conformance evidence                                      | [testing-and-audit.md](references/testing-and-audit.md)               |

Route one or two references per task.

## Scope and fallback

**Owns:** WCAG 2.2 AA success criteria, WAI-ARIA 1.2/APG patterns, semantic HTML, landmarks/navigation, accessible
names, forms and errors, keyboard/focus, pointer/touch, live regions, media alternatives, contrast, motion, zoom/reflow,
and accessibility testing evidence.

**Excludes:** framework APIs (React/Next.js), Tailwind syntax, Core Web Vitals measurement, debugging method, and
general performance budgets.

**No companion required:** this skill is self-contained. Framework and styling skills may implement these criteria, but
fallback to native HTML elements with visible labels, standard focus management, semantic landmarks/headings, and the
manual keyboard plus screen-reader checks described in this skill; do not wait for another skill to meet WCAG
requirements.

## Validation

- Run automated checks (`axe-core` or `@axe-core/playwright`) with the full WCAG 2.2 AA tag set on key pages and
  interaction states; review `incomplete` results manually, treat findings as a floor, and fix every violation.
- Perform manual keyboard-only navigation: all actions reachable, logical order, visible focus, no traps, dialog focus
  in/out, shortcuts operable, and route-change focus.
- Test with a written screen-reader/AT matrix (for example NVDA + Firefox/Chrome/Edge, JAWS + Chrome, VoiceOver +
  Safari, TalkBack + Chrome); verify names, roles, states, live announcements, error association, and media controls.
- Verify zoom at 200–400%, reflow at 320 CSS px equivalent, 200% text resize, text-spacing overrides, reduced motion,
  forced colors/high contrast, media alternatives/captions, pointer/touch targets and gestures, orientation, and mobile
  touch targets.
- Record tested flows, browsers, assistive technology versions, scope/sample, and known limitations; distinguish
  automated checks from manual testing and never claim "WCAG compliant" from scans alone.
- Re-check criteria and thresholds against the W3C WCAG 2.2 specification and APG when changing guidance.

## WCAG 2.2 A/AA coverage

All 55 Level A/AA criteria are covered by these references:

| Reference                     | Criteria covered                                                                                                                         |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `semantics-and-navigation.md` | 1.1.1, 1.3.1, 1.3.2, 1.3.3, 2.4.1, 2.4.2, 2.4.4, 2.4.5, 2.4.6, 3.1.1, 3.1.2, 3.2.3, 3.2.4                                                |
| `forms-and-errors.md`         | 1.3.5, 2.2.1, 2.5.3, 3.2.2, 3.2.6, 3.3.1, 3.3.2, 3.3.3, 3.3.4, 3.3.7, 3.3.8, 4.1.2                                                       |
| `keyboard-and-focus.md`       | 2.1.1, 2.1.2, 2.1.4, 2.4.3, 2.4.7, 2.4.11, 3.2.1                                                                                         |
| `pointer-and-touch.md`        | 1.3.4, 2.5.1, 2.5.2, 2.5.4, 2.5.7, 2.5.8                                                                                                 |
| `aria-and-widgets.md`         | 1.4.13, 4.1.3                                                                                                                            |
| `perception-and-motion.md`    | 1.4.1, 1.4.2, 1.4.3, 1.4.4, 1.4.10, 1.4.11, 1.4.12, 2.2.2, 2.3.1                                                                         |
| `media-and-alternatives.md`   | 1.2.1, 1.2.2, 1.2.3, 1.2.4, 1.2.5, 1.4.5                                                                                                 |
| `testing-and-audit.md`        | Evaluation method: axe tags/incomplete/interaction states, keyboard/AT matrix, media/pointer/touch checks, WCAG-EM sample, ACR reporting |
