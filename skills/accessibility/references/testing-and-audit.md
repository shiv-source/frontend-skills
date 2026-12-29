# Testing and Audit

**Version:** WCAG 2.2 AA, WAI-ARIA 1.2, axe-core 4.14.1, `@axe-core/playwright` 4.14.1.

## Read this when

- Planning accessibility tests, running audits, documenting evidence, or responding to conformance questions.

## Automated tools are a floor

Automated scanners such as `axe-core` and `@axe-core/playwright` catch a subset of WCAG issues (missing labels, contrast
on static text, ARIA misuse, some heading/landmark problems). They cannot verify keyboard behavior, focus order,
screen-reader announcements, meaningful alternative text, or content quality. Never claim conformance from an automated
scan alone.

- Run automated checks in component tests and end-to-end flows for regressions.
- Treat violations as defects to fix, not as a checklist that replaces manual review.
- Configure reasonable rules/tags (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa` where supported) and fail CI on
  violations for tested pages.

```ts
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('checkout page has no automated accessibility violations', async ({ page }) => {
  await page.goto('/checkout')
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
  expect(results.violations).toEqual([])
})
```

For component tests, run axe-core against rendered containers using the axe-core API or your test framework's documented
axe integration; keep the same rule tags and fail on violations.

## Manual keyboard testing

Run a scripted keyboard-only pass on every critical flow:

1. Start at the address bar and press `Tab` through the page; confirm logical order matches visual order and every
   interactive element is reachable.
2. Activate controls with `Enter`/`Space`; operate composite widgets (tabs, menus, comboboxes, sliders) with arrow keys,
   `Home`/`End`, and `Escape` per APG.
3. Confirm focus indicator visibility on every control and that sticky headers/footers do not obscure it.
4. Open/close dialogs and menus: focus moves inside, is contained, returns to the trigger, and background is inert.
5. For SPA navigation, confirm focus moves to the new page heading/main and `document.title` updates.
6. Check drag interactions have keyboard/single-pointer alternatives and targets meet 24×24 spacing.

## Screen-reader testing

Test with at least one desktop/mobile screen reader on each target platform; combinations commonly used include NVDA +
Firefox on Windows and VoiceOver + Safari on macOS/iOS. JAWS + Chrome on Windows is also common.

- Verify accessible names, roles, states (`aria-expanded`, `aria-selected`, `aria-invalid`), and descriptions are
  announced as expected.
- Verify live regions announce status/errors once, politely when routine, and that rapid updates do not flood
  announcements.
- Verify forms: labels, required state, error association, error summary, and focus behavior after submission.
- Verify images/icons have appropriate alternatives or are hidden when decorative.
- Verify reading order and heading navigation make sense.

## Visual and responsive checks

- Zoom to 200% text resize and 400% at 1280px width; check 320px reflow without horizontal scrolling for vertical
  content.
- Apply WCAG text-spacing overrides; check clipping/overlap.
- Toggle `prefers-reduced-motion`, dark mode, forced colors/high contrast, and OS text-size settings.
- Measure contrast for text, focus rings, control borders, and state colors in each theme.
- Check target size/spacing on touch devices (24×24 CSS px minimum or spacing exception).

## Evidence and reporting

Record for each audited flow: URL/component, browser and OS versions, assistive technology and version, steps performed,
expected vs actual result, criterion reference (e.g. "WCAG 2.2 2.4.11"), and evidence (screenshots/recordings where
useful). State known limitations and untested areas honestly; do not write "CERTIFIED ACCESSIBLE" without a full
conformance evaluation. Distinguish "automated checks pass" from "manual testing completed".

## Anti-patterns

- Reporting "100% accessible" from an axe scan.
- Only testing with a mouse or a fast desktop setup.
- Skipping screen-reader checks for custom widgets.
- Ignoring third-party widgets/embeds in audits.
- Not testing error, empty, loading, and disabled states.
- Recording results without browser/AT versions or criteria references.
- Treating axe exceptions as accepted debt without an owner/date.

## Validation

- Run automated tests in CI and confirm zero violations on key pages/stories.
- Complete the keyboard script and record results for each critical flow.
- Complete screen-reader checks for custom widgets, forms, and live regions.
- Check zoom/reflow/text spacing/reduced motion/forced colors and document outcomes.
- Map findings to WCAG 2.2 AA success criteria and verify criterion names/levels against the W3C specification.

## Sources

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) (accessed 2026-12-30).
- [WAI-ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) (accessed 2026-12-30).
- [axe-core releases](https://github.com/dequelabs/axe-core/releases) and
  [`@axe-core/playwright`](https://www.npmjs.com/package/@axe-core/playwright) (accessed 2026-12-30).
- [MDN: Accessibility learning](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility)
  (accessed 2026-12-30).
