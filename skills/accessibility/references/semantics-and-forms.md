# Semantics and Forms

**Version:** WCAG 2.2 AA, WAI-ARIA 1.2, HTML Living Standard.

## Read this when

- Choosing HTML elements, names, landmarks, or headings.
- Building forms, validation messages, error summaries, authentication, or multi-step flows.

## Native HTML first

Use the element whose built-in semantics match the job. Native controls provide keyboard behavior, focus, and
role/name/state without ARIA.

- Actions use `<button type="button">` or `<button type="submit">`; navigation uses `<a href>`. Never attach click
  handlers to non-interactive `<div>`/`<span>` without role, keyboard handling, and focus.
- Structure pages with landmarks (`<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`) and one logical `<h1>` with
  ordered heading levels. Do not skip levels for visual styling; style with CSS.
- Lists use `<ul>`/`<ol>`/`<li>`; grouped controls use `<fieldset>`/`<legend>`; data tables use `<table>` with
  `<caption>`, `<th scope>`, and header associations.
- Images: decorative images have empty `alt=""`; informative images have concise alternative text; complex images get an
  equivalent adjacent description or long description.

```html
<header>
  <nav aria-label="Primary">
    <a href="/">Home</a>
    <a href="/account">Account</a>
  </nav>
</header>
<main>
  <h1>Checkout</h1>
  <button type="button">Apply coupon</button>
</main>
```

## Accessible names

Every interactive control needs a programmatic name. Prefer a visible `<label for="...">`, button text, or link text.
Use `aria-label`/`aria-labelledby` only when no visible text can provide the name (for example an icon-only button) and
keep the name stable while loading.

```html
<button type="button" aria-label="Close dialog">
  <svg aria-hidden="true" focusable="false"><!-- icon --></svg>
</button>
```

- Avoid placeholder-only labels; placeholders disappear on input and are not a substitute for labels.
- Link text should describe the destination out of context; avoid "click here".
- Decorative icons are `aria-hidden="true"`; icon-only controls still need an accessible name.

## Forms and errors

- Every input has a visible `<label>` programmatically associated with `for`/`id` or by wrapping (WCAG 3.3.2 Labels or
  Instructions). Use accurate `autocomplete` tokens (`email`, `current-password`, `new-password`, `one-time-code`) and
  native `required`/`aria-required` for required fields—not color or an asterisk alone.
- Validate on submit and, when useful, after interaction—not on every keystroke in a way that interrupts typing.
  Identify errors in text next to the field and associate them with `aria-describedby` and `aria-invalid="true"` (WCAG
  3.3.1 Error Identification); suggest a correction when known (WCAG 3.3.3 Error Suggestion, AA).
- On a failed submit, provide an error summary (`tabindex="-1"` container, heading, links to each invalid field) and
  move focus to it for long forms (or focus the first invalid field); announce dynamic errors with
  `role="alert"`/`role="status"`. Avoid double-announcing from a live region and focus move; test with AT.
- When a field becomes valid, clear the error text and remove `aria-invalid` and the error association
  (`aria-describedby`); never hard-code invalid state or a permanent error association.
- `novalidate` suppresses browser validation bubbles so server/custom validation can show accessible errors and a
  summary; without custom validation, keep native constraint validation plus visible errors. `aria-errormessage`
  requires `aria-invalid="true"` and has weaker AT support than `aria-describedby`; prefer `aria-describedby` or test
  target AT.
- For legal commitments, financial transactions, or changes to user data, make submissions reversible, verify and let
  users correct errors, or confirm before finalizing (WCAG 3.3.4 Error Prevention (Legal, Financial, Data), AA)—for
  example a review step or undo on a destructive Delete dialog.
- Preserve input after errors; never rely on color alone (WCAG 1.4.1); announce status/errors via
  `role="status"`/`role="alert"` or summary focus (WCAG 4.1.3 Status Messages, AA).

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

## Redundant entry and accessible authentication

- **WCAG 3.3.7 Redundant Entry (A):** information previously entered by or provided to the user that is required to be
  entered again in the same process is either auto-populated or available for the user to select. Exceptions:
  re-entering the information is essential; the information is required to ensure the security of the content;
  previously entered information is no longer valid.
- **WCAG 3.3.8 Accessible Authentication (Minimum) (AA):** a cognitive function test (such as remembering a password or
  solving a puzzle) is not required for any step in an authentication process unless that step provides at least one of:
  **Alternative** (another authentication method that does not rely on a cognitive function test); **Mechanism** (a
  mechanism to assist the user in completing the cognitive function test); **Object Recognition** (the test is to
  recognize objects); **Personal Content** (the test is to identify non-text content the user provided to the website).
- Practical compliance: allow paste and password managers, never block autofill, offer a password visibility toggle with
  an accessible label, support passkeys or another alternative method, and allow account recovery without a
  memorization-only test.
- Provide help mechanisms (contact, support, chat) in a consistent relative order and location across pages when offered
  (WCAG 3.2.6 Consistent Help, A).
- Avoid time limits for completing tasks; if a limit is required, allow extension/disable and warn before expiry (WCAG
  2.2.1 Timing Adjustable, A). Do not override user zoom/autocomplete behavior.

## Anti-patterns

- Clickable `div`/`span`, placeholder-only labels, or hard-coded `aria-invalid`/permanent error associations.
- Errors shown only by red border, unassociated with the field, or left after correction.
- Requiring re-entry without a 3.3.7 exception; blocking paste, password managers, or autofill.
- Relying on `aria-errormessage` without AT testing.
- Skipping heading levels or using headings for font size; moving focus automatically on load or scroll.

## Validation

- Check the accessibility tree for roles, names, and states on controls, headings, landmarks, and tables.
- Submit invalid forms: confirm summary focus/links, field errors associated/announced only while invalid, input
  preserved, and errors cleared on correction; verify 3.3.4 confirmation/reversibility where applicable.
- Verify 3.3.7 auto-population/selection and 3.3.8 paste/autofill/password-manager/alternative auth with target AT.
- Run automated label/heading checks plus manual keyboard/screen-reader checks.
- Verify WCAG 2.2 AA names/levels against the W3C specification.

## Sources

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) (accessed 2026-12-30).
- [WCAG 2.2 Understanding](https://www.w3.org/WAI/WCAG22/Understanding/) — redundant-entry,
  accessible-authentication-minimum, error-prevention-legal-financial-data (accessed 2026-12-30).
- [WAI Forms Tutorial](https://www.w3.org/WAI/tutorials/forms/) (accessed 2026-12-30).
- [WAI-ARIA 1.2 Recommendation](https://www.w3.org/TR/wai-aria-1.2/) (accessed 2026-12-30).
- [WHATWG HTML: forms](https://html.spec.whatwg.org/multipage/forms.html) (accessed 2026-12-30).
