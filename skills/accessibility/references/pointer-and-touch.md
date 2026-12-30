# Pointer and Touch

**Version:** WCAG 2.2 AA, WAI-ARIA 1.2, CSS Media Queries.

## Read this when

- Implementing touch, pointer, drag-and-drop, gesture, orientation, or device-motion interactions.
- Evaluating target sizes, spacing, hover-only controls, or pointer cancellation.

## Pointer gestures and cancellation

- **WCAG 2.5.1 Pointer Gestures (A):** all functionality that uses a multipoint or path-based gesture must also be
  operable with a single pointer without a path-based gesture, unless the multipoint or path-based gesture is essential.
  A pinch-to-zoom map needs +/−/reset buttons; a swipe-only carousel needs previous/next buttons; drawing a freehand
  signature may be essential. Keyboard operation is separately required by WCAG 2.1.1.
- **WCAG 2.5.2 Pointer Cancellation (A):** for single-pointer functionality, at least one must hold: **No Down-Event**
  (activation happens on the up-event, not pointer-down), **Abort or Undo** (completion on up-event with a way to abort
  or undo), **Up Reversal** (up reverses the down action), or **Essential** (down-event is essential, such as a piano
  key or real-time game). Prefer `click`/pointer-up activation, allow users to move off before releasing to cancel, and
  confirm or offer undo for destructive actions.

```ts
// lib/pressable.ts
export function bindPressAction(element: HTMLElement, action: () => void): () => void {
  const controller = new AbortController()
  element.addEventListener('click', action, { signal: controller.signal })
  return () => controller.abort()
}
```

- **WCAG 2.5.4 Motion Actuation (A):** functionality operated by device or user motion (shaking, tilting, turning) must
  have a conventional UI alternative and motion operation must be disabled by default or user-disableable, unless the
  motion is essential. Provide a button (for example Undo) alongside shake-to-undo and a setting to turn motion
  actuation off; do not require sensor access to complete a task.

## Dragging and target size

- **WCAG 2.5.7 Dragging Movements (AA):** functionality using dragging must also be achievable with a single pointer
  without dragging, unless dragging is essential or the functionality is UA-determined and not author-modified. Keyboard
  support is required separately by WCAG 2.1.1 and does not satisfy 2.5.7. A sortable list needs Move up/Move down
  buttons that also work by keyboard; a slider needs numeric input or buttons as an alternative to dragging a thumb.
- **WCAG 2.5.8 Target Size (Minimum) (AA):** targets are at least 24×24 CSS px, except **Spacing** (a 24 CSS px diameter
  circle centered on each undersized target's bounding box does not intersect another target or another undersized
  target's circle), **Equivalent** (same function via another control on the page meeting this criterion), **Inline**
  (in a sentence or constrained by non-target line-height), **User Agent Control** (UA-determined, unmodified by
  author), and **Essential** (presentation essential/legally required). 44×44 px is AAA (WCAG 2.5.5) and touch best
  practice.
- Do not rely on hover-only hit areas or `@media (hover)` for essential controls; provide tap/click targets and spacing.
  Never block pinch zoom or set `user-scalable=no`.

## Orientation and touch layout

- **WCAG 1.3.4 Orientation (AA):** content does not restrict its view and operation to a single display orientation
  (portrait or landscape) unless a specific orientation is essential (for example a piano keyboard or certain
  games/devices). Support both orientations through responsive layout and reflow; do not lock orientation in a web app
  manifest or with `screen.orientation.lock()`.
- Size touch controls for coarse pointers (`@media (pointer: coarse)` / `(hover: none)`); keep 44×44 px as a working
  minimum for primary touch actions, and verify spacing between adjacent targets.
- Keep sticky headers/footers and on-screen keyboards from covering focused fields; test landscape with the keyboard
  open.
- Hover and focus reveal content (tooltips, menus, popovers) must satisfy WCAG 1.4.13 (dismissible, hoverable,
  persistent) and work without hover on touch devices.

## Validation

- Test every gesture-based interaction with one finger/single pointer, with the path-based gesture disabled; confirm a
  visible, keyboard-operable alternative.
- Tap controls on a touch device or device emulator: verify activation occurs on release, moving off cancels where
  appropriate, and destructive actions can be undone/confirmed.
- Measure 24×24 CSS px target size and 24 px spacing circles; verify any inline/equivalent/UA/essential exceptions and
  check 44×44 px touch comfort.
- Test portrait and landscape orientations; confirm no orientation lock or clipped controls at 200% zoom/reflow.
- Disable motion actuation (and check shake/tilt features); confirm conventional UI alternatives remain.
- Check `hover: none`/`pointer: coarse` layouts, touch target spacing, and that pinch zoom is enabled.

## Anti-patterns

- Pinch-only zoom, swipe-only carousels, shake-only undo, or tilt-only navigation with no simple alternative.
- Activating on `pointerdown`/`mousedown` with no cancel or undo; drag-only sorting or sliding.
- Icon buttons smaller than 24×24 with no spacing/equivalent/essential exception; 44×44 ignored on touch.
- Orientation locked to portrait/landscape; essential controls hidden behind hover on touch.
- Blocking user pinch zoom or trapping touch scrolling in nested containers.

## Sources

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) — criteria 1.3.4, 2.5.1, 2.5.2, 2.5.4, 2.5.5, 2.5.7, 2.5.8
  (accessed 2026-12-30).
- [WCAG 2.2 Understanding](https://www.w3.org/WAI/WCAG22/Understanding/) — pointer-gestures, pointer-cancellation,
  motion-actuation, dragging-movements, target-size-minimum, orientation (accessed 2026-12-30).
- [MDN: Pointer events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events),
  [`@media (pointer)`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/pointer),
  [`@media (hover)`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/hover), and
  [`@media (orientation)`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/orientation) (accessed 2026-12-30).
