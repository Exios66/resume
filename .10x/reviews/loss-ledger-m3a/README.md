# Loss Ledger case study, M3a update: evidence

The case study gains a section, "Is it Mack's formula?", with the pre-registered comparison of Mack's
interval against the ODP bootstrap (insurance-sql #4 and #5). The page now pins insurance-sql 39603c6.
The limits now say the data are selected on survival.

- `../loss-ledger-page/check_numbers.py` checks every figure on the page, the projects card and the
  README row against `results/results.json` at 39603c6: 46 checks, 0 mismatches. Seeding four wrong
  figures into a copy of the new section (the bootstrap's 50% coverage, D, the share of books, D
  without the top five) gives four mismatches.
- `verify/` holds the `hc.sh verify` records, taken on b0b94d4 with a clean tree:
  - `loss-ledger-m3a-case-study`: the case study in Chromium, Firefox and WebKit at 375 and 1280 px
    in both themes, with no overflow and no console errors, and the chart renders.
  - `loss-ledger-m3a-section`: Chromium only, no overflow and no console errors, with screenshots
    taken at the new section (it does not check the chart).
  - `loss-ledger-m3a-projects`: the projects page with the updated card.
  - `loss-ledger-m3a-table` (`hc.sh compare --rev origin/main`): the comparison table after the new
    heading is missing in all 4 cases on main and present in all 4 on this branch.
- `shots/` holds the Chromium screenshots from those records (page or section, width, theme).
