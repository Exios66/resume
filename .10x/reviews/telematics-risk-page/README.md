# Telematics Risk Model page: verification, 2026-12-01

Evidence for the new case study `projects/telematics-risk.qmd`, its cover motif, social card,
projects-index card and group, pager entry and README row. Every verify record below was taken
on commit `a2cf2b0` with a clean tree (the record's `commit` and `dirty` fields), and the 31
documents the records hash match that commit's `docs/` byte for byte. (`hc.sh verify-evidence`
re-checks hill-climb `run-N.md` records, not standalone verify records like these, so that
comparison was a direct SHA-256 check of each record's `sources` against `git show`.)

## Source of the numbers

Every figure on the page is copied from `Exios66/telematics-risk` at
`249a2c439b7205ac563af47755ab0e373f3d2a12`: `reports/results.json`, `reports/tables/tiers_test.csv`,
`reports/figures/data/real_data_check.json` and the README at that commit.
`check_numbers.py` recomputes each one from those files and looks for it on the page.

```
python3 -I .10x/reviews/telematics-risk-page/check_numbers.py <dir with the three files> projects/telematics-risk.qmd
```

Result: `76 checks, 0 mismatches` (`number-check.txt`). Five of the checks read the built page in
`docs/`: each chart mark's accessible name keeps three decimals in the wide and the phone drawing.
Thirteen cover framing,
not values: that the headline lift is credited to telematics and gradient boosting together, that
the 81% plan is named as tiered on the boosted model, that "filed" is kept for the GLM's plan,
that the README's test claim is scoped to its headline figures, and that the projects index dates
the new page. The checker caught two rounding errors in drafts, both fixed before this run: the
caps cost the GLM's plan 0.10 tier Gini, not 0.11, and the curated LightGBM model's Gini is 0.695
(0.6949), not 0.70.

The checker was rewritten to PEP 8 at a 100-character line limit after CodeFactor flagged its
style. To check that the rewrite still catches errors, four wrong figures were seeded into a copy
of the page (a stat value, a results-table cell, a chart value and a prose figure); it reported
all four as mismatches.

## Commands and results

| Check | Command | Result |
| --- | --- | --- |
| Setup | `SETUP_INSTALL_BROWSER_DEPS=1 bash scripts/setup-agent.sh`, then `hc.sh doctor` | `All tools present.` (WebKit needed the system libraries) |
| Render | `"$QUARTO" render --quiet` (Quarto 1.10.19) | exit 0 |
| Full gate | `bash autoresearch.checks.sh` on the tested files committed as `a2cf2b0` | `423 passed, 1472 subtests passed`, `All checks passed.` |
| Experience metric | `.venv/bin/python scripts/hillclimb/kpi.py` | `experience_gaps=5` (unchanged), `cards_without_cover=0`, `projects_without_own_social_card=0`, `projects_without_structured_data=0`, `pages_over_budget=0`; 15 cards for 15 projects |
| Layout, both themes | `hc.sh verify run-telematics-page --pages projects/telematics-risk.html,projects/index.html --widths 320,375,1280` | 12 cases, 36 expectations, 0 failed: no horizontal overflow, no console errors, no failed requests |
| Three engines | `hc.sh verify run-telematics-engines --pages projects/telematics-risk.html --widths 320,1280 --engines chromium,firefox,webkit` | 12 cases, 72 expectations, 0 failed: chart drawn, 4 stat tiles, 5 source rows, title intact, no overflow or errors (Chromium 156.0.8078.4, Firefox 157.0, WebKit 27.2) |
| Index card and icon | `hc.sh verify run-telematics-index --pages projects/index.html --widths 320,1280` | 4 cases, 12 expectations, 0 failed: gauge icon on the group heading, 15 card covers, no overflow |
| Screenshots | `hc.sh verify run-telematics-{top,chart,card} --widths 375,1280 --shots [--at …]` | 12 screenshots in `shots/`, all cases pass `overflow max <= 0` |
| Translation | `node scripts/hillclimb/translation-sweep.cjs --engines chromium,firefox,webkit --widths 320,375,1280 --pages projects/telematics-risk.html,projects/index.html` | `90 translated page views, 0 with problems` (simulated translation; includes the `names` check that the protected title survives) |

## What changed because of these checks

- The final whole-branch review found two headline sentences that a pricing reader would
  misread: the +0.46 compares a LightGBM with telematics against a traditional GLM, so it is now
  credited to telematics and gradient boosting together (telematics alone, in the GLM, is +0.28);
  and the 81% / ×1.21 plan is tiered on the boosted model, not on the GLM the page says would be
  filed, so both plans are now named. The same wording is fixed in the index card and the README row.

- The first draft charted paired Gini lifts with the `interval` kind. The screenshots showed its
  low and high labels colliding on the narrow intervals at 375 and 1280 px, so the chart is now a
  `bars` chart of test Gini per model, with the lifts and their intervals in the prose and the
  results table.
- The screenshots showed the new "Insurance pricing" group heading without an icon. It now has a
  lucide `gauge` icon, added test-first in `tests/lua/test_site.lua`.
- The final review's minor findings are fixed: the chart's values now carry three decimals, like
  the results table they repeat; the tier Gini figures carry three, so the differences quoted later
  (0.16, 0.18, 0.10) follow from them; the projects index says the new page was added and checked
  on 1 December 2026, not on the 26 November date of the other pages; the page's README claim now
  says only its headline figures are test-checked; and the cover generator's road-edge loop is
  simpler, with a byte-identical SVG.
- CodeAnt found the chart still dropping a trailing zero: its source cell 0.560 was drawn, named
  for screen readers and summarised as 0.56, because the chart filter formats values in their
  shortest form. `scripts/filters/charts.lua` gained an opt-in `decimals` attribute (tests in
  `tests/lua/test_charts.lua`, written first; documented in the chart design spec) that fixes the
  places of plotted values and leaves axis ticks short. Only this page's chart uses it, and every
  other chart on the site renders byte-identically. The five built-page checks above failed
  against the old build and pass on this one.
- Two fixtures that count site content were updated: the search test's "calibration" result count
  (11 → 12; the new page matches "recalibration", confirmed as the 12th result in a browser) and the
  pager order in `tests/python/test_site_integrity.py`. The icon-set guards in two page tests moved
  from 21 to 22 icons, with a comment.

## Not checked

- Real phones and tablets, and branded Chrome or Safari: every run is Playwright's engines on Linux.
- External links. The page links `https://exios66.github.io/telematics-risk/`, which returned 404 when
  this was recorded: the telematics-risk change that publishes it is merged, but GitHub Pages had not
  been switched to deploy `main` / `docs`. The GitHub links point at a commit that exists on `main`.
- Real machine translation; the sweep uses the repository's simulated in-place translation.
