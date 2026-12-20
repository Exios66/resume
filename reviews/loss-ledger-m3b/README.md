# Loss Ledger case study, M3b update: evidence

The case study and its project card report insurance-sql M3b (Exios66/insurance-sql#9):
Bornhuetter–Ferguson and Cape Cod against the chain-ladder bootstrap, plus reported-incurred
chain-ladder and the reserves the insurers carried. Every insurance-sql link was pinned to the M3b
merge commit ade6180. Pull request: #218 (head ce8d00e, squash-merged as d674391). This README was
added on 20 December 2026; the captures are unchanged from the folder's first publish (660be01).

- `scripts/content/loss_ledger_numbers.py` checked every figure on the page, the projects card and the
  README row against `results/results.json` at ade6180: 58 checks, 0 mismatches. It also checked that
  every insurance-sql link used one pin and that a link label naming a commit matched its link.
- `case-study-<theme>-<width>.png`: the new "Is it chain-ladder?" section of
  `projects/loss-ledger.html`, in Chromium at 375 and 1280 px, light and dark.
- `card-<theme>-<width>.png`: the Loss Ledger card on `projects/`, at the same sizes and themes,
  with its new sentence on the premium method.
- No page overflowed horizontally and there were no console errors at any of the four sizes
  (Chromium, local server on the rendered `docs/`).

Commands, on ce8d00e:

    python3 -I scripts/content/loss_ledger_numbers.py <results.json at ade6180> projects/loss-ledger.qmd
    "$QUARTO" render --quiet
    RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q -n auto tests \
      --deselect "tests/python/test_hc_guard.py::test_archive_shots_fails_loudly_when_evidence_cannot_be_rewritten"
    # 561 passed, 2251 subtests passed
    .venv/bin/python scripts/wiki/kg.py check   # 17 pages, 150 nodes, 271 edges: ok
    .venv/bin/python scripts/hillclimb/kpi.py   # experience_gaps=0, pages_over_budget=0

Limits: the deselected `test_hc_guard` case fails because the session ran as root, and fails the
same way on `main`. No `hc.sh verify` records; Firefox and WebKit ran only the suite's targeted
chart and video cases. `polish_defects` and `excellence_gaps` were not measured. Real phones, iOS
Safari and screen readers were not tested. The figures were later moved to insurance-sql f6d706b
by #220; see `../loss-ledger-m4/`.
