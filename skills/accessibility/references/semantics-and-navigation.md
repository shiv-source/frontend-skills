# Semantics and Navigation

**Version:** WCAG 2.2 AA, WAI-ARIA 1.2, HTML Living Standard.

## Read this when

- Choosing HTML elements, landmarks, headings, page titles, language attributes, links, or tables.
- Adding skip links, multiple navigation paths, or consistent navigation and identification across pages.
- Writing image/SVG alternatives or instructions that do not depend on sensory characteristics.

## Document structure and language

- Declare `<!doctype html>` and a valid BCP 47 `<html lang="...">` (WCAG 3.1.1 Language of Page, A). Mark passages in
  another language with `lang` on the containing element (WCAG 3.1.2 Language of Parts, AA). Use `dir` for right-to-left
  content.
- Give every page a unique, descriptive `<title>` (WCAG 2.4.2 Page Titled, A) that identifies the page before the site
  name. Single-page apps update `document.title` on every route change.
- Structure content with landmarks (`<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`), one `<main>`, and labeled
  navigation regions when more than one exists (`aria-label="Primary"`). Use one logical `<h1>` and ordered heading
  levels (`<h2>`–`<h6>`); do not skip levels for styling. Headings and labels must describe their topic (WCAG 2.4.6
  Headings and Labels, AA).
- Add a skip link as the first focusable element (WCAG 2.4.1 Bypass Blocks, A):
  `<a class="skip-link" href="#main">Skip to main content</a>` targeting `<main id="main" tabindex="-1">`. Keep it
  visible on focus and make bypass links available on every page with repeated blocks; landmarks and headings
  supplement, not replace, the skip link.
- Use semantic lists (`<ul>`/`<ol>`/`<li>`) and tables (`<table>` with `<caption>` and `<th scope="col|row">`; use
  `headers`/`id` for complex tables) so structure is programmatically available (WCAG 1.3.1 Info and Relationships, A).
  Never use tables for layout or headings solely for visual size.
- Keep DOM order meaningful and matching visual reading order (WCAG 1.3.2 Meaningful Sequence, A); avoid CSS reordering
  that separates reading or focus order.
- Instructions must not rely solely on shape, color, size, visual location, orientation, or sound (WCAG 1.3.3 Sensory
  Characteristics, A). Name the control or field: "Select Submit", not "Click the round button on the right".

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Checkout — Example Shop</title>
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to main content</a>
    <header><a href="/">Example Shop</a></header>
    <nav aria-label="Primary">
      <a href="/products">Products</a>
      <a href="/cart" aria-current="page">Cart</a>
    </nav>
    <main id="main" tabindex="-1">
      <h1>Checkout</h1>
      <p lang="fr">Votre commande</p>
    </main>
  </body>
</html>
```

```css
.skip-link {
  position: absolute;
  left: -9999px;
}

.skip-link:focus {
  left: 1rem;
  top: 1rem;
  padding: 0.5rem 1rem;
  background: Canvas;
  color: CanvasText;
}
```

## Links, images, and SVG

- Link text describes the destination or purpose in context; avoid "click here" and bare URLs as labels (WCAG 2.4.4 Link
  Purpose (In Context), A). Links with the same destination should use consistent names.
- Decorative images use empty `alt=""`; informative images use concise alternative text that conveys the same purpose;
  complex images (charts, diagrams) get a short `alt` plus an equivalent adjacent description or long description (WCAG
  1.1.1 Non-text Content, A).
- Do not repeat the same information in `alt` and adjacent text. Linked images need alt text describing the link
  destination; image buttons need a programmatic name.
- For inline SVG, use `role="img"` with `<title>`/`aria-labelledby` or `aria-label` for informative graphics; hide
  decorative SVG with `aria-hidden="true" focusable="false"`. Avoid images of text (WCAG 1.4.5; see media and
  alternatives).
- Meaningful CSS background images need an accessible equivalent in the DOM; purely decorative backgrounds need none.

## Navigation across pages

- Provide at least two ways to locate pages within a set (WCAG 2.4.5 Multiple Ways, AA), unless a page is a step in a
  process: for example navigation/menu plus site search, sitemap, site index, breadcrumbs, or related links.
- Keep repeated navigation blocks in the same relative order across pages unless the change is user-initiated (WCAG
  3.2.3 Consistent Navigation, AA). Do not shuffle menus, header links, or utility bars between routes.
- Identify components with the same function consistently (WCAG 3.2.4 Consistent Identification, AA): the same label,
  icon meaning, and accessible name for search, cart, account, help, and close controls across pages.
- Keep current location evident with `aria-current="page"` on the active navigation link and a visible heading that
  matches the page title.

## Tables and grouped content

- Use `<caption>` for the table's purpose; mark column/row headers with `<th scope="col">` or `<th scope="row">`; for
  multi-level headers, associate cells with `headers` and `id` (WCAG 1.3.1).
- Keep table headers and cells in logical DOM order; do not use blank cells for visual spacing or merged cells for
  layout. For responsive tables, allow horizontal scrolling with a keyboard-focusable scroll container rather than
  hiding columns.
- Group related controls with `<fieldset>` and `<legend>`; label lists and regions when multiple exist.

## Validation

- Inspect the accessibility tree for landmarks, heading levels, page title, `lang`, links, images/SVG, and tables.
- Tab to the skip link first: confirm it becomes visible, moves focus to `<main>`, and is not hidden behind sticky UI.
- Check every page has a unique title and one logical `<h1>`; verify `lang` on page and foreign-language passages.
- Test images/SVG with a screen reader; verify decorative media is hidden and informative media has a concise name.
- Verify at least two navigation paths and consistent navigation/identification across representative pages.
- Run automated axe checks (`html-has-lang`, `html-lang-valid`, `document-title`, `bypass`, `image-alt`, `link-name`,
  `list`, table rules) as a floor; complete manual keyboard and screen-reader checks.

## Anti-patterns

- Missing or generic page titles; multiple `<h1>`s or skipped heading levels used for font size.
- No skip link, or a skip link that is hidden on focus or points to a non-focusable target.
- Unlabeled `lang` changes, or instructions relying on color/position/shape alone.
- "Click here" links, missing image alt text, or informative SVG with no accessible name.
- Layout tables, uncaptioned data tables, or header cells without `scope`/association.
- Only one way to find pages, or navigation/controls whose order or names change between pages.

## Sources

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) (accessed 2026-12-30).
- [WCAG 2.2 Understanding](https://www.w3.org/WAI/WCAG22/Understanding/) — bypass-blocks, page-titled, language-of-page,
  language-of-parts, info-and-relationships, meaningful-sequence, sensory-characteristics, link-purpose-in-context,
  non-text-content, headings-and-labels, multiple-ways, consistent-navigation, consistent-identification (accessed
  2026-12-30).
- [WAI Page Structure Tutorial](https://www.w3.org/WAI/tutorials/page-structure/),
  [Images Tutorial](https://www.w3.org/WAI/tutorials/images/), and
  [Tables Tutorial](https://www.w3.org/WAI/tutorials/tables/) (accessed 2026-12-30).
- [WHATWG HTML Living Standard](https://html.spec.whatwg.org/multipage/) (accessed 2026-12-30).
- [WAI-ARIA 1.2 Recommendation](https://www.w3.org/TR/wai-aria-1.2/) (accessed 2026-12-30).
