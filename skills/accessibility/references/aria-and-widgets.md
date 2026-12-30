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
5. Implement the full keyboard contract for added roles; keyboard-less roles mislead AT.
6. WAI-ARIA 1.2 is the target; 1.3 is a Working Draft.
7. `aria-hidden` only for decorative/non-interactive content, never focusable; use `inert` for interactive subtrees.

## Native-first decision tree

```mermaid
flowchart TD
  A[Interaction or state?] -->|Native HTML element fits| B[Use native element first]
  A -->|No native equivalent| C[Use APG role and pattern]
  B --> D[Add ARIA only for missing state or relationship]
  C --> E[Implement keyboard contract and test with AT]
  D --> E
```

## APG widget patterns

Follow APG roles, keys, and states; roving-tabindex composites keep one focusable element.

- **Disclosure:** `<button aria-expanded aria-controls>` toggles hidden content with `Enter`/`Space`.
- **Dialog:** native `<dialog>`/`showModal()` or `role="dialog" aria-modal="true"` with name, inert background, focus
  moved/contained, Escape close, return focus; see keyboard and focus.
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
  Result counts are not APG-required; if used, use `role="status"` (4.1.3). Prefer native `<select>`/`<datalist>`.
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

| Pattern   | Essentials                                                          |
| --------- | ------------------------------------------------------------------- |
| Accordion | Button `aria-expanded`/`aria-controls`; Enter/Space; hidden panel.  |
| Listbox   | Named `listbox`/`option`, `aria-selected`; arrows, Home/End.        |
| Switch    | `switch`, `aria-checked`, label, Space; mixed: checkbox/toggle.     |
| Tree      | `tree`/`treeitem`/`group`, `aria-expanded`/`aria-selected`; arrows. |
| Grid      | `grid`/`row`/`gridcell`; 2D arrows, Home/End, Page Up/Down.         |
| Toolbar   | Named `toolbar`; roving tabindex; arrows; Tab enters/exits.         |

## Content on hover or focus

WCAG 1.4.13 Content on Hover or Focus (AA) applies when hover or focus reveals additional content that can hide:

- **Dismissible:** dismiss without moving pointer/focus (`Escape`), unless it reports an input error or does not
  obscure/replace content.
- **Hoverable:** the pointer can move onto hover content without it disappearing.
- **Persistent:** stays until hover/focus ends, dismissed, or information becomes invalid.
- **Exception:** content controlled by the user agent and not modified by the author.

APG's tooltip pattern is WIP; follow WCAG. Use `role="tooltip"` with `aria-describedby` (or `title` for brief hints),
show on hover/focus, keep focus on the trigger—never move focus on hover (3.2.1)—dismiss with `Escape`, and keep open
over trigger or tooltip. Tooltips cannot contain interactive content; use disclosure, popover, or dialog. Native
`popover="auto"` with `popovertarget` adds light dismiss, Escape, and focus restoration but no menu semantics; add
roles/scripting for custom widgets and place it after its trigger.

## Live regions

- `role="status"` implies `aria-live="polite"`/`aria-atomic="true"`—omit redundant attributes; `role="alert"` implies
  assertive/atomic for urgent messages only; generic regions set both explicitly.
- Keep the empty region mounted before updating; new nodes may not announce. Update from action handlers; clear-then-set
  next frame/task for repeats.
- Hide with `.visually-hidden` clip/1px CSS—never `display: none`, `visibility: hidden`, `hidden`, or `aria-hidden`;
  never live-announce rapid updates; keep loading names stable.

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

- `aria-describedby` links text/errors; `aria-labelledby` concatenates visible text for a name; avoid `aria-label`
  changing visible text.
- `aria-errormessage` requires `aria-invalid="true"` and has weaker AT support than `aria-describedby`; prefer
  `aria-describedby` or test AT.
- `aria-current="page"` marks current nav; `aria-expanded` exposes disclosure/menu state. Never `aria-hidden="true"` on
  focusable content; use `hidden`/`inert`.

## Anti-patterns

- `role="button"` on a `div` without keyboard/focus/state; redundant ARIA on native controls.
- `aria-modal` without inert background; focus traps without cleanup; `aria-hidden="true"` on focusable controls.
- Redundant `aria-live`/`aria-atomic` on status/alert; rapid live updates.
- Interactive tooltips, focus moved on hover, no Escape dismissal, or roving focus in combobox popups.

## Validation

- Test each widget against its APG keyboard contract; verify roles/states/names in the accessibility tree.
- Verify live announcements once with region present before update, dialog focus containment/return with inert
  background, and hover/focus content dismissible, hoverable, persistent, with no focus move on hover.
- Cross-check roles/states against WAI-ARIA 1.2 and APG.

## Sources

- [WAI-ARIA 1.2 Recommendation](https://www.w3.org/TR/wai-aria-1.2/) (accessed 2026-12-30).
- [WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/) — widget/tooltip patterns (accessed 2026-12-30).
- [WCAG 2.2 Understanding: Content on Hover or Focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html)
  (accessed 2026-12-30).
- [WHATWG HTML: popover](https://html.spec.whatwg.org/multipage/popover.html) and
  [inert](https://html.spec.whatwg.org/multipage/interaction.html#the-inert-attribute) (accessed 2026-12-30).
