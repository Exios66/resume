# Loss Ledger case study, M6a update: evidence

The case study links the SQL console that insurance-sql M6a adds (Exios66/insurance-sql#13, merged
as 0437bf9): 13 standalone casebook queries behind chapters 1 to 12, run in the reader's browser on
DuckDB-WASM against the published Parquet tables. "What I built" gains a SQL console entry, the tabs
sentence names the console as the fourth tab, and `make report` now rebuilds four pages. Every link
and the results pin move to 0437bf9. Pull request: #223.

- `results/` and `dbt/` are unchanged between a2133e8 and 0437bf9 (`git diff --stat` is empty), so
  the fixture is renamed to `tests/fixtures/loss-ledger-results-0437bf9.json`, not changed.
  `scripts/content/loss_ledger_numbers.py` against `results/results.json` at 0437bf9: 78 checks,
  0 mismatches; `tests/python/test_loss_ledger_numbers.py`: 18 passed. Five checks are new: the four
  published pages, the four-tab sentence, the console link, and the 13 queries (twice). These facts are
  not in the results file, so the checker names them as published at 0437bf9. On `main`'s page all five
  fail (78 checks, 5 mismatches), and each has a wrong-figure case in the test.
- `what-i-built-<width>-<theme>.png`: the changed section, from the rendered `docs/` of b845856.
  Chromium at 375 and 1280 px, device scale 2, light and dark. The page has one link to
  `console.html`, no horizontal overflow and no page errors at either width.
- `live-console-<width>-<theme>.png`: https://exios66.github.io/insurance-sql/console.html after the
  0437bf9 deploy, with chapter 7 run in the page: "356 rows … on DuckDB v1.4.3 in this browser", no
  page errors, no overflow. All 13 queries also ran on the live page with the expected row counts.

Commands, on b845856; the checker and the suite were rerun on faa5f84, which adds the five checks, and on 98c7dfd, which answers CodeRabbit's two findings (the provenance sentence and the step that writes the console's tables), with the same results:

    python3 -I scripts/content/loss_ledger_numbers.py <insurance-sql 0437bf9 results/results.json> projects/loss-ledger.qmd   # 78 checks, 0 mismatches
    "$QUARTO" render --quiet
    RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q -n auto tests --deselect tests/python/test_hc_guard.py::test_archive_shots_fails_loudly_when_evidence_cannot_be_rewritten   # 574 passed; 579 at faa5f84 and 98c7dfd
    node scripts/hillclimb/excellence.cjs --pages projects/loss-ledger.html --skip speed,engines   # excellence_gaps=1 (measure, li 44 cpl), the same on main
    scripts/hillclimb/hc.sh findings          # polish_defects=0
    python3 scripts/hillclimb/kpi.py          # experience_gaps=0, pages_over_budget=0

Limits: no `hc.sh verify` records; Firefox and WebKit ran only the suite's targeted chart and video
cases; real phones, iOS Safari and screen readers were not tested. The two deselected `test_hc_guard`
cases fail because the session runs as root (a file at mode 0 is still readable), on `main` too, as
recorded for #220 and #222.
