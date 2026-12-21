# Loss Ledger case study, M6b and M6c update: evidence

The case study gains a section, "The same SQL on a second engine", on insurance-sql M6b (#14, the
reserving models on Postgres 16) and M6c (#15, chapter 13, query timings). Every link and both
result pins move to insurance-sql 4b5a186.

- `results/results.json` is unchanged between 0437bf9 and 4b5a186, so its fixture is renamed, not
  changed. `tests/fixtures/loss-ledger-performance-4b5a186.json` is `results/performance.json` at that commit.
- `scripts/content/loss_ledger_numbers.py` against both files at 4b5a186: 90 checks, 0 mismatches.
  Twelve checks are new and two changed (five published pages, the tabs sentence). `main`'s page fails
  those 14 and passes the rest. Each of the 14 has a wrong-figure case in
  `tests/python/test_loss_ledger_numbers.py`.
- `second-engine-<width>-<theme>.png`: the new section, from the rendered `docs/` of b71aad8, Chromium at
  375 and 1280 px, device scale 2, light and dark. No horizontal overflow and no page errors.
- https://exios66.github.io/insurance-sql/performance.html, which the page links, is live and byte-identical
  to `docs/performance.html` at 4b5a186 (sha256 42be0439…).

Commands, on b71aad8:

    "$QUARTO" render --quiet
    RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q -n auto tests --deselect tests/python/test_hc_guard.py::test_archive_shots_fails_loudly_when_evidence_cannot_be_rewritten   # 597 passed, 2251 subtests
    node scripts/hillclimb/excellence.cjs --pages projects/loss-ledger.html --skip speed,engines   # excellence_gaps=1 (measure, li 44 cpl), as on main
    scripts/hillclimb/hc.sh findings   # polish_defects=0
    python3 scripts/hillclimb/kpi.py   # experience_gaps=0, pages_over_budget=0

Limits: the timings are one run of the study on one machine, not remade for this page. No `hc.sh verify`
records; Firefox and WebKit ran only the suite's targeted cases; real phones, iOS Safari and screen
readers were not tested. The deselected `test_hc_guard` cases fail because the session runs as root,
as recorded for #220, #222 and #223.
