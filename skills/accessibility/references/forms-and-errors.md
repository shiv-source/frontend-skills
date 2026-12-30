# Forms and Errors

**Version:** WCAG 2.2 AA, WAI-ARIA 1.2, HTML Living Standard.

## Read this when

- Building forms, labels, accessible names, validation, errors, summaries, or status messages.
- Handling input purpose, on-input behavior, error prevention, redundant entry, authentication, help, or time limits.

## Controls, labels, and accessible names

- Actions use `<button type="button">`/`<button type="submit">`; navigation uses `<a href>`. Never attach click handlers
  to non-interactive `<div>`/`<span>` without role, keyboard handling, and focus.
- Every input has a visible `<label>` associated by `for`/`id` or wrapping (WCAG 3.3.2 Labels or Instructions, A).
  Placeholders are not labels; put instructions and required indicators in visible, programmatic text with `required` or
  `aria-required`, not color/asterisk alone.
- Every control needs a programmatic name; prefer visible text. Use `aria-label`/`aria-labelledby` only when no visible
  text can name it and keep names stable while loading. Decorative icons use `aria-hidden="true"`; icon-only controls
  still need a name.
- **WCAG 2.5.3 Label in Name (A):** the accessible name contains the visible label text (visible "Delete" with
  accessible "Delete item"; avoid unrelated `aria-label` dropping visible words).
- **WCAG 4.1.2 Name, Role, Value (A):** native controls provide these; custom controls must expose role, name, and
  state/value and keep them synchronized with behavior.
- **WCAG 1.3.5 Identify Input Purpose (AA):** use accurate `autocomplete` tokens (`name`, `email`, `tel`,
  `street-address`, `postal-code`, `username`, `current-password`, `new-password`, `one-time-code`, `bday`, card fields)
  and do not disable autocomplete on known-purpose fields.
- **WCAG 3.2.2 On Input (A):** changing a setting or entering text does not automatically change context (navigation,
  new window, focus move, submission) unless advised beforehand; use an explicit button or confirmation.

## Forms and errors

- Validate on submit and, when useful, after interaction—not every keystroke in a way that interrupts typing. Identify
  errors in text next to the field with `aria-describedby` and `aria-invalid="true"` (WCAG 3.3.1 Error Identification,
  A); suggest corrections (WCAG 3.3.3 Error Suggestion, AA).
- On failed submit, provide an error summary (`tabindex="-1"` container, heading, links to each invalid field); move
  focus to it for long forms (or focus the first invalid field) and announce dynamic errors with
  `role="alert"`/`role="status"`. Avoid double-announcing from live region and focus move; test with AT.
- When valid, clear the error text and remove `aria-invalid` and the `aria-describedby` error association; never
  hard-code invalid state or permanent associations.
- `novalidate` suppresses browser validation bubbles so custom/server validation can show accessible errors and a
  summary; without custom validation, keep native validation plus visible errors. `aria-errormessage` requires
  `aria-invalid="true"` and has weaker AT support than `aria-describedby`; prefer `aria-describedby` or test target AT.
- **WCAG 3.3.4 Error Prevention (Legal, Financial, Data) (AA):** for legal commitments, financial transactions, or
  user-data changes, make submissions reversible, verify data and allow correction, or confirm before finalizing—for
  example a review step or undo on a destructive Delete dialog.
- Preserve input after errors; never rely on color alone (WCAG 1.4.1). Announce status/errors via
  `role="status"`/`role="alert"` or summary focus (WCAG 4.1.3 Status Messages, AA); keep live regions mounted and avoid
  announcing every keystroke.

```html
<form id="checkout-form" novalidate>
  <div id="error-summary" role="alert" aria-labelledby="error-summary-title" tabindex="-1" hidden>
    <h2 id="error-summary-title">Check your details</h2>
    <ul></ul>
  </div>
  <label for="email">Email address</label>
  <input id="email" name="email" type="email" autocomplete="email" required />
  <p id="email-error" hidden></p>
  <button type="submit">Continue</button>
</form>
```

