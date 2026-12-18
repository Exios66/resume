# Projects intro and local test speed, 18 December 2026

## Projects intro

The note on when each project was checked, and what outlined tags mean, is removed from
`projects/index.qmd` with its `.split-note` style. The intro, now one paragraph, also leaves the
two-column `.split` grid (a review suggestion), so it runs at the prose measure: 629 px wide at
1280 px instead of 576 px beside an empty column. Captures of `projects/index.html` after the
change (Chromium, `hc.sh shot`, 900 px tall):

| | 375 px | 1280 px |
|---|---|---|
| light | `projects-intro-375-light.png` | `projects-intro-1280-light.png` |
| dark | `projects-intro-375-dark.png` | `projects-intro-1280-dark.png` |

All four were opened and reviewed: the intro reads as one paragraph, the category chips follow
it, and nothing else on the page moved. They show only public site content.

## Local test time (4 CPUs, 15 GB, Linux container)

| Run | Before | After |
|---|---|---|
| `pytest -q tests` with browsers, serial (the gate's pytest step) | 315 s | 267 s |
| Same suite, `-n auto` (4 workers) | — | 103–108 s |
| `hc.sh quick` (Lua, Node, Python suites without browsers, parallel) | — | 12.5 s |
| `test_chart_evidence_linking_uses_every_source_row`, 4 cases serial | 47 s | 16 s |
| `test_hover_and_focus_states_…`, 3 cases serial | 25 s | 13 s |

Results per run: the serial and parallel whole-suite runs had 510 passed and 2,251 subtests passed.
`hc.sh quick` had 331 passed, 16 skipped (opt-in browser checks in `tests/python` that need
`RUN_BROWSER_TESTS=1`) and 2,251 subtests passed. The focused chart and hover rows ran only their own cases (4 passed and 3 passed).
Mutations made in `docs/` and reverted, each failing the changed test: a row linked one off, an empty
readout value, a focused mark ring equal to the linked ring, and a forced `.theme-toggle:hover`
rotation (fails the reduced-motion and forced-colours cases; the allowed control passes).