# Loss Ledger case study and project versions: evidence

- `check_numbers.py` checks every figure on `projects/loss-ledger.qmd`, the projects card and
  the README row against `results/results.json` from Exios66/insurance-sql at f5c6cb2 (36 checks when this page was added; since the M3a update the page pins 39603c6 and the script runs 47, see `../loss-ledger-m3a/`)
  (from the repository root: `python3 -I .10x/reviews/loss-ledger-page/check_numbers.py <results.json> projects/loss-ledger.qmd`): 36 checks, 0 mismatches.
  Seeding four wrong figures into a copy of the page gives four mismatches.
- `verify/` holds the `hc.sh verify` records taken on commit d2296d0 with a clean tree:
  - `loss-ledger-pr-case-study`: the case study in Chromium, Firefox and WebKit at 375 and
    1280 px in both themes. No overflow, no console errors, and the chart renders.
  - `loss-ledger-pr-projects`: the projects page, with the Loss Ledger card under
    "Insurance pricing & reserving".
  - `loss-ledger-pr-home`: the featured home cards in three engines at 375, 720 and 1280 px.
    At least two show a version, and cards in a row differ in height by at most 2 px.
  - `loss-ledger-pr-versions`: the Telematics and Wave Laboratory pages show their versions.
- `shots/` holds the Chromium screenshots from those records (page, width, theme).
