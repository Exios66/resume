# Staff engineer: Mailroom-ML native charts

- Follow the patterns in `charts.lua`: `PAINT` tokens, `mark()`, `row_hit()`, `x_axis()`, `fail()`. No new colours; no pink.
- Tests travel with each kind: `tests/lua/test_charts.lua` for geometry and errors, the browser suite for overflow, tooltip and fallback.
- Work in the measured hill-climb loop (one experiment per chart, evidence, gate). Do not touch the audit or checks inside the segment.
- Keep page weight visible: `kpi.py` after each render; budgets in `scripts/hillclimb/page_budgets.py` are not raised for this work.
