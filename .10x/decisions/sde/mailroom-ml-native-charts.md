# SDE: Mailroom-ML native charts (built 2026-12-02, segments 24-25, runs 193-201)

Built
- Six Arm B figures are native charts on `projects/mailroom-ml/appendix.qmd` ("Figures from the Arm B run", `#arm-b-figures`); the report's Figures section is a pointer.
- `scripts/filters/charts.lua`: `heatmap` (counts + row shares, one hue capped at fill-opacity .5, outlined diagonal, `columns`/`short`/`column-title`), `line` (series via `columns`, `dashed` bound in its estimate's colour, `ref`, `marks-every`, `x-title`, `x-name`), `bars` up to three series with grouped rows (category named once, SLOT/GROUP_GAP), reference labels kept inside the drawing.
- `styles.css`: `--chart-3` (light #c25e14, dark #e0782f; validated with the dataviz validator against chart-1/2 on both surfaces, all pairs), heatmap and line styles, forced-colour fallbacks (dashed outline for c3, CanvasText lines).
- Removed the unused `.chart-scroll` CSS and site.js handler.
- Audit and `test_charts.py` link a mark to its row by `data-source-row` (155308b, segment 25).

Deviations from plan
- Spec said "no new colours": three-series charts needed a validated third colour (chart-3).
- Owner moved the charts to the appendix for page weight; appendix budget 13,000 -> 24,000 (`.10x/metrics.md`).
- Case study keeps `confusion.svg` and `subclass_collapse.svg` (it shows them); not in scope.

Tech debt / follow-ups
- Line-chart tooltip sits above the plot and briefly covers the title/legend while a stop is focused.
- Case study still shows two exported figures (white plate in dark, no values for assistive tech).
- Case study text says the Arm B chart directories are not in the source tree; at 01c2272 `reports/charts/m9a-local-20260927-014429/` exists.
