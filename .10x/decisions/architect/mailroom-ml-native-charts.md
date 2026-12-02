# Architect: Mailroom-ML native charts

- ADR-002: `heatmap` and `line` join `charts.lua` under the existing contract (table in, inline SVG out, table kept as source and fallback).
- Data: transcribed into page tables from `mailroom-ml@01c2272`, `reports/json/eval_m9a-local-20260927-014429.json`; provenance in `projects/mailroom-ml/figures/MANIFEST.txt`; a content test pins the values.
- Interaction: marks reuse the tooltip and focus code in `assets/js/site.js`; line charts get one focus target per x step.
- Failure modes: a malformed table fails the render with a message (existing `fail()`); no JavaScript shows the table; forced colours and print keep system colours.
