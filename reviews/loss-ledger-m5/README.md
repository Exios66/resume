# Loss Ledger case study, M5 update: evidence

The case study gains a section, "SQL patterns on a synthetic ledger", for insurance-sql M5
(Exios66/insurance-sql#11, merged as a2133e8): as-of joins on a type-2 history, gaps and islands,
Benford's test and robust z-scores, on a ledger generated in SQL around the real French motor claim
amounts. Every link and the results pin move to a2133e8. The lede, the projects card (with a Pricing
tag) and the README row now name all three cases. Pull request: #222.

- `scripts/content/loss_ledger_numbers.py` checks every figure on the page, the projects card and the
  README row against `results/results.json` at a2133e8: 73 checks, 0 mismatches. That includes the
  ledger's counts, Benford shares, the four recurring amounts (each beginning with 1, 10,750 claims), the example claim and the new test count
  (241 data tests, 10 unit tests).
- `tests/python/test_loss_ledger_numbers.py` runs it against
  `tests/fixtures/loss-ledger-results-a2133e8.json` (the old fixture's keys plus `ledger`); each wrong
  figure in its table fails its named check: 12 cases, covering every ledger check and the test count, and each new case fails when its check is deleted.
- `case-study-top-<width>-<theme>.png` and `sql-patterns-section-<width>-<theme>.png`: the page's
  top and the new section; `projects-card-<width>-<theme>.png`: the card. Chromium at 375 and 1280 px,
  device scale 2, light and dark, from the rendered `docs/` of dc220c4 (after the review fixes). No horizontal overflow and no
  page errors at either width.
- `report-<case>-tabs-<width>-<theme>.png`: the live insurance-sql report pages (reserving, pricing,
  ledger), each opening with the three-case tabs this case study links to; the current tab is ruled
  off. Taken from https://exios66.github.io/insurance-sql/ after the a2133e8 deploy, whose three pages
  were byte-identical to `main:docs/`.

Commands, on the PR head:

    python3 -I scripts/content/loss_ledger_numbers.py tests/fixtures/loss-ledger-results-a2133e8.json projects/loss-ledger.qmd
    "$QUARTO" render --quiet
    RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q -n auto tests   # 574 passed, 2 failed (test_hc_guard, root)
    node scripts/hillclimb/excellence.cjs --pages projects/loss-ledger.html --skip speed,engines   # sentence_items 1 at d28545b, 0 at dc220c4
    scripts/hillclimb/hc.sh findings          # polish_defects=0
    python3 scripts/hillclimb/kpi.py          # experience_gaps=0, pages_over_budget=0

Limits: no `hc.sh verify` records; Firefox and WebKit ran only the suite's targeted chart and video
cases; real phones, iOS Safari and screen readers were not tested. The two `test_hc_guard` cases fail
because the session runs as root, as recorded for #220.
