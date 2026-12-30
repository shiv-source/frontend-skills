# Interactivity and INP

**Version:** Stable Core Web Vitals — INP ≤ 200 ms at p75; Event Timing API; Long Animation Frames (Chrome 123+).

## Read this when

- Diagnosing or improving INP, slow interactions, long tasks, event callbacks, or main-thread rendering work.
- Choosing yielding strategies, profiling interactions, or reviewing event-handler code.

## INP breakdown

INP is the longest interaction observed across the page lifecycle, ignoring outliers: one highest interaction is ignored
for every 50 interactions. Only click, tap, and keyboard interactions are observed. Break each slow interaction into:

1. **Input delay** — time before the event handler starts (other main-thread work, long tasks, startup).
2. **Processing duration** — time spent running all event handlers for the interaction (including
   `pointerup`/`mouseup`/`click` sharing one frame).
3. **Presentation delay** — time from handler completion to the next paint (style/layout calculation, DOM updates,
   rendering).

Measure with field data first; reproduce the specific interaction in DevTools Performance and `web-vitals/attribution`
(`onINP(onReport, { reportAllChanges: true })`—the first argument is the callback, not a metric). Inspect the slowest
interaction, not an average. The Event Timing API does not expose performance entries for interactions inside iframes,
but INP field data/CrUX includes iframe interactions; cross-origin iframe interactions cannot be measured from the
parent page's JavaScript, so RUM and CrUX INP can legitimately differ. Subframes may forward event entries, but document
the coverage gap rather than assuming missing entries mean good INP.

## Reduce input delay

- Minimize main-thread work during startup and interaction: reduce third-party JS, parse/compile/execute cost, and long
  tasks before the interaction.
- Avoid overlapping/spurious interactions and synchronous work (storage reads, large JSON parsing, layout reads) on
  initial load.
- A third-party script executing before hydration extends input delay; load non-critical scripts later and audit their
  cost.

## Keep processing minimal

- Do as little work as possible in event callbacks. Update UI immediately, then defer nonessential work (analytics,
  validation previews, persistence) until after the next paint.
- Break long work into smaller tasks and yield between them (`requestAnimationFrame` + `setTimeout`, or
  `scheduler.yield`).
- `scheduler.yield()` is a convenient yielding API, but it is **limited availability / not Baseline**: Chrome/Edge 129+,
  Firefox 142+, and Safari does not support it. Feature-detect and fall back:

```ts
// lib/yieldToMain.ts
interface YieldScheduler {
  yield?: () => Promise<void>
}

async function yieldToMain(): Promise<void> {
  const scheduler = (globalThis as { scheduler?: YieldScheduler }).scheduler
  if (scheduler?.yield) {
    await scheduler.yield()
    return
  }
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve, 0))
  })
}
```

- Break work after rendering feedback: update the UI first, then yield and continue expensive work.

## Passive listeners, postTask, and Web Workers

- Use `{ passive: true }` for scroll/touch/wheel listeners that do not prevent default; keep non-passive listeners rare
  and remove them on cleanup so scrolling stays compositor-fast.
- `scheduler.postTask` (where supported) schedules work with priorities such as `user-blocking`, `user-visible`, and
  `background`; feature-detect and fall back to yielding. Offload CPU-heavy parsing/computation to a Web Worker and
  terminate it in cleanup; avoid transferring large objects unnecessarily.

```ts
// lib/scheduleInteractionWork.ts
interface TaskSchedulerLike {
  postTask?: (
    callback: () => void,
    options?: { priority?: 'user-blocking' | 'user-visible' | 'background' },
  ) => Promise<void>
}

export function observeScrollPassive(onScroll: () => void): () => void {
  // Passive listeners avoid blocking scroll; return cleanup for the same handler.
  window.addEventListener('scroll', onScroll, { passive: true })
  return () => window.removeEventListener('scroll', onScroll)
}

export async function postBackgroundTask(task: () => void): Promise<void> {
  const scheduler = (globalThis as { scheduler?: TaskSchedulerLike }).scheduler
  if (scheduler?.postTask) {
    await scheduler.postTask(task, { priority: 'background' })
    return
  }
  await new Promise<void>((resolve) => {
    setTimeout(() => {
      task()
      resolve()
    }, 0)
  })
}
```

