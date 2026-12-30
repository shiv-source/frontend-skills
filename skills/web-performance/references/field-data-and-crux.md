# Field Data and CrUX

**Version:** Chrome UX Report (CrUX) API/History/BigQuery/PageSpeed Insights; Stable Core Web Vitals (p75, 28-day
rolling).

## Read this when

- Reading CrUX, PageSpeed Insights, or BigQuery field data; setting field assessment rules; or reconciling CrUX with
  RUM.
- Explaining coverage, mobile/desktop segmentation, origin vs URL scope, SPA attribution, or sampling/statistics limits.

## What CrUX measures

CrUX is a public dataset of real-user field measurements from **Chrome** users who opted in to usage statistics sharing.
It publishes p75 values for Core Web Vitals (LCP, INP, CLS) and diagnostics (FCP, TTFB) for public origins and, when
traffic is sufficient, URLs.

- **Coverage is Chrome-only:** desktop Chrome on Windows, macOS, ChromeOS, and Linux plus Android Chrome. It excludes
  iOS browsers (including Chrome on iOS), Safari, Firefox, WebView, and non-opted-in users. Treat CrUX as a large but
  biased Chrome sample—not all users.
- **Window:** CrUX API reports a **28-day rolling window** of daily aggregated data (the latest 28 complete days).
  Results shift gradually with traffic mix and seasonality; one day's change rarely moves the p75.
- **Scope:** URL-level records exist only when URLs have enough traffic; otherwise query origin-level data. PageSpeed
  Insights (PSI) falls back to origin data when URL data is unavailable—label which scope you are reading.
- **p75 definition:** the 75th percentile of page visits (not the average, not the median), reported separately by
  device form factor (mobile/desktop; use the CrUX API's form factor value). Assess mobile and desktop separately.

## Tools and cadences

| Surface                         | What it gives you                                             | Cadence/limits                                                 |
| ------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------- |
| CrUX API (`queryRecord`)        | Latest origin or URL record with metric distributions and p75 | 28-day rolling; URL requires sufficient traffic; API key/quota |
| CrUX History API                | Time series per origin/URL metric                             | Up to **40 weekly periods**; same Chrome-only bias             |
| PageSpeed Insights              | CrUX field summary + Lighthouse lab audit                     | Falls back to origin when URL field data is missing            |
| BigQuery CrUX dataset           | Monthly **origin-level** coarse histogram tables for analysis | Origin-only coarse histograms (not URL-level); monthly export  |
| CrUX Dashboard / Search Console | Visual trends and URL groups                                  | Explore scope/cadence before comparing to RUM                  |

- Query the API/History API for repeatable assessments; use BigQuery for historical analysis and warning: its
  origin-only monthly histograms cannot answer URL-level or daily questions.
- Record the query scope (origin vs URL), device form factor, collection date, and window when storing field baselines.
- CrUX thresholds match Core Web Vitals: LCP good ≤ 2.5 s / poor > 4.0 s; INP good ≤ 200 ms / poor > 500 ms; CLS good ≤
  0.1 / poor > 0.25 (needs-improvement between them), assessed at p75.

## Assessment and discrepancies

- A page or origin is assessed as passing Core Web Vitals only when **all three** p75 values (LCP, INP, CLS) are in the
  good range for the segment being reported. Do not average the three metrics or combine mobile and desktop.
- CrUX attributes SPA route transitions to the **initial page view** while soft-navigation field metrics are
  experimental (graduation planned around May 2027); URL-level CrUX usually cannot represent individual SPA routes. Use
  route-level RUM for SPA routes and label the coverage gap.
- Field data includes metrics from third-party/iframe content that JavaScript APIs cannot measure (for example CLS and
  INP contributions inside iframes); RUM instrumentation may therefore read lower than CrUX. Document whether iframes or
  cross-origin embeds are in scope.
- RUM and CrUX differ by coverage (all browsers vs Chrome-only; authenticated flows vs public), time window (session vs
  28-day rolling), sampling, device mix, and attribution. Use RUM for route/flow diagnosis and CrUX for an external
  baseline; investigate large gaps rather than assuming one is wrong.
- Field data is not a lab score: Lighthouse/DevTools explain causes; CrUX/RUM measure user experience. Lighthouse lab
  runs also use throttling assumptions that do not match your real device/network mix.

## Testing and validation

- Query both URL and origin views when available; confirm whether your URL has data and whether PSI fell back to origin.
- Verify form factor and window dates; compare like-for-like segments and record the query date.
- Validate that a reported pass requires all three p75 metrics good and that mobile/desktop are separate.
- Cross-check SPA route RUM with CrUX URL/origin data and document the initial-page-view attribution caveat.
- Check BigQuery results are labelled origin-level/monthly and are not mixed with URL-level API data.
- Account for sampling and traffic-mix changes before attributing a p75 shift; require enough samples and inspect
  distributions rather than single-day deltas.

```sql
-- BigQuery CrUX monthly origin-level example: inspect the latest origin record
SELECT
  origin,
  form_factor,
  metrics.largest_contentful_paint.percentiles.p75 AS lcp_p75,
  metrics.interaction_to_next_paint.percentiles.p75 AS inp_p75,
  metrics.cumulative_layout_shift.percentiles.p75 AS cls_p75
FROM `chrome-ux-report.materialized.metrics_summary`
WHERE date = DATE_TRUNC(CURRENT_DATE(), MONTH)
  AND origin = 'https://example.com'
  AND form_factor = 'phone'
LIMIT 1;
```

- Confirm table names/partition columns against current CrUX BigQuery documentation before running a query; schemas and
  date partitions evolve.

## Anti-patterns

- Treating CrUX as all-user data or extrapolating it to iOS/Safari/Firefox sessions.
- Reading a single day of API data as a trend and ignoring the 28-day rolling window and seasonality.
- Comparing URL-level RUM with origin-level CrUX or mixing mobile and desktop p75 values.
- Claiming a page passes while one of the three Core Web Vitals p75 values is needs-improvement or poor.
- Assuming CrUX URL metrics represent SPA routes or ignoring iframe contributions in field data.
- Using BigQuery monthly origin histograms for URL-level decisions.

## Sources

- [Chrome: CrUX methodology](https://developer.chrome.com/docs/crux/methodology),
  [tools](https://developer.chrome.com/docs/crux/methodology/tools), and
  [API](https://developer.chrome.com/docs/crux/api) (accessed 2026-12-30).
- [CrUX History API](https://developer.chrome.com/docs/crux/history-api) and
  [BigQuery](https://developer.chrome.com/docs/crux/bigquery) (accessed 2026-12-30).
- [Web Vitals](https://web.dev/articles/vitals) (accessed 2026-12-30).
- [Chrome: Soft navigations](https://developer.chrome.com/docs/web-platform/soft-navigations) (accessed 2026-12-30).
