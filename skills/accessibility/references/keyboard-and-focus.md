# Keyboard and Focus

**Version:** WCAG 2.2 AA, WAI-ARIA 1.2, WAI-ARIA APG.

## Read this when

- Implementing keyboard support, focus order, focus visibility, modal dialogs, menus, or route-change focus.
- Fixing focus traps, obscured focus, drag-only interactions, or small touch targets.

## Keyboard operability

Every action available by pointer must be available by keyboard (WCAG 2.1.1). Use native interactive elements first;
they already implement activation, focus, and state. Do not add `tabindex` to non-interactive elements unless also
adding a complete keyboard contract.

- `Tab`/`Shift+Tab` move between focusable controls; `Enter`/`Space` activate buttons; `Escape` dismisses
  popovers/dialogs; arrow keys operate composite widgets (tabs, menus, listboxes, sliders, grids) per APG.
- Avoid positive `tabindex` values; DOM order should match visual order (WCAG 1.3.2, 2.4.3).
- Do not rely on hover-only or reveal-on-hover controls that keyboard users cannot open (WCAG 2.1.1).
- Do not remove focus outlines or show focus only on `:hover`/`:focus-within`; ensure `:focus-visible` styling is
  visible on all interactive elements and meets contrast.

```css
:focus-visible {
  outline: 3px solid CanvasText;
  outline-offset: 2px;
}
```

## Focus visibility and management

- Focus must remain visible and not be hidden behind sticky headers, toolbars, banners, or footers (WCAG 2.4.11 Focus
  Not Obscured Minimum). Use scroll-padding/margins and layout spacing so focused controls are visible.
- Move focus deliberately when UI appears or disappears:
  - Opening a modal dialog moves focus to the first meaningful element inside (usually the dialog heading or first
    control) and returns focus to the trigger on close.
  - Closing a disclosure/menu returns focus to its trigger when appropriate.
  - Route changes in single-page apps move focus to the page heading/main region and update `document.title`.
- Do not move focus automatically on page load, scroll, or unrelated state changes (WCAG 3.2.1, 3.2.2).
- Use the native `<dialog>` element with `showModal()` or the `inert` attribute for modal surfaces. Do not build fragile
  `keydown` focus traps that only wrap `Tab`; ensure background content is inert and focus stays within the modal until
  dismissed.

```html
<dialog id="confirm" aria-labelledby="confirm-title">
  <h2 id="confirm-title">Delete this item?</h2>
  <p>This action cannot be undone.</p>
  <form method="dialog">
    <button type="submit" value="cancel" autofocus>Cancel</button>
    <button type="submit" value="delete">Delete</button>
  </form>
</dialog>
<button type="button" id="open-confirm">Open confirmation</button>
```

```js
const dialog = document.getElementById('confirm')
const trigger = document.getElementById('open-confirm')
trigger.addEventListener('click', () => dialog.showModal())
dialog.addEventListener('close', () => trigger.focus())
```

## Dragging alternatives and target size

- Any drag interaction needs a single-pointer or keyboard alternative (WCAG 2.5.7 Dragging Movements): for example a
  reorder control with Move up/Move down buttons, numeric entry, or cut/paste controls.
- Interactive targets should be at least 24×24 CSS px, or spaced so a 24px circle around each does not intersect another
  target's circle (WCAG 2.5.8 Target Size Minimum). Larger targets (44×44) are easier on touch.
- Do not rely on hover-only hit areas or `@media (hover)` to reveal essential controls.

## Route changes and SPA focus

When navigation changes the page without a full reload, manage focus and titles explicitly:

- Update `document.title` to reflect the new page.
- Move focus to the `<main>` element (with `tabindex="-1"` and no visible outline) or the new page's `<h1>`.
- Ensure the route change is announced by keeping landmarks/headings accurate; avoid announcing the entire page in a
  live region.
- Reset focus after closing overlays; do not let focus fall back to `body`.

```js
export function moveFocusToMain() {
  const main = document.querySelector('main')
  if (main) {
    main.setAttribute('tabindex', '-1')
    main.focus({ preventScroll: false })
  }
}
```

## Anti-patterns

- Clickable `div`/`span` with no keyboard handling or focus.
- Positive `tabindex` values reordering focus illogically.
- Removing focus outlines globally.
- Focus traps built from unconditional `keydown` handlers, or `aria-modal="true"` without inert background.
- Autofocusing destructive actions in dialogs, or moving focus on load.
- Drag-only sorting/placement with no button or keyboard alternative.
- Sticky headers obscuring focused form fields during keyboard navigation.
- Small icon-only touch targets below the 24×24 minimum without spacing exceptions.

## Validation

- Keyboard-only pass: tab through the page in logical order, activate every control, operate composite widgets with
  arrows/Escape/Enter, open/close dialogs, and verify focus returns to triggers.
- Verify focus ring visibility on light/dark/high-contrast themes and that sticky UI does not cover focused elements
  while scrolling.
- Test drag interactions' alternatives with keyboard and single pointer.
- Measure target sizes/spacing for interactive controls.
- In SPAs, verify focus and `document.title` update on route navigation and no focus lands on `body`.

## Sources

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) — success criteria 2.1.1, 2.4.3, 2.4.7, 2.4.11, 2.5.7, 2.5.8,
  3.2.1, 3.2.2 (accessed 2026-12-30).
- [WAI-ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) — dialog, menu, disclosure, and focus patterns
  (accessed 2026-12-30).
- [MDN: Dialog element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog) and
  [inert](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/inert) (accessed 2026-12-30).
- [WAI-ARIA 1.2 Recommendation](https://www.w3.org/TR/wai-aria-1.2/) (accessed 2026-12-30).
