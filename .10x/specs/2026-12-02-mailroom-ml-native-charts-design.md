# Mailroom-ML report: native charts instead of exported figures

Date: 2026-12-02. Track: #124 (visualisations). Owner choices this session: charts first; scope is the six
Mailroom-ML figures plus the chart kinds they need; native charts, not recoloured SVGs or a library; read access
to the `mailroom-ml` source repository granted for exact data.

## Problem

`projects/mailroom-ml/report.qmd` ("Figures") shows six SVG files exported by the source repository. They are
white plates in the dark theme (the `dark_glare` probe flags them), scroll sideways on phones, carry no tooltips or
keyboard focus, and give a screen reader one alt sentence instead of the values. Every other chart on the site is
drawn by `scripts/filters/charts.lua` from a table on the page.

## Goal and success criteria

All six figures become native charts drawn from tables on the page, with values that match the source run exactly.

- Each chart follows the theme, fits 320 and 375 px without sideways scrolling, has tooltips with keyboard focus,
  and falls back to its data table without JavaScript and in print.
- The six `.svg` files are no longer requested by the report (`requests:figures/<name>.svg count == 0`).
- `polish_defects` stays 0; the full gate passes; `dark_glare` falls by the report's figure hits.
- The report stays inside its technical-report gzip budget (22,000 bytes; stop and ask the owner above 21,000).
- No pink in charts (owner decision on #124). No chart reaches `main` until the owner approves a before/after sheet.

## Data provenance

Source: `LLM-Mailroom-Services/mailroom-ml` at `01c2272`, run `m9a-local-20260927-014429` ("Arm B", 27 September),
file `reports/json/eval_m9a-local-20260927-014429.json`. The charts generator is
`src/mailroom_ml/viz/eval_charts.py`; it drew the committed figures from this file.

- Selective risk: `selective_risk.rows`, 40 thresholds from 0.60 to 0.99, fields `accuracy`, `coverage`,
  `wilson_lower_acc`; chosen threshold `selective_risk.recommended_threshold` = 0.90 (coverage 0.8688, accuracy
  0.9936, matching the figure's "87% … 99.4%").
- The other five figures print every plotted value as text. Each value is copied from that text and cross-checked
  against the same JSON (and, for recall across runs, the Run 3 and Arm A evaluation files) before it is used.
  A value that does not match is reported to the owner, not silently corrected.
- `figures/MANIFEST.txt` records the source commit and JSON paths for each chart.

## Mapping

| Figure | Chart | Kind |
|---|---|---|
| Calibration error by head | ECE per head, reference line at 0.05 | `bars` + `ref` (exists) |
| Accuracy by window count | accuracy per length band, n in the label | `bars` (exists) |
| Recall by document type | three runs per type | `bars` with `series` (exists) |
| Subclass accuracy and collapse | three measures per head, gate at 0.75 | `bars` with `series` + `ref` (exists) |
| Confusion matrix | 5 × 5 counts with row shares | `heatmap` (new) |
| Accuracy and coverage by confidence | three lines over 40 thresholds, chosen 0.90 marked | `line` (new) |

## New kind: `heatmap`

- Table: one row per true class, one column per predicted class, integer counts.
- Each cell prints its count and its share of the row; shading is the row share. Correct cells (the diagonal)
  use the teal chart colour; error cells use the neutral chart colour. The diagonal also carries an outline, so
  colour is never the only signal.
- Column headers take an optional short form (`short="…"` list) at narrow widths; the row labels and the data
  table keep the full names.
- Each non-empty cell is a mark with the existing tooltip and focus behaviour:
  "True contract → predicted corporate record: 5 (8% of contracts)".

## New kind: `line`

- Table: first column is the ordered x value; each further column is a series.
- Series draw as polylines in the chart palette (no pink); a series can be dashed (`dashed="Wilson lower bound"`).
- `ref` marks an x value with a vertical rule and label ("chosen 0.90").
- Hover and keyboard focus move along x; the tooltip lists every series at that x.

## Process

A new measured hill-climb segment ("Mailroom-ML native charts"; the audit changed in this session, so a new
baseline is due anyway), one experiment per chart, in this order: the four `bars` charts, then `heatmap`, then
`line`. Each experiment: render, audit, screenshots at 375 and 1280 px in light and dark, a `compare` record, the
gate, an evidence record, the page budget. After the six, one before/after contact sheet goes to the owner;
rejected charts are reverted before merge.

## Tests

- `tests/lua/test_charts.lua`: heatmap and line geometry, labels, escaping, the diagonal outline, the dashed
  series, the ref marker, and errors for malformed tables.
- Browser suite: no horizontal overflow at 320 and 375 px, tooltip by hover and keyboard on the new kinds,
  no-script table, forced colours, print.
- A content test pins each chart's values to the source numbers listed in `MANIFEST.txt`.

## Out of scope

Legend toggles, a site-wide chart contrast pass, other projects' static figures (for example RVL-CDIP's confusion
matrix), and a `stack` kind. They remain on #124.
