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

- Every input has a visible `<label>` programmatically associated with `for`/`id` or by wrapping.
- Provide instructions and required indicators in visible, programmatic text; use `aria-required` or the native
  `required` attribute, not color/asterisk alone.
- Validate on submit and after interaction, not on every keystroke in a way that interrupts typing.
- Show errors in text and tie each message to its field with `aria-describedby` and `aria-invalid="true"`. Provide an
  error summary with links to invalid fields for long forms.
- Preserve user-entered data after errors. Do not require the same information twice in one flow (WCAG 3.3.7 Redundant
  Entry), except where re-entry is essential or re-authentication is required.
- Announce dynamic errors with an appropriate live region or summary focus move; never rely on color or border color
  alone (WCAG 1.4.1).

```html
<form novalidate>
  <label for="email">Email address</label>
  <input id="email" name="email" type="email" autocomplete="email" aria-describedby="email-error" aria-invalid="true" />
  <p id="email-error">Enter an email address in the format name@example.com.</p>
  <button type="submit">Continue</button>
</form>
```

## Accessible authentication and help

- Allow paste and password managers; never block autofill or require cognitive-function tests without an alternative
  (WCAG 3.3.8 Accessible Authentication). Offer mechanisms such as password visibility toggles with clear labels and
  alternative authentication.
- Provide help mechanisms (contact, support, chat) in a consistent location across pages when offered (WCAG 3.2.6
  Consistent Help).
- Avoid time limits for completing tasks; if a limit is required, allow extension/disable and warn before expiry.
- Keep autocomplete tokens accurate (`email`, `current-password`, `new-password`, `one-time-code`) and do not override
  user zoom/autocomplete behavior.

## Anti-patterns

- Clickable `div`/`span` instead of `button`/`a`.
- Placeholder-only labels or labels replaced by icons.
- Error messages shown only by red border or color, or not associated with the field.
- Removing inputs or requiring re-entry of already provided data after validation failure.
- Blocking paste, password managers, or autofill in login/signup flows.
- Skipping heading levels or using headings solely for font size.
- Moving focus automatically on page load or scroll without user action.

## Validation

- Check the accessibility tree (browser DevTools) for correct roles, names, and states on controls, headings, landmarks,
  and tables.
- Submit invalid forms: confirm field errors are announced/associated, focus/error summary is usable, and input is
  preserved.
- Verify authentication allows paste/autofill/password managers and offers recovery without cognitive tests.
- Run automated checks for labels and heading order; supplement with manual keyboard/screen-reader checks.
- Verify WCAG 2.2 AA criteria names and levels against the W3C specification before citing them.

## Sources

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) (accessed 2026-12-30).
- [WAI-ARIA 1.2 Recommendation](https://www.w3.org/TR/wai-aria-1.2/) (accessed 2026-12-30).
- [WAI-ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) (accessed 2026-12-30).
- [MDN: HTML forms and labels](https://developer.mozilla.org/en-US/docs/Learn/Forms) (accessed 2026-12-30).
