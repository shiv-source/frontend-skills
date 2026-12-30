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
- Do not rely on hover-only controls keyboard users cannot open (2.1.1). Hover/focus content must be dismissible,
  hoverable, and persistent (1.4.13), and hover must not move focus (3.2.1).
- Do not remove focus outlines or show focus only on `:hover`/`:focus-within`; ensure `:focus-visible` styling is
  visible on all interactive elements and meets contrast.

```css
:root {
  color-scheme: light dark;
  --focus: light-dark(#1d4ed8, #93c5fd);
}

:focus-visible {
  outline: 3px solid var(--focus);
  outline-offset: 2px;
}

@media (forced-colors: active) {
  :focus-visible {
    outline: 3px solid Highlight;
  }
}
```

The token contrasts 6.70:1 on white and 9.90:1 on `#0f172a`; do not rely on `CanvasText` alone over dark backgrounds;
keep the forced-colors fallback.

## Focus visibility and management

- **WCAG 2.4.11 Focus Not Obscured (Minimum) (AA):** focused components must not be **entirely hidden** by
  author-created content (sticky headers/footers, chat widgets, cookie banners, non-modal overlays); partial overlap
  passes AA but avoid it, and 2.4.12 (AAA) requires no part hidden. Only initial positions of user-movable content are
  assessed; user-opened content may obscure focus if the user can reveal it without advancing focus (Escape/scrolling),
  but sticky/auto-shown content gets no relief. The criterion evaluates the focused component, not the indicator (a
  hidden indicator can fail 2.4.7; translucent overlays can fail 1.4.11). Use scroll-padding/margins and layout spacing.
- Move focus deliberately when UI appears or disappears:
  - Opening a modal dialog moves focus to the first meaningful element inside (heading or first control) and returns it
    to the invoker on close if connected.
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

```ts
// lib/confirmDialog.ts
export function initConfirmDialog(): () => void {
  const dialog = document.getElementById('confirm')
  const trigger = document.getElementById('open-confirm')
  if (!(dialog instanceof HTMLDialogElement) || !(trigger instanceof HTMLButtonElement)) {
    return () => {}
  }

  const controller = new AbortController()
  const { signal } = controller
  let invoker: HTMLElement | null = null

  const open = () => {
    invoker = trigger
    if (!dialog.open) dialog.showModal()
  }
  const restoreFocus = () => {
    if (invoker?.isConnected) invoker.focus()
    else {
      const main = document.querySelector<HTMLElement>('main')
      if (main) {
        main.tabIndex = -1
        main.focus()
      }
    }
    invoker = null
  }

  trigger.addEventListener('click', open, { signal })
  dialog.addEventListener('close', restoreFocus, { signal })

  return () => {
    controller.abort()
    if (dialog.open) dialog.close()
  }
}
```

`showModal()` makes the rest inert and throws `InvalidStateError` if the dialog is disconnected, already open
non-modally (`show()`), or a popover; guard `dialog.open` and do not mix `show()`/`showModal()`. Clean up listeners on
unmount. Close requests fire cancelable `cancel`, then `close`; `closedby` (`any`, `closerequest`, `none`) controls
modal light dismissal; `method="dialog"`/`close(value)` sets `returnValue`. Restore the invoker only if connected;
otherwise focus `<main>`.

## Dragging alternatives and target size

- **WCAG 2.5.7 Dragging Movements (AA):** functionality using dragging must also be achievable with a single pointer
  without dragging, unless dragging is essential or the functionality is UA-determined and not author-modified. Keyboard
  support is required separately by 2.1.1 and does not satisfy 2.5.7. A sortable list needs Move up/Move down buttons
  that also work by keyboard.
- **WCAG 2.5.8 Target Size (Minimum) (AA):** targets are at least 24×24 CSS px, except **Spacing** (a 24 CSS px diameter
  circle centered on each undersized target's bounding box does not intersect another target or another undersized
  target's circle), **Equivalent** (same function via another control on the page meeting this criterion), **Inline**
  (in a sentence or constrained by non-target line-height), **User Agent Control** (UA-determined, unmodified by
  author), and **Essential** (presentation essential/legally required). 44×44 px is AAA (2.5.5)/touch best practice.
- Do not rely on hover-only hit areas or `@media (hover)` for essential controls.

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

- Clickable `div`/`span`, positive `tabindex`, or focus outlines removed/low-contrast.
- Unconditional `keydown` focus traps or `aria-modal="true"` without inert background.
- Autofocusing destructive dialog actions, moving focus on load, or drag-only interactions with no single-pointer
  non-drag alternative.
- Sticky headers/footers entirely hiding focused controls (or partial overlap without mitigation).
- Touch targets below 24×24 without a 2.5.8 exception; dialog listeners not cleaned up or focus restored to a detached
  trigger.

## Validation

- Keyboard-only pass: logical tab order, every control operable, composite widgets with arrows/Escape/Enter, dialog
  focus in/out, and focus returned to triggers.
- Verify focus-ring visibility/contrast in light, dark, and forced-colors; confirm sticky UI does not entirely cover
  focused elements (check partial overlap as best practice).
- Test drag interactions with keyboard and single-pointer non-drag input; measure 24×24 target size/spacing and 2.5.8
  exceptions.
- Test dialog lifecycle (open/close/Escape/cancel), listener cleanup, and connected-invoker/fallback focus restore.
- In SPAs, verify focus and `document.title` update on navigation; focus never hits `body`.

## Sources

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) — criteria 1.3.2, 1.4.11, 1.4.13, 2.1.1, 2.4.3, 2.4.7,
  2.4.11, 2.4.12, 2.5.5, 2.5.7, 2.5.8, 3.2.1, 3.2.2 (accessed 2026-12-30).
- [WCAG 2.2 Understanding](https://www.w3.org/WAI/WCAG22/Understanding/) — focus-not-obscured-minimum,
  dragging-movements, target-size-minimum (accessed 2026-12-30).
- [WAI-ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) — dialog, menu, disclosure, and focus patterns
  (accessed 2026-12-30).
- [WHATWG HTML: dialog](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element) and
  [inert](https://html.spec.whatwg.org/multipage/interaction.html#the-inert-attribute) (accessed 2026-12-30).
