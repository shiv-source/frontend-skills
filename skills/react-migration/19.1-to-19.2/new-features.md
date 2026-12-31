# React 19.1 → 19.2 New Features

**Version:** React 19.1.x → 19.2.x.

## Read this when

- A new React, DevTools, SSR, or partial pre-rendering API appears while preparing or verifying the 19.1 → 19.2 step, or
  `R19.2-07`/`R19.2-08` needs deferred-feature detail.

## Deferred React features (R19.2-08)

Recognize and defer:

- `<Activity>`
- `useEffectEvent`
- `cacheSignal`
- React Performance Tracks

Do not adopt or rewrite working code for them during the compatibility step; adoption guidance belongs to the `react`
skill after acceptance.

## Deferred Node Web Streams and partial pre-rendering (R19.2-07)

Recognize and defer:

- Node.js Web Streams SSR: `renderToReadableStream` and `prerender`
- Partial pre-rendering: `resume`, `resumeToPipeableStream`, `resumeAndPrerender`, and `resumeAndPrerenderToNodeStream`

Keep existing Node Stream APIs and the documented Node Streams recommendation; do not adopt these capabilities during
the step. Existing `prerender` return-shape handling remains owned by `runtime-compatibility.md` (`R19.2-06`).

## Sources

- [React 19.2 release post](https://react.dev/blog/2025/10/01/react-19-2) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
- [`renderToReadableStream`](https://react.dev/reference/react-dom/server/renderToReadableStream) (accessed 2026-12-31).
