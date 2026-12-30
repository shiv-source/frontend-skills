# Keyboard and Focus

**Version:** WCAG 2.2 AA, WAI-ARIA 1.2, WAI-ARIA APG.

## Read this when

- Implementing keyboard support, focus order, focus visibility, modal dialogs, menus, or route-change focus.
- Fixing focus traps, obscured focus, shortcuts, hiding semantics, or scrollable regions.

## Keyboard operability

Every action available by pointer must be available by keyboard (WCAG 2.1.1). Use native interactive elements first;
they already implement activation, focus, and state. Do not add `tabindex` to non-interactive elements unless also
adding a complete keyboard contract.

- `Tab`/`Shift+Tab` move between focusable controls; `Enter`/`Space` activate buttons; `Escape` dismisses
  popovers/dialogs; arrow keys operate composite widgets (tabs, menus, listboxes, sliders, grids) per APG.
- **WCAG 2.1.4 Character Key Shortcuts (A):** single-character shortcuts (letter/number/symbol without a modifier) must
  be turn-off-able, remappable with a modifier, or active only while focused; never override browser/AT keys.
- Avoid positive `tabindex` values; DOM order should match visual order (WCAG 1.3.2, 2.4.3).
- Keep an exit from every focused component with Tab/Shift+Tab or Escape; modal dialogs must close via Escape/close
  controls (WCAG 2.1.2 No Keyboard Trap, A).
- Do not rely on hover-only controls keyboard users cannot open (2.1.1). Hover/focus content must be dismissible,
  hoverable, and persistent (1.4.13), and hover must not move focus (3.2.1).
- Do not remove focus outlines or show focus only on `:hover`/`:focus-within`; ensure `:focus-visible` styling is
  visible on all interactive elements and meets contrast (WCAG 2.4.7 Focus Visible, AA).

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

Token contrast: 6.70:1 on white, 9.90:1 on `#0f172a`. Avoid `CanvasText` alone on custom dark backgrounds; keep the
forced-colors fallback.

## Focus visibility and management

- **WCAG 2.4.11 Focus Not Obscured (Minimum) (AA):** focused components must not be **entirely hidden** by
  author-created content (sticky headers/footers, chat widgets, cookie banners, non-modal overlays). Partial overlap
  passes AA but avoid it; 2.4.12 (AAA) requires no part hidden. Only initial positions of user-movable content are
  assessed; user-opened content may obscure focus if revealing it needs no focus advance (Escape/scrolling), but
  sticky/auto-shown content gets no relief. It assesses the focused component, not the indicator (hidden indicators can
  fail 2.4.7; translucent overlays can fail 1.4.11). Use scroll-padding/margins.
- Move focus deliberately when UI appears or disappears: opening a modal dialog focuses the first meaningful element
  inside (heading or first control) and returns focus to a connected invoker on close; closing a disclosure/menu returns
  focus to its trigger when appropriate.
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
modal light dismissal; `method="dialog"`/`close(value)` sets `returnValue`. Restore a connected invoker, else focus
`<main>`.

## Hiding, scrolling, and popovers

- **Hiding matrix:** `hidden` removes content from rendering, AT, and focus; `inert` removes focus/interaction/AT
  exposure but keeps layout (modal background); `aria-hidden="true"` removes only AT exposure and does not stop focus or
  clicks—never use on focusable content; `disabled` disables a form control, not regions.
- Make scrollable (`overflow: auto`/`scroll`) regions keyboard-operable: when a region has no focusable descendants,
  give it `tabindex="0"`, a role/name (`role="region"` with `aria-label`), and visible focus so keyboard/AT users can
  scroll it (axe `scrollable-region-focusable`).
- Use native non-modal `popover="auto"` with `popovertarget`: it opens in the top layer, light-dismisses on outside
  click/Escape, and restores focus to the trigger; place it after the trigger in reading order. Use `popover="manual"`
  only with explicit close controls, add roles/scripting for custom widgets, and verify the trigger's name and expanded
  state with target AT.

## Route changes and SPA focus

When navigation changes the page without a full reload:

- Update `document.title` before moving focus to `<main>` (`tabindex="-1"`) or the new page's `<h1>`; place the target
  where it is not hidden behind sticky UI.
- If the router provides a route announcer (for example Next.js), verify one announcement and do not add a second live
  region; keep landmarks/headings accurate.
- Reset focus after closing overlays; never fall back to `body`.

```ts
// lib/routeFocus.ts
export function moveFocusToMain(title: string): void {
  document.title = title
  const main = document.querySelector<HTMLElement>('main')
  if (!main) return
  main.tabIndex = -1
  main.focus()
}
```

## Anti-patterns

- Clickable `div`/`span`, positive `tabindex`, or focus outlines removed/low-contrast.
- Unconditional `keydown` focus traps or `aria-modal="true"` without inert background.
- Autofocusing destructive dialog actions or moving focus on load.
- Sticky headers/footers entirely hiding focused controls (or unmitigated overlap).
- Uncleaned dialog listeners or focus returned to a detached trigger; `aria-hidden` on focusable content.

## Validation

- Keyboard pass: logical tab order, all controls operable, composite widgets with arrows/Escape/Enter, dialog focus
  in/out.
- Verify focus-ring contrast in light/dark/forced-colors; sticky UI must not entirely cover focused elements (avoid
  overlap).
- Test shortcut off/remap/active-only, scrollable-region focus, and `hidden`/`inert`/`aria-hidden` behavior.
- Test dialog lifecycle (open/close/Escape/cancel), cleanup/invoker fallback, popover open/Escape/focus return, and SPA
  focus/title without duplicate announcer.

## Sources

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) — criteria 1.3.2, 1.4.11, 1.4.13, 2.1.1, 2.1.4, 2.4.3, 2.4.7,
  2.4.11, 2.4.12, 3.2.1, 3.2.2 (accessed 2026-12-30).
- [WCAG 2.2 Understanding](https://www.w3.org/WAI/WCAG22/Understanding/) — focus-not-obscured-minimum,
  character-key-shortcuts (accessed 2026-12-30).
- [WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/) (accessed 2026-12-30).
- [WHATWG HTML: dialog](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element),
  [popover](https://html.spec.whatwg.org/multipage/popover.html),
  [inert](https://html.spec.whatwg.org/multipage/interaction.html#the-inert-attribute), and
  [hidden](https://html.spec.whatwg.org/multipage/interaction.html#the-hidden-attribute) (accessed 2026-12-30).
