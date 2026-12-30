# Testing and Audit

**Version:** WCAG 2.2 AA, WAI-ARIA 1.2, axe-core 4.14.1, `@axe-core/playwright` 4.14.1.

## Read this when

- Planning accessibility tests, running audits, documenting evidence, or answering conformance questions.

## Automated tools are a floor

Axe-core and `@axe-core/playwright` catch a subset of WCAG issues (labels, static-text contrast, ARIA misuse, some
heading/landmark problems); they cannot verify keyboard behavior, focus order, names/announcements, meaningful alt text,
media alternatives, or content quality. Never claim conformance from a scan alone.

- Configure the full WCAG 2.2 AA tag set: `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`. In axe-core 4.14.1,
  `wcag21a` adds `label-content-name-mismatch`; `wcag21aa` adds `autocomplete-valid`, `avoid-inline-spacing`,
  `css-orientation-lock`; `wcag22aa` adds only `target-size`; `wcag22a` has no rules. Add `best-practice` only as
  optional extra coverage, never as conformance evidence.
- Axe-core 4.14.1 has 105 rules and covers a subset of WCAG; it cannot evaluate keyboard operation, focus order,
  screen-reader announcements, meaningful alternatives, media, or many WCAG 2.2 criteria (for example 2.4.11, 2.5.7,
  3.3.7, 3.3.8). Review every `incomplete` result (contrast over images, overlaps) and record manual outcomes.
- Scanners inspect the current DOM; closed dialogs/menus, unopened tabs, validation errors, and hover/focus styles are
  untested until triggered. Scan each meaningful interaction state and fail CI on violations for tested pages.
- Treat violations as defects, not a substitute for manual review; run automated checks in component and end-to-end
  tests.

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

```ts
// tests/keyboard.test.ts
import { expect, test } from '@playwright/test'

test('keyboard opens and closes the cart dialog with focus contained and returned', async ({ page }) => {
  await page.goto('/checkout')
  const trigger = page.getByRole('button', { name: 'Open cart' })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.locator(':focus')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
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

For component tests, run axe-core on rendered containers with the same tags and interaction states; fail on violations.

## Manual keyboard testing

1. Tab from the address bar through the page: logical order matches visual order, every control is reachable, and the
   skip link becomes visible and targets `<main>`.
2. Activate controls with `Enter`/`Space`; operate composite widgets with arrows/`Home`/`End`/`Escape` per APG.
3. Confirm visible focus on every control, not entirely obscured by sticky UI; no keyboard trap; shortcuts can be
   disabled/remapped.
4. Open/close dialogs/popovers: focus moves inside, is contained, returns to trigger; background inert.
5. On SPA navigation, confirm focus moves to heading/main and `document.title` updates with one announcement.
6. Test scrollable-region focus, gesture/drag alternatives, target size/spacing, pointer cancellation, motion actuation
   off, orientation, and hover/focus dismissibility.

## Screen-reader and assistive-technology testing

Use a documented matrix; test combinations your users rely on and record platform/browser/AT versions: NVDA +
Firefox/Chrome/Edge (Windows), JAWS + Chrome/Edge (Windows), VoiceOver + Safari (macOS/iOS), TalkBack + Chrome
(Android). On macOS, test Safari with Full Keyboard Access enabled; on mobile, test touch exploration and swipe
navigation.

- Verify names, roles, states (`aria-expanded`, `aria-selected`, `aria-invalid`), descriptions, reading order, and
  heading navigation.
- Verify live regions announce status/errors once, politely when routine, without flooding on rapid updates.
- Verify forms: labels, required state, error association, summary, and post-submit focus.
- Verify images/icons, media alternatives/captions/audio description, and player controls.
- Verify custom widgets against APG keyboard/state contracts; automated checks do not prove behavior.

## Visual, media, and responsive checks

- Zoom to 200% text resize and 400% at 1280px; check 320px reflow, text-spacing overrides, and clipping/overlap.
- Toggle `prefers-reduced-motion`, dark mode, forced colors/high contrast, OS text size, and 200% browser zoom; measure
  text, focus ring, border, and state contrast in each theme.
- Check captions/transcripts/audio descriptions: enable/disable tracks, verify accuracy/sync/speaker IDs/sounds, and
  test player controls with keyboard and screen reader; test live captions for latency/fallback.
- Check media/hover/pointer/touch: hover/focus content dismissible (Escape) without moving focus, hoverable, persistent;
  portrait/landscape; swipe/pinch/drag alternatives; shake/tilt disabled with fallback; pointer cancellation on release.
- Measure target size/spacing (24×24 CSS px minimum or a 2.5.8 exception; 44×44 touch best practice).

## Conformance, evidence, and reporting

- WCAG 2.2 conformance requires full pages (not isolated components), complete processes, accessibility-supported
  technologies, and non-interference; state scope when evaluating a component or partial flow.
- Follow WCAG-EM: define scope, explore, select a representative sample (templates, states, third-party embeds),
  evaluate, and report; document the sample and limitations. An Accessibility Conformance Report (ACR/VPAT) maps each
  criterion to supports/partially supports/does not support/not applicable with remarks and evidence.
- Record for each flow: URL/component, browser/OS, AT/version, steps, expected vs actual, criterion reference, evidence
  (screenshots/recordings), known limitations, and untested areas. Distinguish automated checks from manual testing and
  never write "CERTIFIED ACCESSIBLE" without full evaluation.

## Anti-patterns

- Reporting "100% accessible" from an axe scan; treating `incomplete`/exceptions as debt without owner/date.
- Testing only with a mouse, a fast desktop, or one browser/AT combination; skipping custom-widget AT checks.
- Ignoring third-party widgets/embeds, error/empty/loading/disabled states, or media/touch/orientation paths.
- Recording results without browser/AT versions or criteria references.

## Validation

- Confirm zero automated violations on key pages/stories and interaction states in CI; record incomplete reviews.
- Complete keyboard, AT-matrix, visual/zoom/reflow, media, pointer/touch, and reduced-motion scripts.
- Map findings to WCAG 2.2 AA criteria, verify names/levels on W3C, and document scope/sample/limitations.

## Sources

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) (accessed 2026-12-30).
- [WCAG 2.2 Understanding](https://www.w3.org/WAI/WCAG22/Understanding/) — content-on-hover-or-focus (accessed
  2026-12-30).
- [WAI-ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) (accessed 2026-12-30).
- [WAI Evaluating Web Accessibility](https://www.w3.org/WAI/test-evaluate/conformance/) and
  [WCAG-EM](https://www.w3.org/TR/WCAG-EM/) (accessed 2026-12-30).
- [axe-core releases](https://github.com/dequelabs/axe-core/releases),
  [rule descriptions](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md), and
  [`@axe-core/playwright`](https://www.npmjs.com/package/@axe-core/playwright) (accessed 2026-12-30).
- [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing) (accessed 2026-12-30).
