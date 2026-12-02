# Senior engineer: Mailroom-ML native charts

- Steps 2–5: replace each `![...](figures/x.svg)` block (and its `.chart-scroll` wrapper) with a `.chart` div and a table; keep the figure caption as the chart title and the caveat paragraph above. Cross-check every value against the JSON first.
- `heatmap`: grid from the table header; cell size from width/columns; text colour switches on shade for contrast; diagonal outline; `short` header list for narrow widths.
- `line`: linear x from the first column, y fixed 0–1 when `min`/`max` given; polyline per series; dashed series by name; `ref` x marker; one hit column per x step that fills a tooltip with all series.
- Tricky parts: label collisions at 320 px, tooltip placement (reuse the rule that keeps it off its own row label), keeping SVG small (round coordinates to 0.1).
