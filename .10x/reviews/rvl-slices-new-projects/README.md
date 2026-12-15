# RVL-CDIP slice explanations; Crypto Signal Research and Claims Desk MCP added

Date: 2026-12-15. Owner request: quantify and explain the RVL-CDIP slice claims for a reader who does not know the experiments, address the headline numbers, and add the crypto study and the claims-desk MCP server to the projects page.

## Sources checked

| Project | Repository | Commit read |
| --- | --- | --- |
| RVL-CDIP-Classifier | Exios66/RVL-CDIP-Classifier | `e6343ec` |
| Crypto Signal Research | Exios66/crypto-signal-research | `8fabc81` |
| Claims Desk MCP | Exios66/claims-desk-mcp | `2808c51` (registered results at `db92421`) |

## RVL-CDIP numbers, and where each comes from

- Wilson 95% intervals recomputed from the correct counts (z = 1.96) for every row on the page; all match the published values. v0 on 800: 529/800 = 66.1%, interval 62.8–69.3%.
- 800-page paired comparison from `reports/monte_carlo/corpus.jsonl` (same `rvl_cdip_800` build, matched by file name): v11.8 right where v0 was wrong on 165 pages, the reverse on 25; exact McNemar two-sided p ≈ 1.7 × 10⁻²⁶. The corpus scores v0 at 525, four below the run report's 529 (86 v0 rows are tagged ERROR in the corpus); the page says so.
- v10 against v11.8 on the tuning slice: 154/158 and 157/158. Best case for v11.8 (three pages fixed, none broken): exact sign test p = 2 × 0.5³ = 0.25.
- Overlap of the 1,120- and 800-page slices: at least 20 per class by counting (70 drawn from 100, only 50 outside the train split). File names in the corpus (`rvl_cdip__<class>__NNNN.png`) are positional per build, so they cannot measure overlap; they were not used for that.
- Overlap of the mirror slices with the tuning slice: not checkable here. The mirror (`jordyvl/rvl_cdip_100_examples_per_class`) stores only `image` and `label` (Hugging Face dataset info), and the tuning pages carry RVL-CDIP file names (`test_imagesa_…`).
- $0.49 for 1,120 pages: `website/manuscript.qmd` gives $0.4937 billed for the 1,120-image run.
- 480-page slice contains the 160 tuning pages: `scripts/braintrust/create_braintrust_480_dataset.py` docstring. 320-page slice listed as containing them: `website/methods/overview.qmd` (only source).

## Tests re-run in the source repositories

- crypto-signal-research at `8fabc81`: `uv sync --locked`, `uv run pytest -o addopts="" -q` → 92 passed.
- claims-desk-mcp at `2808c51`, Python 3.13 venv with `.[dev,eval]`: `pytest -o addopts="" -q` → 178 passed, 1 skipped. With `.[dev]` only, 11 eval-backend tests fail on `ModuleNotFoundError: openai`; that is a missing extra, not a defect.

## Screenshots

`shots/` (made by `shots.cjs` against `python3 -m http.server 8765` in `docs/`): 375 and 1280 px, light and dark, reduced motion, deviceScaleFactor 2, from the final build served locally:
RVL at-a-glance, how-it-was-tested, results, on-pages-it-was-not-tuned-on; crypto and claims at-a-glance and results; projects index quantitative-finance and llm-agent-design groups. No page errors and no horizontal overflow were reported by the capture script.

## Not checked

Real phones, screen readers, Firefox and WebKit beyond the gate's targeted cases, the hover motion of the two new covers by eye, and the external links on the new pages (not clicked). The crypto repository's `prereg-v1` tag is not on GitHub (`git ls-remote` shows no tags), so the page names commit `a70eb34` instead of linking a tag.

## Gate

`. .autoresearch-tools/env.sh && scripts/hillclimb/hc.sh checks` on the final tree: Lua and Node tests passed, the live version check passed for 17 repositories, and pytest gave 472 passed, 2,141 subtests (Chromium, with the gate's targeted Firefox and WebKit cases). `python3 scripts/hillclimb/kpi.py`: experience_gaps=5, pages_over_budget=0, RVL case study 19,744 / 20,000 gz, projects index 25,041 / 26,000 gz.

Two gate fixes along the way: the new slice table's first cell was reworded ("480 pages, 476 scored") because `test_generalization_chart_is_a_themed_chart_with_wilson_intervals` selects rows ending in "scored)"; and Psychometric Digital Twin's release moved to 1.0.1 on GitHub, so its tag, card and the offline tag fixture in `tests/python/test_versions.py` were updated to the live tag (`refs/tags/v1.0.1`, `a1126a0`).
