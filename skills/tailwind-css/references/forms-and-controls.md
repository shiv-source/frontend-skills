# Forms and Controls

**Version:** Tailwind CSS 4.3.5, native form/validation states.

## Read this when

- Styling inputs, selects, checkboxes, radios, file inputs, validation states, autofill, or native controls with
  Tailwind variants and utilities.
- Preferring native `user-invalid:`/`user-valid:` alongside programmatic ARIA state.

## Native validation and control variants

Use native validation variants for user-facing feedback and keep programmatic `aria-invalid` in sync for assistive
technology. `user-invalid:`/`user-valid:` reflect user interaction; `invalid:`/`valid:` reflect constraint validation
immediately. Pair with text/error messaging—never color alone.

- `placeholder-shown:`, `autofill:`, `user-invalid:`, `user-valid:`, `invalid:`, `valid:`, `required:`, `disabled:`,
  `read-only:`, `checked:`, `indeterminate:`.
- `file:` variant for file inputs
  (`file:mr-3 file:rounded file:border-0 file:bg-brand-600 file:px-3 file:py-1.5 file:text-white`), `accent-*` for
  checkbox/radio/progress accents, `caret-*` for text cursor color, `field-sizing-content` for auto-growing
  inputs/textareas, and `color-scheme-*` / `scheme-*` for native control theming.
- Use `appearance-none` carefully with custom controls; keep visible focus styles (`focus-visible:` with `outline-*`/
  `outline-hidden` reference) and sufficient target size.

```html
<label class="block text-sm font-medium" for="email">Email</label>
<input
  class="mt-1 w-full rounded-card border border-slate-300 px-3 py-2 placeholder-shown:italic autofill:bg-sky-50 user-invalid:border-red-700 user-invalid:ring-1 user-invalid:ring-red-700 focus-visible:outline-2 focus-visible:outline-brand-700 field-sizing-content"
  id="email"
  name="email"
  type="email"
  required
  aria-describedby="email-error"
/>
<p id="email-error" class="mt-1 hidden text-sm text-red-700 peer-user-invalid:block">Enter a valid email address.</p>
```

```html
<label class="inline-flex items-center gap-2">
  <input class="size-5 accent-brand-600" type="checkbox" />
  <span>Accept terms</span>
</label>

<input
  class="block w-full text-sm text-slate-700 file:mr-3 file:rounded file:border-0 file:bg-brand-600 file:px-3 file:py-1.5 file:text-white"
  type="file"
/>
```

- Selects/checkboxes/radios: style with accent/checked/disabled variants; test keyboard and screen-reader semantics
  (native elements first) and defer WCAG criteria to `accessibility`.
- File inputs: `file:` styles the button; validate type/size on the server; show text errors and programmatic
  `aria-invalid`.
- Autofill: `autofill:` styles browser-autofilled fields; verify contrast in light/dark themes and test browsers.

## Dark mode and color scheme

Use `color-scheme`/`scheme-*` for native controls (scrollbars, form widgets) and pair with token-based dark mode
(`@custom-variant dark` or `prefers-color-scheme`). Ensure both themes meet contrast; test autofill/placeholder/invalid
states in each.

## Anti-patterns

- Color-only invalid state, placeholder-only labels, removing outlines without a visible replacement.
- Custom checkbox/select removing native semantics/keyboard behavior; `appearance-none` without focus styling.
- Hard-coded colors that fail dark/forced-colors; relying on `invalid:` without user-facing message.

## Validation

- Keyboard/AT test controls; verify labels/errors associated, focus visible, and native semantics preserved.
- Inspect compiled CSS for `user-invalid:`, `autofill:`, `file:`, `field-sizing-content`, `accent-*`, `color-scheme-*`
  and test both themes/forced colors.
- Confirm file/validation rules also enforced server-side.

## Sources

- [Tailwind CSS hover, focus, and other states](https://tailwindcss.com/docs/hover-focus-and-other-states) (accessed
  2026-12-30).
- [Tailwind CSS functions and directives](https://tailwindcss.com/docs/functions-and-directives) (accessed 2026-12-30).
- [Tailwind CSS 4.3 release](https://tailwindcss.com/blog/tailwindcss-v4-3) (accessed 2026-12-30).
- [MDN: CSS `:user-invalid`](https://developer.mozilla.org/en-US/docs/Web/CSS/:user-invalid) and
  [`field-sizing`](https://developer.mozilla.org/en-US/docs/Web/CSS/field-sizing) (accessed 2026-12-30).