## Avoid layout thrashing and reduce rendering cost

- Do not write styles and then synchronously read layout (`offsetWidth`, `getBoundingClientRect`) in the same task;
  batch reads before writes or measure in a `requestAnimationFrame`.
- Minimize DOM size; large DOMs make updates and style recalculation more expensive. Flatten or virtualize long lists.
- Use CSS `content-visibility: auto` for off-screen expensive sections where it fits (verify accessibility and
  find-in-page behavior).
- Avoid generating large HTML blobs in JavaScript during interactions; server-streamed HTML can be parsed incrementally.
- Prefer composited animations (`transform`/`opacity`) and avoid expensive filters/shadows on large elements during
  interactions.

```ts
// lib/batchLayoutUpdate.ts
export function batchLayoutUpdate(elements: readonly HTMLElement[]): void {
  const widths = elements.map((element) => element.getBoundingClientRect().width)
  requestAnimationFrame(() => {
    elements.forEach((element, index) => {
      element.style.setProperty('--column-width', `${widths[index]}px`)
    })
  })
}
```

## Long animation frames profiling

The Long Animation Frames API (LoAF) measures frames whose rendering update is delayed past 50 ms and attributes slow
scripts. Observe with `PerformanceObserver` entry type `'long-animation-frame'` and feature-detect
`PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')`. It is available in Chrome/Edge 123+ and not
in Firefox/Safari, so use it as a diagnostic enhancement, not a requirement.

```ts
// lib/observeLongFrames.ts
interface LoAFEntryLike {
  duration: number
  blockingDuration?: number
  scripts: readonly { sourceURL?: string; sourceFunctionName?: string; duration: number }[]
}

export function observeLongFrames(onSlow: (entry: LoAFEntryLike) => void): () => void {
  if (!PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')) return () => {}
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as unknown as LoAFEntryLike[]) {
      if (entry.duration > 100) onSlow(entry)
    }
  })
  observer.observe({ type: 'long-animation-frame', buffered: true })
  return () => observer.disconnect()
}
```

Attribution fields include `duration`, `renderStart`, `styleAndLayoutStart`, `blockingDuration`, and `scripts` with
`sourceURL`, `sourceFunctionName`, `invoker`, and `forcedStyleAndLayoutDuration`. Use them to name the slow script, then
fix it at the source.

## Framework handoffs

React owns transitions, `useDeferredValue`, Suspense, and compiler memoization; Next.js owns streaming, client-component
boundaries, and prefetching; Tailwind owns CSS output. Use those skills for implementation APIs; this skill owns
measurement and whether the interaction improved.

## Anti-patterns

- Equating INP with JS execution or ignoring presentation delay; splitting into microtasks without yielding to the
  browser; giant handlers; layout thrashing; treating INP as an average; non-feature-detected `scheduler.yield`/LoAF;
  yielding everywhere without measurement.

## Validation

- Reproduce the slow interaction in DevTools; compare INP attribution phases before/after on throttled mobile CPU.
- Confirm long tasks/LoAF decrease, yielding fallback works without `scheduler.yield`, attribution maps to the slow
  target, iframe RUM/CrUX gaps are documented, and layout reads/writes are batched (no forced reflow warnings).

## Sources

- [Interaction to Next Paint](https://web.dev/articles/inp) and [Optimize INP](https://web.dev/articles/optimize-inp)
  (accessed 2026-12-30).
- [Long animation frames](https://developer.chrome.com/docs/web-platform/long-animation-frames) (accessed 2026-12-30).
- [MDN: Scheduler.yield](https://developer.mozilla.org/en-US/docs/Web/API/Scheduler/yield) (accessed 2026-12-30).
- [Event Timing API](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceEventTiming) (accessed 2026-12-30).
- [web-vitals 6.2.3 on npm](https://www.npmjs.com/package/web-vitals) (accessed 2026-12-30).
