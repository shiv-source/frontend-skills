# Composition and Maintainability

**Version:** Tailwind CSS 4.3.5, CSS-first custom utilities.

## Read this when

- Structuring repeated styles, writing `@utility` definitions, avoiding `@apply` sprawl, or composing conditional
  classes.
- Keeping Tailwind markup readable as components grow.

## Prefer composition and complete class maps

Tailwind utilities are meant to live in markup. Extract a component when the same visual pattern repeats rather than
repeating long class strings or building CSS abstractions prematurely.

- Build conditional classes from complete class strings (maps or arrays), not template fragments.
- Keep class order consistent (layout → sizing → spacing → typography → color → state/variants) for readability.
- If the project uses a class-merging helper (for example for overriding incoming `className` props), ensure it
  understands Tailwind v4 utilities and does not drop custom `@utility` classes; test merged output.
- Prefer explicit variant props over letting callers override component-owned utilities. If `className` support is
  required, merge it with a Tailwind-aware helper; never concatenate conflicting class strings.

```tsx
// components/button/Button.tsx
import type { ComponentPropsWithRef } from 'react'

// Complete class strings keep variants statically discoverable by Tailwind.

type ButtonTone = 'primary' | 'secondary' | 'danger'

const toneClasses: Record<ButtonTone, string> = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 focus-visible:outline-brand-700',
  secondary: 'bg-surface text-ink ring-1 ring-slate-300 hover:bg-slate-50',
  danger: 'bg-red-700 text-white hover:bg-red-800 focus-visible:outline-red-800',
}

type ButtonProps = Omit<ComponentPropsWithRef<'button'>, 'className'> & { tone?: ButtonTone }

export function Button({ tone = 'primary', type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-9 items-center rounded-card px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${toneClasses[tone]}`}
      {...props}
    />
  )
}
```

The example uses explicit variants and preserves `ref`, native attributes, and a safe default `type="button"`. For
components that accept `className`, use `tailwind-merge` 3.7.x (supports Tailwind v4.0–4.3) with `clsx`/CVA and test
merged output; note custom `@utility` classes may need extension of the merger's class map.

```tsx fragment
// components/button/ButtonWithMerge.tsx
import type { ComponentPropsWithRef } from 'react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

export function ButtonWithMerge({ className, ...props }: ComponentPropsWithRef<'button'>) {
  return <button type="button" className={cn('rounded-card bg-brand-600 px-4 py-2 text-white', className)} {...props} />
}
```

## `@utility` for reusable custom utilities

Define a custom utility with `@utility` when a repeated style genuinely needs CSS that utilities cannot express cleanly.
Functional utilities can accept values/modifiers via `--value()` and `--modifier()`; `--default()` (v4.3) supplies a
fallback when no value is provided so the bare utility also works.

```css
@import 'tailwindcss';

@utility indent-* {
  text-indent: --value(integer, --default(4));
}
@utility gutter-* {
  column-gap: --value([length], --default(1rem));
}
@utility stack-* {
  gap: --value(integer) --modifier([length]);
}
@utility shadow-brand {
  box-shadow: 0 0 0 1px var(--color-brand-600);
}
```

- Bare `--value()` types are `number`, `integer`, `ratio`, `percentage`, `length` (and related keywords); `[length]`
  denotes an arbitrary-value type. `--modifier()` adds modifiers; static utilities take no `-*` wildcard. Negative
  utilities work by prefixing `-` when the property supports negation (for example
  `@utility -indent-* { margin-inline-start: calc(--value(integer) * -0.25rem); }`).
- Keep custom utility APIs small and documented; generated classes must be statically discoverable; built-in `tab-*`
  already exists (avoid redefining it).
- Custom utilities should emit CSS properties, not compose many other utilities via `@apply`.
- Prefer theme tokens (`@theme`) over hard-coded values inside custom utilities.

## `@apply` discipline

`@apply` inlines utilities into custom CSS. Use it sparingly (for example base elements in a small layer or third-party
content you cannot mark up). Long `@apply` chains recreate component CSS and lose utility maintainability; prefer
component markup, a small `@utility`, or a shared component. In CSS Modules, Vue, or Svelte `<style>` blocks, add
`@reference "../../globals.css";` (or `@reference "tailwindcss";` for the default theme) before `@apply`/`@variant`; the
setup reference documents the directive in full.

```css
/* Acceptable: a tiny shared base for prose rendered from markdown you cannot change. */
.prose-content a {
  @apply underline decoration-brand-600 underline-offset-2;
}
```

Do not use `@apply` to build a parallel component library or to replicate utilities across arbitrary selectors.

## Deprecated and legacy patterns

- Replace `start-*`/`end-*` with `inset-s-*`/`inset-e-*`; do not present deprecated utilities as primary examples.
- `@config` loads a v3 JavaScript config only during migration; migrate tokens/config to `@theme`/CSS-first and remove
  `@config` when possible.
- Do not mix v3 `@tailwind` directives with `@import "tailwindcss";`.

## Anti-patterns

- Dynamic class-name construction (`bg-${tone}-500`) or string fragments Tailwind cannot scan.
- Repeating arbitrary values instead of tokens or a small `@utility`.
- Long `@apply` chains forming pseudo-components, or `@apply` used inside components that already use utilities.
- Creating dozens of one-off custom utilities instead of composing existing utilities/components.
- Merging class strings by naive concatenation when a caller overrides padding/background, producing conflicting
  utilities; use a purpose-built merge helper or explicit variant props instead.
- Reintroducing deprecated `start-*`/`end-*` or v3 config as the default.
- Sharing class strings as huge constants across unrelated components with different semantics.

## Validation

- Compile CSS and confirm custom `@utility` classes (including bare `--default()` form) emit expected CSS properties.
- Search templates for dynamic class construction and `@apply` usage; report long chains/duplication.
- Verify component class merging in the browser when `className` overrides are supported (no lost or conflicting
  utilities).
- Check class ordering/readability in review; confirm repeated visual patterns are extracted into components.
- Confirm no deprecated `start-*`/`end-*` usage and no `@config` default in new code.

## Sources

- [Tailwind CSS adding custom styles](https://tailwindcss.com/docs/adding-custom-styles) and
  [`@utility`](https://tailwindcss.com/docs/adding-custom-styles#adding-custom-utilities) (accessed 2026-12-30).
- [Tailwind CSS 4.3 release](https://tailwindcss.com/blog/tailwindcss-v4-3) for `--default()` and function utility
  values (accessed 2026-12-30).
- [Tailwind CSS reuse patterns](https://tailwindcss.com/docs/styling-with-utility-classes) (accessed 2026-12-30).
- [Tailwind CSS 4.3 release](https://tailwindcss.com/blog/tailwindcss-v4-3) (covering v4.2 additions) for logical
  properties and deprecated `start-*`/`end-*` (accessed 2026-12-30).
