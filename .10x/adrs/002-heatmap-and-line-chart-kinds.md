# ADR-002: Heatmap and line as native chart kinds in the Lua chart filter

**Status:** Accepted (implemented 2026-12-02, runs 200-201)
**Date:** 2026-12-02
**Feature:** mailroom-ml-native-charts
**Author:** 10x-Team (Architect + Staff Engineer)

## Context
The Mailroom-ML report shows six figures exported as SVG files from the source repository. They ignore the theme,
scroll sideways on phones and expose no values to assistive technology. Four map onto the existing `bars` kind;
the confusion matrix and the selective-risk sweep need kinds `scripts/filters/charts.lua` does not have. The site
renders charts at build time as inline SVG from a table on the page, with no chart library and a gzip budget per
page type.

## Decision
Add `heatmap` and `line` to `scripts/filters/charts.lua`, following the existing contract: a `.chart` div wraps a
table; the filter draws inline SVG with the shared paint tokens, marks, tooltips and focus targets; the table stays
in the page as the exact-values source and the no-script and print fallback. `site.js` gains only what the new
marks need for hover and focus, reusing the existing tooltip code.

## Alternatives Considered
| Alternative | Pros | Cons | Why Not |
|-------------|------|------|---------|
| Recolour the exported SVGs with CSS variables | Small change, keeps the source's drawing | No tooltips or focus, values still hidden, phones still scroll, every re-export breaks the mapping | Fixes the colour only |
| Vega-Lite or D3 in the browser | Many chart kinds, mature interaction | New dependency, tens of KB on a report near its budget, a second chart look on the site, no chart without JavaScript | Weight and consistency |
| Pre-render charts in Python in the source repo | Charts stay next to the data | Two chart systems, theme and accessibility rules duplicated outside this site | Splits ownership |

## Consequences

### Positive
- All charts on the site share one look, one interaction model and one test suite.
- Values reach screen readers, search and print through the table.
- Later #124 work (RVL-CDIP confusion matrix, calibration curves) reuses the kinds.

### Negative
- `charts.lua` grows by two drawing functions; `site.js` by a little.
- Values are transcribed into the page, so a new source run needs a manual table update.

### Risks
- Page weight: inline SVG for a 25-cell heatmap and a 40-point, three-series line. Mitigation: measure after each
  experiment; stop and ask above 21,000 gzip bytes.
- Dense line marks on phones. Mitigation: one focus target per x step, not per point per series.

## Dependencies
- Chart paint tokens and their contrast tests stay unchanged; the new kinds use them.
- Constrains future chart kinds to the same table-in, SVG-out contract.
