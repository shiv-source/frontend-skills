# Variants and States

**Version:** Tailwind CSS 4.3.5, CSS-first variants.

## Read this when

- Applying hover/focus/active/disabled/checked, group/peer, ARIA/data, structural, media, or direction variants.
- Stacking variants or writing `@variant` blocks in custom CSS.

## Variant catalog

- **User/action states:** `hover:`, `focus:`, `focus-visible:`, `focus-within:`, `active:`, `visited:`, `disabled:`,
  `enabled:`, `checked:`, `indeterminate:`, `default:`, `required:`, `valid:`/`invalid:`, `user-valid:`/`user-invalid:`,
  `placeholder-shown:`, `autofill:`, `read-only:`, `open:`, `popover-open:`, `target:`.
- **Relationship:** `group` + `group-*:`, named `group/{name}` + `group-hover/{name}:`, `peer` + `peer-*:` (previous
  sibling), named `peer/{name}`, `has-*:`/`group-has-*`/`peer-has-*`, `in-*:` (descendant), `not-*:` negations.
- **Structural:** `first:`, `last:`, `only:`, `odd:`/`even:`, `first-of-type:`, `last-of-type:`, `nth-*`, `nth-last-*`,
  `nth-of-type-*`, `empty:`, `*:` (children), `**:` (descendants); `details-content:` and `starting:` for details/entry
  animations; `inert:` for inert descendants.
- **State/attribute:** `aria-*:`/`aria-[...]`, `data-*:`/`data-[...]`, `supports-[display:grid]:` or named
  `supports-backdrop-filter:`; named `aria-*` booleans such as `aria-invalid:`, `aria-expanded:`, `aria-selected:`,
  `aria-pressed:`, and `aria-sort` arbitrary forms compile in v4.3.5.
- **Media/platform:** `sm:`–`2xl:`, `max-*:`/ranges, `portrait:`/`landscape:`, `motion-safe:`/`motion-reduce:`,
  `contrast-more:`/`contrast-less:`, `forced-colors:`/`not-forced-colors:`, `print:`, `dark:`, pointer variants
  (`pointer-coarse:`, `pointer-fine:`, `any-pointer-*`), `rtl:`/`ltr:`.
- **Group/peer examples:** `group` on parent with `group-focus-visible:`, `group-has-checked:`; `peer` only on the
  control (`<input class="peer">`) and styles on following siblings (`peer-checked:`). Do not put `peer` on labels or
  unrelated elements.

```html
<label class="inline-flex items-center gap-2">
  <input class="peer sr-only" type="checkbox" />
  <span
    aria-hidden="true"
    class="size-5 rounded border peer-checked:bg-brand-600 peer-focus-visible:outline-2 peer-focus-visible:outline-brand-600"
  ></span>
  <span>Accept terms</span>
</label>
```

## Stacking and `@variant`

Utility variants stack in order (`dark:md:hover:bg-brand-600`). In CSS, `@variant` (v4.0; v4.3 added comma alternatives
and stacking) applies variants without duplicating selectors: `@variant hover` (hover), `@variant hover:focus` (both),
and `@variant hover, focus-visible` (either). Earlier variants nest outward; verify generated selectors for combined
pseudo/media variants and avoid using `@variant` blocks for large component systems that belong in markup.

```css
.button {
  background: var(--color-brand-500);
  @variant hover {
    background: var(--color-brand-600);
  }
  @variant hover:focus {
    background: var(--color-brand-700);
  }
  @variant hover, focus-visible {
    outline: 2px solid var(--color-brand-600);
    outline-offset: 2px;
  }
}
```

## Anti-patterns

- Hover-only essential controls; stale ARIA/data attributes styled without real state.
- Redundant `peer` on labels/ancestors; `group`/`peer` on unrelated nodes.
- Treating `@variant hover:focus` (both) as either/or; use comma alternatives for either.
- Overusing arbitrary variants (`[&>*:nth-child(2)]:...`) instead of component structure.

## Validation

- Keyboard-test interactions; inspect DOM attributes for ARIA/data variants; verify generated CSS selectors for
  stacked/compound/`@variant` rules and print/forced-colors/RTL variants.

## Sources

- [Tailwind CSS hover, focus, and other states](https://tailwindcss.com/docs/hover-focus-and-other-states) (accessed
  2026-12-30).
- [Tailwind CSS 4.3 release](https://tailwindcss.com/blog/tailwindcss-v4-3) for `@variant` stacking/alternatives
  (accessed 2026-12-30).
- [Tailwind CSS functions and directives](https://tailwindcss.com/docs/functions-and-directives) (accessed 2026-12-30).
