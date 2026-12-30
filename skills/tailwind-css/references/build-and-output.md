# Build and Output

**Version:** Tailwind CSS 4.3.5; build-time CSS generation; performance budgets owned by the web-performance skill.

## Read this when

- Understanding scanning/CSS generation, new 4.3 utilities (scrollbar/zoom/tab), output size, or safelist discipline.
- Reviewing Tailwind output mechanics without duplicating performance methodology.

## Scanning and CSS generation

Tailwind is build-time and zero-runtime: it scans source files for statically discoverable class names, resolves theme
tokens/variants, and emits static CSS. The shipped CSS contains only matching utilities (plus base/theme pieces);
JavaScript never computes Tailwind classes at runtime.

- Keep class names complete/static (see setup reference); dynamic fragments produce missing styles.
- `@source inline(...)` emits known classes explicitly; keep it narrowly scoped to dynamic data/props that cannot be
  mapped to complete classes. Blanket safelists defeat scanning and grow CSS.
- Use `@source not` to exclude legacy/generated/vendor trees that contain irrelevant strings inflating output.
- Prefer the direct bundler integration (Vite/Turbopack/dedicated webpack loader) over a PostCSS detour where
  documented; v4.3 docs report faster builds with direct integrations.

## Tailwind 4.3 utility additions

### Scrollbar utilities (4.3)

- `scrollbar-auto`, `scrollbar-thin`, `scrollbar-none` control `scrollbar-width`.
- `scrollbar-thumb-*` and `scrollbar-track-*` control `scrollbar-color` (with opacity modifiers, e.g.
  `scrollbar-thumb-slate-900/60`).
- `scrollbar-gutter-auto`, `scrollbar-gutter-stable`, `scrollbar-gutter-both` control `scrollbar-gutter`.

```html
<div
  class="h-48 overflow-auto scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-100 scrollbar-gutter-stable"
>
  Scrollable content
</div>
```

Verify browser support before relying on visible scrollbar styling, and never make scrollability depend on visible
scrollbar styling (keyboard/wheel/touch scrolling must work, and content must remain reachable in
high-contrast/forced-colors modes).

### Zoom and tab-size utilities (4.3)

- `zoom-75`, `zoom-100`, `zoom-125`, arbitrary `zoom-[1.1]`, and variable `zoom-(--preview-zoom)` control CSS `zoom`.
  Use it for previews/embedded canvases, not to replace responsive layout; check interaction/hit testing and
  accessibility at zoom levels.
- `tab-2`, `tab-8`, arbitrary `tab-[12px]`, and variable `tab-(--tab-size)` control `tab-size` for code/pre content.

```html
<pre class="tab-4 overflow-auto rounded-card bg-slate-950 p-4 text-slate-100">
const answer = 42
</pre>
```

### Other v4.2/4.3 output-related additions

- First-class `@tailwindcss/webpack` loader (4.2) and `@tailwindcss/turbopack` (4.3) skip PostCSS overhead when they
  match the project bundler.
- `font-features-*` (4.2) sets `font-feature-settings`; prefer semantic utilities like `tabular-nums` first.
- `--default()` supports optional values in functional custom utilities (4.3), emitting both bare and valued forms.
- Logical property utilities (4.2) and new neutral palettes (`mauve`, `olive`, `mist`, `taupe`) are described in the
  theme and responsive references.

## Output size and maintainability

- Generated CSS grows with the number of distinct utilities/variants used, large arbitrary values, and blanketed
  inline/safelist classes. Review output size and selector counts when adding large component libraries or custom
  utilities.
- Avoid duplicating custom utilities or generating both fixed and arbitrary variants for the same values; prefer
  tokens + standard utilities.
- In frameworks with route-level CSS chunking (for example Next.js), CSS splitting/ordering is framework-owned; Tailwind
  owns only generation. Verify production build output, not just dev.
- Minification happens in the production build; inspect the real built CSS for size/duplication.
- Measurement, budgets, LCP/INP/CLS impact, and before/after evidence belong to the `web-performance` skill. This
  reference owns generation mechanics only.

## Anti-patterns

- Using `@source inline(...)` as a blanket safelist for every possible class or dynamic fragment.
- Scanning legacy/generated directories without `@source not`, inflating output.
- Building class names dynamically from template strings.
- Adding both Turbopack/webpack loaders and PostCSS for one build.
- Relying on Tailwind at runtime or trying to resolve dynamic server-only class names in the browser.
- Styling scrollbars as the only affordance and hiding content in high-contrast modes.
- Claiming performance improvements from CSS size counts alone without measurement (defer to web-performance).

## Validation

- Compile a representative CSS/HTML sample with `tailwindcss` 4.3.5 and `@tailwindcss/postcss` 4.3.5 (or the project
  integration) and confirm expected utilities—including scrollbar/zoom/tab/custom `@utility` classes— appear in the
  output CSS.
- Inspect production build CSS size, duplicates, and whether dynamic classes are missing.
- Search for blanket `@source inline(...)` and `@source not` coverage; verify dynamic props map to complete class
  strings.
- Test scrollable containers with keyboard/touch and forced colors; verify scrollbar styling is not the only affordance.
- Hand CSS size/budget/layout-performance conclusions to `web-performance` for measurement.

## Sources

- [Tailwind CSS 4.3 release](https://tailwindcss.com/blog/tailwindcss-v4-3) — scrollbar, zoom, tab-size, `--default()`,
  and loaders (accessed 2026-12-30).
- [Tailwind CSS detecting classes in source files](https://tailwindcss.com/docs/detecting-classes-in-source-files) and
  [optimizing production](https://tailwindcss.com/docs/optimizing-for-production) (accessed 2026-12-30).
- [Tailwind CSS installation](https://tailwindcss.com/docs/installation) — Vite, PostCSS, CLI, and dedicated
  integrations (accessed 2026-12-30).
- [Next.js CSS documentation](https://nextjs.org/docs/app/getting-started/css) (accessed 2026-12-30).
