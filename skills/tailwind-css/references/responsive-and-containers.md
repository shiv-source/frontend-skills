# Responsive Layout and Containers

**Version:** Tailwind CSS 4.3.5, CSS media/container queries, logical properties.

## Read this when

- Building responsive layouts with min/max/range breakpoints, container queries, or logical properties for RTL.
- Choosing viewport breakpoints versus reusable component containers.

## Breakpoints, ranges, and arbitrary values

Tailwind breakpoints are mobile-first (`sm:`..`2xl:` min-width). Define custom breakpoints with `--breakpoint-*` theme
tokens. Use `max-*` for max-width, range variants for bounded intervals (`md:max-lg:`), and arbitrary values
(`min-[320px]:`, `max-[480px]:`) sparingly when tokens cannot express the design.

```html
<div class="grid grid-cols-1 gap-4 md:grid-cols-2 md:max-lg:gap-6 xl:grid-cols-3 min-[1600px]:grid-cols-4">
  <article class="rounded-card bg-surface p-4">...</article>
</div>
```

Use viewport breakpoints for page-level layout; prefer container queries for reusable components that should respond to
their own available width.

## Container queries

Mark a parent `@container` (inline-size) or `@container-size` (size container, v4.3—required for block-size units like
`cqb`/`cqh`; give it a block size such as `h-48` so `cqb` resolves). Use `@sm:`/`@md:` variants, ranges
(`@md:@max-lg:`), arbitrary mins (`@min-[475px]:`), `@container-normal`, and named containers (`@container/main` +
`@sm/main:` or `@container-size/card` + `@card:`). Customize container sizes with `--container-*` tokens.

```html
<div class="@container/main rounded-card p-4">
  <article class="flex flex-col gap-2 @md/main:flex-row @md/main:items-center">
    <img class="h-24 w-24 rounded" src="/avatar.webp" alt="" />
    <h2 class="font-semibold">Responds to the named container</h2>
  </article>
</div>

<div class="@container-size h-48">
  <div class="h-[30cqb] bg-brand-500">Block-size units resolve against the sized container</div>
</div>
```

- Name containers to avoid ambiguous nested queries; test narrow and wide container widths plus overflow.
- Avoid deep nested container queries that conflict with component sizing; use `@container-normal` intentionally.

## Logical properties and direction

Tailwind v4.2+ logical utilities support RTL/i18n: block spacing/size (`mbs-*`, `mbe-*`, `pbs-*`, `pbe-*`, `block-*`,
`inline-*`, `border-s`/`border-e-*`), logical insets (`inset-s-*`, `inset-e-*`, `inset-bs-*`, `inset-be-*`). `start-*`
and `end-*` are deprecated—use `inset-s-*`/`inset-e-*` in new code.

```html
<aside class="ms-4 me-2 ps-3 pe-3 border-s border-slate-200">Sidebar</aside>
```

## Anti-patterns

- Using viewport breakpoints for reusable components that live in different columns; conflicting nested containers.
- Size containers without a block size when using `cqb`/`cqh`.
- Overusing arbitrary breakpoints/selectors instead of theme tokens or component structure.
- Mixing physical (`ml-*`, `left-*`) and logical (`ms-*`, `inset-s-*`) utilities; copying deprecated `start-*`/`end-*`.

## Validation

- Resize breakpoints/containers in the browser (container not just viewport); check no horizontal overflow.
- Confirm emitted CSS contains range/container selectors and RTL layouts mirror correctly.
- Search for deprecated `start-*`/`end-*` and mixed physical/logical utilities.

## Sources

- [Tailwind CSS responsive design](https://tailwindcss.com/docs/responsive-design) (accessed 2026-12-30).
- [Tailwind CSS 4.3 release](https://tailwindcss.com/blog/tailwindcss-v4-3) and
  [functions and directives](https://tailwindcss.com/docs/functions-and-directives) (accessed 2026-12-30).
- [MDN: CSS container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries)
  (accessed 2026-12-30).
