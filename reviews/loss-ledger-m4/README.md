# Loss Ledger case study, M4 update: evidence

The case study gains a section, "A second case: pricing", for insurance-sql M4 (Exios66/insurance-sql#10):
French motor insurance priced in SQL, on separate data from the reserving case. Every link and the
results pin move to insurance-sql f6d706b (the M4 merge). Pull request: #220.

- `scripts/content/loss_ledger_numbers.py` checks every figure on the page, the projects card and the
  README row against `results/results.json` at f6d706b: 68 checks, 0 mismatches (58 before, plus ten
  for the pricing section).
- `tests/python/test_loss_ledger_numbers.py` runs that script in the suite against
  `tests/fixtures/loss-ledger-results-f6d706b.json`. Each of six wrong pricing figures fails its
  named check, and with the pricing checks deleted 6 of its 7 tests fail.
- `pricing-<theme>-<width>.png`: the new section, from its heading to the next, in Chromium at 375 and
  1280 px (device scale 2) in light and dark, taken on 207ba87 from the rendered `docs/`. No horizontal
  overflow and no console errors at either width. The later review fixes (86d1016) change the glossary
  and the provenance paragraph, not this section.

Commands, on the PR head:

    python3 -I scripts/content/loss_ledger_numbers.py <results.json at f6d706b> projects/loss-ledger.qmd
    "$QUARTO" render --quiet
    RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q -n auto tests
    scripts/hillclimb/hc.sh findings          # polish_defects=0
    python3 scripts/hillclimb/kpi.py          # experience_gaps=0, pages_over_budget=0

Limits: no `hc.sh verify` records; Firefox and WebKit ran only the suite's targeted chart and video
cases; real phones, iOS Safari and screen readers were not tested. Two `test_hc_guard` cases fail
because the session runs as root; they fail on `main` in the same container.
