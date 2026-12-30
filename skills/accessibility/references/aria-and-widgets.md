# ARIA and Widgets

**Version:** WAI-ARIA 1.2 Recommendation, WAI-ARIA APG, WCAG 2.2 AA.

## Read this when

- Using ARIA roles/states/properties, building APG widgets, live regions, tooltips/popovers, or dialogs.

## ARIA rules

1. Native HTML first; add ARIA only when native semantics cannot express the pattern.
2. No redundant roles/attributes on native elements (`<button role="button">`, `role="status"`).
3. No `aria-label` on elements without a semantic role (generic `<div>` cannot be named).
4. Sync states with behavior: `aria-expanded`, `aria-selected`, `aria-checked`, `aria-current`, `aria-invalid`,
   `aria-pressed`, `aria-hidden`.
5. Implement the full keyboard contract for added roles; a role without keyboard behavior misleads AT.
6. WAI-ARIA 1.2 is the target; 1.3 is a Working Draft.
7. `aria-hidden` only for decorative/non-interactive content, never focusable; use `inert` for interactive subtrees.

## APG widget patterns

Follow APG roles, keys, and states; roving-tabindex composites keep one focusable element.

- **Disclosure:** `<button aria-expanded aria-controls>` toggles hidden content with `Enter`/`Space`.
- **Dialog:** native `<dialog>`/`showModal()` or `role="dialog" aria-modal="true"` with name, inert background, focus
  moved/contained, Escape close, focus returned to trigger; see keyboard and focus.
- **Tabs:** named `tablist`; `tab` has `aria-selected`, `aria-controls`, `type="button"`, roving `tabindex` (`0` active,
  `-1` others); `tabpanel` has `aria-labelledby`, and `tabindex="0"` if it lacks focusable content. Left/Right move;
  vertical tablists set `aria-orientation="vertical"` and use Up/Down. `Home`/`End` optional. Auto-activate on focus or
  manually with `Enter`/`Space`; `Tab` enters the active panel. Markup is structure only: script `tabindex`, selection,
  `hidden`, cleanup.
- **Menu button:** named button with `aria-haspopup="menu"` and `aria-expanded`; required `Enter`/`Space` open and focus
  the first item; optional Down/Up open first/last. In the menu, Down/Up move (wrap optional), `Home`/`End` first/last,
  `Enter` activates, `Escape` closes and returns focus to the button, `Tab`/`Shift+Tab` leave and close; type-ahead
  optional. Name it (`aria-labelledby`/`aria-label`); default vertical. Never use menu roles for site navigation.
- **Combobox:** input with `role="combobox"`, name, `aria-expanded`, `aria-controls`, matching `aria-autocomplete`
  (`none`/`list`/`both`); popup is listbox, grid, tree, or dialog (`aria-haspopup` for non-listbox). Focus stays on the
  input; listbox/grid/tree popups use `aria-activedescendant` and `aria-selected="true"` on the selected option—no
  roving focus inside; dialog popups move focus in. Arrows open/move, `Enter` accepts, `Escape` closes/returns focus.
  Result counts are not APG-required; if used, use separate `role="status"` (4.1.3). Prefer native
  `<select>`/`<datalist>`.
- **Slider:** accessible name required (`label`/`aria-labelledby`/`aria-label`) on the focusable handle with
  `role="slider"` and decimal `aria-valuemin`/`aria-valuemax`/`aria-valuenow`; `aria-valuetext` only for
  non-user-friendly values ("50%", "Medium"); `aria-orientation="vertical"` only when vertical. Required: Right/Up
  increase, Left/Down decrease, `Home` first, `End` last; `PageUp`/`PageDown` optional. Prefer `<input type="range">`.

```html
<div role="tablist" aria-label="Settings">
  <button type="button" role="tab" id="t1" aria-selected="true" aria-controls="p1" tabindex="0">Profile</button>
  <button type="button" role="tab" id="t2" aria-selected="false" aria-controls="p2" tabindex="-1">Security</button>
</div>
<section role="tabpanel" id="p1" aria-labelledby="t1" tabindex="0">Profile</section>
<section role="tabpanel" id="p2" aria-labelledby="t2" tabindex="0" hidden>Security</section>
```

