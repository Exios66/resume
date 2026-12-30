---
title: Quality bars
summary: Gates, the three metrics, page budgets and the L0–L4 levels, condensed from .10x/metrics.md.
tags: [metrics]
updated: 2026-12-19
---

# Quality bars

The full reasoning, history and segment tables are in [metrics.md](../metrics.md), which tooling
cites by section name. This page is the summary.

## Gates (break one and the change is discarded)

| Gate | Command | Required |
| --- | --- | --- |
| Correctness | `RUN_BROWSER_TESTS=1 bash autoresearch.checks.sh` | "All checks passed." |
| Polish | `bash autoresearch.sh` | `polish_defects=0` |
| Weight | `.venv/bin/python scripts/hillclimb/kpi.py` | `pages_over_budget=0` for every page type |
| Experience | `kpi.py` | `experience_gaps` ≤ 5 |

## The three metrics

- **`polish_defects`** (audit, `autoresearch.audit.cjs`): layout and craft defects. 0 for many segments.
- **`experience_gaps`** (`kpi.py`): covers, social cards, structured data, image sizing and lazy
  loading, budgets, chart titles, figure alt, and `repo_style_titles`. 125 → 19 → 5 → 0; the last five
  were the repository-style titles, renamed with the owner's approval in #205.
- **`excellence_gaps`** (`scripts/hillclimb/excellence.cjs`, about 2.5 minutes): AAA contrast, 44 px phone
  targets, 14 px phone text (13 px code), 45–80 character measure, sentences ≤ 35 words, first load
  ≤ 150 KB and LCP ≤ 2.5 s on a throttled phone, meta description 50–160 and title ≤ 60 characters,
  clean Firefox and WebKit runs. 214 (1 Dec) → 134 re-baseline on 46 pages (15 Dec) → 6–7.

## Page budgets (gzip bytes, heaviest page of each type)

Home 16,000; projects index 28,000; case study 22,000; technical report 24,000; appendix 13,000;
other pages 15,000; `styles.css` 24,000; `site.js` 10,000. At 90% of a budget a page is yellow,
at 95% red: trade weight before adding. Budgets live in `scripts/hillclimb/page_budgets.py`, shared by `kpi.py` and
`tests/python/test_page_budget.py`. Raise one only on the owner's word, recorded in metrics.md.

## Levels (grade a session at the lowest incomplete one)

| Level | Bar | Status |
| --- | --- | --- |
| L0 | gates hold | held |
| L1 | `experience_gaps` ≤ 5, only owner titles left | held (0 since #205) |
| L2 | judged motion and layout finished, weight soft limits hold | in progress (#122–#125) |
| L3 | owner signoff: titles, motifs, social card contact sheet | titles done (#205); motifs and contact sheet wait on the owner |
| L4 | `experience_gaps=0`, judged indicators at target, three engines | open (#117, #126) |

## Rules

- One small change per experiment; keep or revert on the measured result ([Hill-climb](areas/hillclimb.md)).
- An equal-score keep is allowed only where metrics.md says so (judged L2 craft).
- Do not open a new metric part in the same pull request that improves it.
- Never invent content to move a number.
