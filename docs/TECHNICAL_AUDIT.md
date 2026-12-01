# Technical audit — Route Feedback

Audit basis: current `main` source inspected on 2026-12-01. This document records code-level observations, not assumptions about business definitions.

## Confirmed findings

### High — untrusted data is interpolated into HTML (initial remediation committed)
- `assets/js/app.js` builds filter options, the late-sales list, and visit table rows with template strings assigned to `innerHTML`.
- Values such as Sales, Depo, Customer, Alasan, and filter values originate from the loaded JSON files.
- `safe()` alone only converts values to strings; it is not an HTML sanitizer.
- Initial remediation: `escapeHtml()` now escapes dynamic JSON values used in filter markup, late-sales rows, and visit table cells. `assets/js/charts.js` also escapes category names and values inserted into HTML tooltip formatters.
- Remaining hardening: prefer DOM node creation with `textContent` for data values, and review any future HTML interpolation in context. Escaping is context-specific and must not be treated as a general sanitizer.

### High — responsive layout rules are difficult to reason about
- `assets/css/style.css` contains an initial responsive system followed by a large "Revision 2" override section.
- The later rules override earlier grid, sizing, viewport, and overflow behavior. This increases regression risk across desktop/tablet/mobile.
- Remediation: consolidate the stylesheet into tokens, base components, page layouts, and breakpoint sections; remove obsolete declarations only after visual regression checks.

### Medium — viewport scrolling is globally constrained
- The final CSS sets `html,body` and the app shell to fixed-height/hidden-overflow behavior, while the main content and views manage their own scrolling.
- This can cause content clipping on short screens, zoomed layouts, and mobile browsers with dynamic viewport chrome.
- Remediation: use a deliberate scroll container, prefer `100dvh` with a fallback, and verify keyboard/zoom access.

### Medium — all discovered day files are requested concurrently
- `assets/js/data.js` discovers all `dayN.json` files and passes the complete list to `Promise.allSettled`.
- Large repositories or growing day counts can create a burst of requests and substantial in-memory aggregation work.
- Remediation: measure current payload sizes first; consider bounded concurrency, caching, and incremental loading if data volume warrants it.

### Medium — chart lifecycle and hidden-container sizing need validation
- `assets/js/charts.js` caches ECharts instances in a module-level object and resizes them on window resize.
- The dashboard changes views and conditionally hides the late-outlet chart. Resize is dispatched after a timeout, but lifecycle behavior for repeated view changes and narrow containers is not covered by visible tests.
- Remediation: test chart dimensions after view switches and filter changes; dispose instances only when their DOM nodes are actually removed.

## Business-logic items requiring owner confirmation

- `outOfRoute` is currently calculated as `max(0, averageECAll - countCustId)`. The operands have different apparent scales (average vs count); do not alter this formula until its intended definition and unit are confirmed.
- `underTwo` counts rows where `Kurang 2 Menit` is positive, then sums that field per salesperson. Confirm whether this field is a boolean/count/duration before changing chart labels or aggregation.
- `pc` and `ecPc` multiply the average `%PC` by 100. Confirm whether source JSON stores a fraction (e.g. 0.75) or an already-percent value (75).

## Redesign guardrails

1. Preserve the existing KPI calculations while changing presentation.
2. Add regression fixtures covering empty data, nulls, malformed numeric/time values, duplicate salesperson/day records, and mixed success/failure rows.
3. Test filter combinations (including select-all then partial deselection), reset behavior, table search, and pagination boundaries.
4. Test responsive layouts at desktop, tablet, and narrow mobile widths, including zoom and long labels.
5. Do not merge to `main` until the PR has been reviewed and the KPI definitions are confirmed.

## Initial implementation sequence

- Establish a consistent dark/balanced design token system.
- Refactor unsafe dynamic HTML rendering.
- Consolidate CSS without changing the existing data model.
- Redesign the dashboard and visit detail view.
- Validate ECharts resize behavior and KPI regression cases.


## Implementation progress — 2026-12-01

The current feature branch contains the first full visual implementation:
- Replaced the accumulated CSS override layers with a consolidated Dark Enterprise / Balanced token and component system.
- Updated the sidebar, navigation, KPI cards, chart panels, table, controls, and responsive breakpoints.
- Added accessible skip navigation and live announcements.
- Added empty chart states and resize observation for ECharts containers.
- Synchronized the filter select-all checkbox with individual selections.
- Added .github/workflows/validate.yml for JavaScript syntax checks and required entry-point checks.

## Validation status

The GitHub Actions workflow has been added but its execution result must be checked after GitHub schedules it. Browser rendering, keyboard interaction, mobile navigation, screenshot export, and KPI regression have not yet been executed in a real browser. Do not merge until those checks pass.

The KPI formulas and source data-loading contract have intentionally not been changed. In particular, Out of Route, Kurang 2 Menit, and %PC remain as-is pending business-definition confirmation.
