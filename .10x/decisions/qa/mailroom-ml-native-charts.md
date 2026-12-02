# QA: Mailroom-ML native charts

- Lua: `tests/lua/test_charts.lua` covers grouped three-series bars, ref labels inside the phone drawing, heatmap (geometry, diagonal, empty cells, opacity cap, phone bounds, bad specs) and line (paths, dashed bound, stops, tip text, increasing x, series limit); each new test failed on the engine before its change.
- Python: `tests/python/test_mailroom_ml_charts.py` pins every value to mailroom-ml@01c2272; `test_charts.py` counts and tip/row checks; image-loading floor 50 -> 45 after six images went.
- Browser: the six appendix charts fit 375 px, swap in the phone drawing and take keyboard focus in Chromium, Firefox and WebKit; print fit.
- Gate: 431 passed (1998 subtests) on run 201; `polish_defects=0` every keep. Evidence `.hillclimb-evidence/run-193..201.md`, compare/verify records under `verify/`.
- Not checked: real phones, screen readers, Windows high-contrast with a real AT, the case-study figures.
- Weak checks noted: `requests:<file>.svg` expectations could not tell builds apart (lazy images below the fold); DOM checks on the img element were used for runs 199-201.
