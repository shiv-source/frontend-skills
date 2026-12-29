# Responsive and Variants

**Version:** Tailwind CSS 4.3.5, CSS container queries, logical properties.

## Read this when

- Building responsive layouts, container queries, state/group/peer/ARIA/data variants, or stacked/compound variants.
- Migrating deprecated `start-*`/`end-*` positioning or using logical properties.

## Responsive breakpoints

Tailwind breakpoints are mobile-first: unprefixed styles apply at all widths, and `sm:`, `md:`, `lg:`, `xl:`, `2xl:`
apply at minimum widths. Define custom breakpoints as theme tokens (`--breakpoint-xs: 30rem;`) and use them
consistently.

```html
<div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
  <article class="rounded-card bg-surface p-4">...</article>
</div>
```

Use viewport breakpoints for page-level layout. For reusable components, prefer **container queries** so the component
responds to its own available width.

## Container queries

Mark a parent as a container with `@container` (inline-size) or `@container-size` (size container, v4.3, needed when
using block-size units such as `cqb`/`cqh`). Apply container variants with `@sm:`, `@md:`, etc., or name a container
with `@container/{name}` and target it with `@sm/{name}:`.

```html
<div class="@container">
  <article class="flex flex-col gap-2 @md:flex-row @md:items-center">
    <img class="h-24 w-24 rounded" src="/avatar.webp" alt="" />
    <div>
      <h2 class="font-semibold">Card title</h2>
      <p class="text-sm text-slate-600">Responds to the card width, not the viewport.</p>
    </div>
  </article>
</div>

<div class="@container-size">
  <div class="h-[30cqb] bg-brand-500">Uses block-size container units</div>
</div>
```

- `@container/{name}` names an inline-size container; `@container-size/{name}` names a size container.
- Define container breakpoints via `@container` variant values? Use built-in container sizes; custom container sizes can
  be set with theme tokens when needed.
- Avoid nesting many container queries that conflict; test at narrow and wide container widths.

## State and relationship variants

Tailwind provides state variants such as `hover:`, `focus:`, `focus-visible:`, `active:`, `disabled:`, `checked:`, and
more, plus relationship variants:

- `group` + `group-hover:`, `group-focus-visible:`, `group-aria-expanded:` style children based on a parent state; add
  `group` to the parent.
- `peer` + `peer-checked:`, `peer-invalid:` style siblings based on a previous sibling; add `peer` to the input/control.
- `has-*:` styles a parent based on descendant state (for example `has-checked:ring-2`).
- `aria-*:`/`aria-[...]` and `data-*:`/`data-[...]` variants style based on ARIA/data attributes; keep the underlying
  attribute synchronized with actual state.
- `supports-*:` applies styles when a feature is supported; `motion-safe:`/`motion-reduce:` gate animations.

```html
<label class="peer inline-flex items-center gap-2">
  <input class="peer sr-only" type="checkbox" />
  <span class="size-5 rounded border peer-checked:bg-brand-600 peer-focus-visible:outline-2">...</span>
  <span>Accept terms</span>
</label>
```

## Stacked and compound variants

Utility variants stack (`dark:md:hover:bg-brand-600`). In CSS with `@variant` (v4.3), you can stack variants
(`@variant hover:focus`) or apply a compound of alternatives (`@variant hover, focus`) inside custom CSS. Use these for
small custom style blocks; prefer utilities in markup when possible.

```css
.button {
  background: var(--color-brand-500);
  @variant hover:focus {
    background: var(--color-brand-600);
  }
  @variant hover, focus-visible {
    outline: 2px solid var(--color-brand-600);
    outline-offset: 2px;
  }
}
```

Order matters: earlier variants generate compound selectors in the order written; test the resulting CSS when combining
pseudo-classes or media variants.

## Logical properties and directional layout

Tailwind v4.2 added logical property utilities for internationalized/RTL layouts:

- Block spacing/size: `mbs-*`, `mbe-*`, `pbs-*`, `pbe-*`, `scroll-mbs-*`, `scroll-mbe-*`, `border-bs`, `border-be-*`,
  `block-*`, `min-block-*`, `max-block-*`, `inline-*`, `min-inline-*`, `max-inline-*`.
- Logical insets: `inset-s-*`, `inset-e-*`, `inset-bs-*`, `inset-be-*`.

`start-*` and `end-*` utilities are **deprecated** in favor of `inset-s-*` and `inset-e-*`; do not copy them into new
code.

```html
<aside class="ms-4 me-2 ps-3 pe-3 border-s border-slate-200">Sidebar</aside>
<button class="absolute inset-e-4 inset-bs-4 rounded-card bg-brand-600 px-4 py-2 text-white">Save</button>
```

## Anti-patterns

- Marking every component with viewport breakpoints when a container query better expresses reusable layout.
- Relying on `hover:` alone for essential controls or information (touch/keyboard users lose access).
- Adding `group`/`peer` to unrelated ancestors or styling based on stale ARIA/data attributes.
- Overusing arbitrary variants (`[&>*:nth-child(2)]:...`) instead of component markup or utility abstractions.
- Copying deprecated `start-*`/`end-*` positioning into new code.
- Mixing physical (`ml-*`, `left-*`) and logical (`ms-*`, `inset-s-*`) direction utilities inconsistently.
- Using `@variant` CSS blocks to recreate large component styles that belong in markup/utilities.

## Validation

- Test responsive breakpoints and container widths in the browser (resize the container, not just viewport); confirm no
  unintended horizontal overflow.
- Keyboard-test every `hover:`-only interaction and ensure `focus-visible`/state variants cover keyboard focus.
- Verify ARIA/data variants reflect real attribute state (inspect DOM after interactions).
- Check RTL layout when using logical properties; confirm directional utilities produce mirrored results.
- Compile CSS and confirm custom container queries and `@variant` rules emit expected selectors; search for deprecated
  `start-`/`end-` utilities.

## Sources

- [Tailwind CSS responsive design](https://tailwindcss.com/docs/responsive-design) and
  [container queries](https://tailwindcss.com/docs/hover-focus-and-other-states#container-queries) (accessed
  2026-12-30).
- [Tailwind CSS hover, focus, and other states](https://tailwindcss.com/docs/hover-focus-and-other-states) (accessed
  2026-12-30).
- [Tailwind CSS 4.3 release](https://tailwindcss.com/blog/tailwindcss-v4-3) for stacked/compound `@variant`,
  `@container-size`, and logical property utilities (accessed 2026-12-30).
- [MDN: CSS container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries)
  (accessed 2026-12-30).
