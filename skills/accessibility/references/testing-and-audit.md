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
- Configure the full WCAG 2.2 AA tag set: `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, and `wcag22aa`. In axe-core
  4.14.1, `wcag21a` adds `label-content-name-mismatch`; `wcag21aa` adds `autocomplete-valid`, `avoid-inline-spacing`,
  and `css-orientation-lock`; `wcag22aa` adds only `target-size`; `wcag22a` has no rules. Add `best-practice` only as
  optional extra coverage, never as WCAG conformance evidence.
- Axe-core 4.14.1 has 105 rules and covers only a subset of WCAG: it cannot evaluate keyboard operation, focus order,
  screen-reader announcements, meaningful alternative text, media alternatives, or many WCAG 2.2 criteria (for example
  2.4.11, 2.5.7, 3.3.7, and 3.3.8). Treat `incomplete` results as review items—axe could not determine pass/fail, such
  as contrast over a background image or overlapping elements—and record manual outcomes instead of ignoring them.
- Scanners inspect the current DOM, so closed dialogs/menus, unopened tabs, validation errors, and hover/focus styles
  are not tested until you trigger them. Scan each meaningful interaction state (open dialogs, submit invalid forms,
  expand disclosures) and fail CI on violations for tested pages.

```ts
// lib/axeTags.ts
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] as const
```

```ts
// tests/a11y.test.ts
import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { AXE_TAGS } from '../lib/axeTags'

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags([...AXE_TAGS]).analyze()
  expect(results.violations).toEqual([])
  for (const item of results.incomplete) {
    console.warn(`Review incomplete axe result: ${item.id}`)
  }
}

test('checkout page has no automated accessibility violations', async ({ page }) => {
  await page.goto('/checkout')
  await expectNoAxeViolations(page)
})

test('checkout dialog has no automated accessibility violations', async ({ page }) => {
  await page.goto('/checkout')
  await page.getByRole('button', { name: 'Open cart' }).click()
  await expectNoAxeViolations(page)
})
```

```ts test
// lib/axeTags.test.ts
import { expect, test } from 'vitest'
import { AXE_TAGS } from './axeTags'

test('axe tag set includes WCAG 2.1 A and AA rules', () => {
  expect(AXE_TAGS).toContain('wcag21a')
  expect(AXE_TAGS).toContain('wcag21aa')
})
```

For component tests, run axe-core against rendered containers using the axe-core API or your test framework's documented
axe integration; keep the same rule tags, scan interaction states, and fail on violations.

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
- Check target size/spacing on touch devices (24×24 CSS px minimum or a WCAG 2.5.8 exception).
- Hover and focus triggers: confirm added content is dismissible with `Escape` without moving pointer or focus,
  hoverable, persistent, and never moves focus on hover (WCAG 1.4.13, 3.2.1).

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
- [axe-core releases](https://github.com/dequelabs/axe-core/releases),
  [rule descriptions](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md), and
  [`@axe-core/playwright`](https://www.npmjs.com/package/@axe-core/playwright) (accessed 2026-12-30).
- [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing) (accessed 2026-12-30).
- [WCAG 2.2 Understanding: Content on Hover or Focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html)
  (accessed 2026-12-30).
- [MDN: Accessibility learning](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility)
  (accessed 2026-12-30).
