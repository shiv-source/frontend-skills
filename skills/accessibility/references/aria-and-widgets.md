# ARIA and Widgets

**Version:** WAI-ARIA 1.2 Recommendation, WAI-ARIA APG, WCAG 2.2 AA.

## Read this when

- Using ARIA roles, states, or properties, or building custom widgets with the APG patterns.
- Implementing live regions, custom comboboxes, tabs, menus, sliders, or dialogs.

## ARIA rules

1. Use native HTML first. Add ARIA only when the native element cannot express the required pattern.
2. Do not add redundant roles to native elements (`<button role="button">`); it adds no value and can conflict.
3. Do not use `aria-label` on elements with no semantic role (a generic `<div>` cannot be named).
4. Keep ARIA states synchronized with visible and actual behavior: `aria-expanded`, `aria-selected`, `aria-checked`,
   `aria-current`, `aria-invalid`, `aria-pressed`, `aria-hidden`.
5. Implement the full keyboard contract for any widget role you add. A role without keyboard behavior is a lie to
   assistive technology.
6. WAI-ARIA 1.3 is a Working Draft. Target 1.2; do not rely on draft-only roles/properties in production.
7. Use `aria-hidden="true"` only on decorative/non-interactive content; never on focusable elements. Prefer `inert` for
   hiding whole interactive subtrees.

```html
<!-- Good: native button + disclosed content -->
<button type="button" aria-expanded="false" aria-controls="details-1">Shipping details</button>
<div id="details-1" hidden>Free shipping over $50.</div>
```

## APG widget patterns

Follow the APG pattern for roles, expected keyboard keys, and state management. Implement the keyboard behavior and
roles together.

- **Disclosure:** `<button aria-expanded aria-controls>` toggles hidden content; `Enter`/`Space` toggles.
- **Dialog:** native `<dialog>`/`showModal()` or `role="dialog" aria-modal="true"` with accessible name, focus moved in
  on open, focus contained via inert/background, `Escape` closes, focus returns to trigger.
- **Tabs:** `role="tablist"`, `role="tab"` with `aria-selected` and `aria-controls`, `role="tabpanel"` with
  `aria-labelledby`; arrow keys move between tabs, `Home`/`End` jump, `Tab` moves into the panel.
- **Menu button:** trigger with `aria-haspopup="menu"` and `aria-expanded`; menu with `role="menu"` and
  `role="menuitem"`; arrows move, `Escape` closes and returns focus. Do not use menu roles for site navigation;
  navigation is a list of links, not an application menu.
- **Combobox:** input with `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant` (or roving
  focus); listbox with `role="listbox"`/`role="option"`; arrows open/move, `Enter` selects, `Escape` closes, typed
  filtering announces result counts.
- **Slider:** `role="slider"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext` and
  `aria-orientation`; arrow/PageUp/PageDown/Home/End keys adjust value. Prefer `<input type="range">` with a visible
  label when it fits.

```html
<div role="tablist" aria-label="Account settings">
  <button role="tab" id="tab-profile" aria-selected="true" aria-controls="panel-profile">Profile</button>
  <button role="tab" id="tab-security" aria-selected="false" aria-controls="panel-security" tabindex="-1">
    Security
  </button>
</div>
<section role="tabpanel" id="panel-profile" aria-labelledby="tab-profile" tabindex="0">Profile settings</section>
<section role="tabpanel" id="panel-security" aria-labelledby="tab-security" tabindex="0" hidden>
  Security settings
</section>
```

## Live regions

Live regions announce dynamic content without moving focus. Use them sparingly and predictably.

- `role="status"` or `aria-live="polite"` for routine updates (saved, search result count, form errors summary).
- `role="alert"` or `aria-live="assertive"` only for time-sensitive, important messages; never for every status update.
- The live region must exist in the DOM before content changes (or use the appropriate role insertion; safer to keep an
  empty container mounted and update its text).
- Do not put rapidly updating content (progress spinners ticking every second, streaming tokens) in a live region;
  announce coarse state changes instead.
- Keep accessible names stable while loading; do not remove a button's name when replacing it with a spinner.

```html
<p id="save-status" role="status" aria-live="polite"></p>
<script>
  const status = document.getElementById('save-status')
  status.textContent = 'Draft saved.'
</script>
```

## Accessible descriptions and relationships

- `aria-describedby` links supporting text/errors; `aria-labelledby` concatenates visible text for the name.
- Avoid `aria-label` duplicating visible text differently unless additional context is needed; if visible label text is
  "Delete", the accessible name should contain "Delete".
- Use `aria-current="page"` for current navigation item; `aria-expanded` for disclosure/menu states.
- Do not use `aria-hidden="true"` on a container holding focusable elements — keyboard focus can still land on hidden
  controls. Use `hidden`/`inert`.

## Anti-patterns

- `role="button"` on a `div` without keyboard activation, focus, and state.
- Redundant ARIA on native controls or `aria-label` on generic elements.
- Adding `aria-modal` without actually making background content inert/focus-contained.
- `aria-live="assertive"` for all status updates or live regions containing rapidly updating content.
- Replacing a button's text with an unlabeled spinner while pending.
- `aria-hidden="true"` on focusable controls or menus.
- Assuming a custom widget works because an automated checker reports no ARIA errors; keyboard behavior must be tested
  manually.

## Validation

- Test each custom widget with keyboard only against its APG keyboard contract; verify roles, states, and names in the
  browser accessibility tree.
- Verify live announcements with a screen reader (polite vs assertive, no duplicate announcements, existing region
  before update).
- Confirm focus containment and return for dialogs/menus and that background content is inert.
- Run axe/automated checks for ARIA misuse; they do not prove keyboard behavior.
- Cross-check roles and properties against WAI-ARIA 1.2 and the APG for the installed/supported browser set.

## Sources

- [WAI-ARIA 1.2 Recommendation](https://www.w3.org/TR/wai-aria-1.2/) (accessed 2026-12-30).
- [WAI-ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) — patterns and keyboard interaction (accessed
  2026-12-30).
- [WAI-ARIA 1.3 Working Draft](https://www.w3.org/TR/wai-aria-1.3/) — status reference only (accessed 2026-12-30).
- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) (accessed 2026-12-30).
- [MDN: ARIA](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA) (accessed 2026-12-30).