| Pattern   | Essentials                                                             |
| --------- | ---------------------------------------------------------------------- |
| Accordion | Button `aria-expanded`/`aria-controls`; Enter/Space; hidden panel.     |
| Listbox   | Named `listbox`/`option`, `aria-selected`; arrows, Home/End.           |
| Switch    | `role="switch"`, `aria-checked`, label, Space; mixed: checkbox/toggle. |
| Tree      | `tree`/`treeitem`/`group`, `aria-expanded`/`aria-selected`; arrows.    |
| Grid      | `grid`/`row`/`gridcell`; 2D arrows, Home/End, Page Up/Down.            |
| Toolbar   | Named `toolbar`; roving tabindex; arrows; Tab enters/exits.            |

## Content on hover or focus

WCAG 1.4.13 Content on Hover or Focus (AA) applies when hover or focus reveals additional content that can hide:

- **Dismissible:** dismiss without moving pointer/focus (`Escape`), unless it reports an input error or does not
  obscure/replace content.
- **Hoverable:** the pointer can move onto hover-triggered content without it disappearing.
- **Persistent:** stays until hover/focus ends, dismissed, or information becomes invalid.
- **Exception:** content controlled by the user agent and not modified by the author.

APG's tooltip pattern is WIP; follow WCAG. Use `role="tooltip"` with `aria-describedby` from the trigger (or `title` for
brief hints), show on hover/focus, keep focus on the trigger—never move focus on hover (3.2.1)—dismiss with `Escape`,
and keep it open over trigger or tooltip. Tooltips cannot contain interactive content; use disclosure, popover, or
dialog. Native `popover="auto"` with `popovertarget` adds light dismiss, Escape, and focus restoration but no menu
semantics; add roles/scripting for custom widgets and place it after its trigger.

## Live regions

- `role="status"` implies `aria-live="polite"` and `aria-atomic="true"`—omit redundant attributes; `role="alert"`
  implies assertive/atomic and is only for time-sensitive messages. Generic regions set both explicitly.
- Keep the empty region mounted before updating; new nodes may not announce. Update from an action handler after parse;
  clear-then-set next frame/task when repeated text must re-announce.
- Hide visually with `.visually-hidden` clip/1px CSS—never `display: none`, `visibility: hidden`, `hidden`, or
  `aria-hidden="true"`. Never live-announce rapid updates; keep loading button names stable.

```html
<p id="save-status" class="visually-hidden" role="status"></p>
<button type="button" id="save">Save draft</button>
```

```css
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}
```

```js
const status = document.getElementById('save-status')
document.getElementById('save').addEventListener('click', () => {
  status.textContent = ''
  requestAnimationFrame(() => (status.textContent = 'Draft saved.'))
})
```

## Accessible descriptions and relationships

- `aria-describedby` links supporting text/errors; `aria-labelledby` concatenates visible text for a name; avoid
  `aria-label` changing visible text.
- `aria-errormessage` requires `aria-invalid="true"` and has weaker AT support than `aria-describedby`; prefer
  `aria-describedby` or test AT.
- `aria-current="page"` marks the current nav item; `aria-expanded` exposes disclosure/menu state. Never
  `aria-hidden="true"` on focusable content; use `hidden`/`inert`.

## Anti-patterns

- `role="button"` on a `div` without keyboard/focus/state; redundant ARIA on native controls.
- `aria-modal` without inert background; focus traps without cleanup.
- Redundant `aria-live`/`aria-atomic` on status/alert; rapidly updating live content.
- Interactive tooltips, focus moved on hover, no Escape dismissal, roving focus in combobox popups, or
  `aria-hidden="true"` on focusable controls.
- Assuming axe/ARIA checks prove keyboard behavior.

## Validation

- Test each widget against its APG keyboard contract; verify roles/states/names in the accessibility tree.
- Verify live announcements occur once with the region present before update, dialog focus containment/return and inert
  background, and hover/focus content that is Escape-dismissible, hoverable, persistent, and never moves focus on hover.
- Cross-check roles/states against WAI-ARIA 1.2 and APG for the supported browser set.

## Sources

- [WAI-ARIA 1.2 Recommendation](https://www.w3.org/TR/wai-aria-1.2/) (accessed 2026-12-30).
- [WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/) — widget and tooltip patterns (accessed 2026-12-30).
- [WCAG 2.2 Understanding: Content on Hover or Focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html)
  (accessed 2026-12-30).
- [WHATWG HTML: popover](https://html.spec.whatwg.org/multipage/popover.html) and
  [inert](https://html.spec.whatwg.org/multipage/interaction.html#the-inert-attribute) (accessed 2026-12-30).