```js
const form = document.getElementById('checkout-form')
const email = document.getElementById('email')
const errorEl = document.getElementById('email-error')
const summary = document.getElementById('error-summary')

form.addEventListener('submit', (event) => {
  event.preventDefault()
  const error = email.value.includes('@') ? '' : 'Enter an email address like name@example.com.'
  const list = summary.querySelector('ul')
  list.replaceChildren()
  summary.hidden = errorEl.hidden = !error
  errorEl.textContent = error
  if (!error) {
    email.removeAttribute('aria-invalid')
    email.removeAttribute('aria-describedby')
    form.submit()
    return
  }
  email.setAttribute('aria-invalid', 'true')
  email.setAttribute('aria-describedby', 'email-error')
  const item = document.createElement('li')
  const link = document.createElement('a')
  link.href = '#email'
  link.textContent = error
  item.append(link)
  list.append(item)
  summary.focus()
})
```

## Redundant entry, authentication, help, and timing

- **WCAG 3.3.7 Redundant Entry (A):** information previously entered by or provided to the user that is required to be
  entered again in the same process is either auto-populated or available for the user to select. Exceptions:
  re-entering the information is essential; the information is required to ensure the security of the content;
  previously entered information is no longer valid.
- **WCAG 3.3.8 Accessible Authentication (Minimum) (AA):** a cognitive function test (such as remembering a password or
  solving a puzzle) is not required for any step in an authentication process unless that step provides at least one of:
  **Alternative** (another authentication method that does not rely on a cognitive function test); **Mechanism** (a
  mechanism to assist the user in completing the cognitive function test); **Object Recognition** (the test is to
  recognize objects); **Personal Content** (the test is to identify non-text content the user provided to the website).
- Allow paste and password managers, never block autofill, offer an accessible password visibility toggle, support
  passkeys or another alternative, and allow recovery without a memorization-only test.
- **WCAG 3.2.6 Consistent Help (A):** when help mechanisms (contact details, contact mechanism, self-help, automated
  contact) are repeated across pages, keep them in the same relative order and location unless the user changes it.
- **WCAG 2.2.1 Timing Adjustable (A):** avoid time limits; if required, let users turn off, adjust, or extend them with
  a warning at least 20 seconds before expiry (or satisfy real-time, essential, or 20-hour exceptions). Do not override
  user zoom or autocomplete behavior.

## Anti-patterns

- Clickable `div`/`span`, placeholder-only labels, or hard-coded `aria-invalid`/permanent error associations.
- Errors shown only by red border, unassociated, or left after correction; context changes automatically on input.
- Requiring re-entry without a 3.3.7 exception; blocking paste, password managers, or autofill.
- Relying on `aria-errormessage` without AT testing; missing input purpose/autocomplete tokens.
- Skipping heading levels; moving focus automatically on load or scroll.

## Validation

- Check the accessibility tree for roles, names, values, and states on controls and custom widgets.
- Submit invalid forms: confirm summary focus/links, errors associated/announced only while invalid, input preserved,
  and errors cleared on correction; verify 3.3.4 confirmation/reversibility.
- Verify 1.3.5 autocomplete tokens, 3.2.2 no context change on input, and 2.5.3 visible label text in accessible names.
- Verify 3.3.7 auto-population/selection, 3.3.8 paste/autofill/password-manager/alternative auth, 3.2.6 help order, and
  2.2.1 timing exceptions with target AT.
- Run automated label/heading checks plus manual keyboard/screen-reader checks against WCAG 2.2 AA names/levels.

## Sources

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) (accessed 2026-12-30).
- [WCAG 2.2 Understanding](https://www.w3.org/WAI/WCAG22/Understanding/) — error-identification, labels-or-instructions,
  error-suggestion, error-prevention-legal-financial-data, redundant-entry, accessible-authentication-minimum,
  consistent-help, timing-adjustable, identify-input-purpose, on-input, label-in-name, name-role-value, status-messages
  (accessed 2026-12-30).
- [WAI Forms Tutorial](https://www.w3.org/WAI/tutorials/forms/) (accessed 2026-12-30).
- [WAI-ARIA 1.2 Recommendation](https://www.w3.org/TR/wai-aria-1.2/) (accessed 2026-12-30).
- [WHATWG HTML: forms](https://html.spec.whatwg.org/multipage/forms.html) (accessed 2026-12-30).
