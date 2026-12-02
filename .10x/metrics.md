# Metrics and targets for auto-research on the portfolio

Use this file to choose a goal, measure it, and know when to stop. It adds to the polish hill-climb in
`.claude/skills/portfolio-hillclimb/SKILL.md`; it does not replace it. Roadmap and tasks: issue #117.

## How far the goalposts have moved

| Date | `experience_gaps` | What changed |
| --- | ---: | --- |
| 10 Nov 2026 (post #116) | **125** | Motif system and covers on main |
| 12 Nov 2026 (post #148) | **19** | Image sizing, lazy loading, lead captures (#119) |
| 19 Nov 2026 evening (run 73) | **5** | Per-project social cards (#120 measured) |
| 20 Nov 2026 (design stack) | **5** | Track 2 motion and aesthetic hardening; number cannot fall without #121 owner titles |

`polish_defects` has been **0** for many segments. Equal-score `5 → 5` keeps no longer prove Track 1 progress; they are craft work under the levels below. Do not treat a flat `experience_gaps` chart as failure, and do not invent titles or motifs to force the number down.

## Quality levels (grade the loop here)

Each level assumes every lower level still holds. Agents pick the **lowest incomplete** level as the grading bar for a session.

| Level | Name | Bar | How to pass a keep | Stop / escalate when |
| --- | --- | --- | --- | --- |
| **L0** | Safety net | `polish_defects=0`, checks pass, `pages_over_budget=0` | Regression only: discard any break | A deliberate design finding is recorded, not gamed away |
| **L1** | Measured Track 1 | `experience_gaps` ≤ 5, all KPI parts at target except owner titles | A keep that lowers a gap, or a guard that prevents a regression | Remaining gaps are only `repo_style_titles` (**current**) |
| **L2** | Craft / Track 2–3 | Judged motion and layout feel finished; weight soft limits hold | Screenshots + checks; log as judged keep when the number is flat | Owner says stop, or residual #122 tasks need a design section |
| **L3** | Owner closure | Titles, motif specificity, OG contact sheet signed off | Owner wording / confirmation only | #118, #120 signoff, #121 titles done |
| **L4** | Roadmap complete | `experience_gaps=0` + all judged indicators at target + three-engine scope recorded | Issue #117 acceptance | Close #126 / #117 with evidence |

**Current grade (20 Nov 2026, design branch):** **L1 held; working in L2.** Measured Track 1 is complete except owner-gated titles. Further hill-climb keeps must improve a judged indicator, close a residual #122–#125 task, or harden a regression—not chase a number that cannot move.

### What “good enough” means at L2

- Motion uses the shared `--motion-*` scale and is off under reduced motion, print, and forced colours.
- Small aesthetic slips (spacing rhythm, phone CTA crowding, theme-fade orphans, print chrome) are fair game; inventing content or display titles is not.
- Soft weight: treat **≥90% of a page/asset budget** as yellow and **≥95%** as red before adding CSS/JS or case-study prose.
- Do not open a new KPI part in the same PR that “improves” it.

## How to measure

```
. .autoresearch-tools/env.sh
bash autoresearch.sh                      # renders docs/, prints METRIC polish_defects=...
.venv/bin/python scripts/hillclimb/kpi.py # prints METRIC experience_gaps=... and its parts
bash autoresearch.checks.sh               # correctness gate: must end with "All checks passed."
```

## Gates (every experiment must hold these; a change that breaks one is discarded)

| Gate | Command | Required |
| --- | --- | --- |
| Correctness | `bash autoresearch.checks.sh` | All checks passed |
| Polish audit | `scripts/hillclimb/hc.sh findings` | `polish_defects` stays at 0, or the new finding is a recorded design choice |
| Page weight | `kpi.py` | `pages_over_budget` = 0 for **every** built page type (see budgets below), not only home and projects index |

Never edit the audit, the checks or `kpi.py` to rescue a result. Change them only in a separate pull request that says why.
Page budgets and classification live in `scripts/hillclimb/page_budgets.py` so `kpi.py` and
`tests/python/test_page_budget.py` stay aligned.

## Primary metric for the experience loop: `experience_gaps` (lower is better, target 0)

It is the sum of the counts below. Baseline measured on `main` after pull request #116, 10 November 2026: **125**.
After #148 (image sizing/lazy): **19**. After hill-climb run 73 (per-project social cards, 19 November 2026 evening):
**5**. The KPI expansion (full-site page budgets plus chart-title and figure-alt guards) still reads those new
parts as 0; `pages_over_budget` counts every page type (currently 0).

| Part | Baseline | Now (20 Nov 2026) | Target | Closed by |
| --- | ---: | ---: | --- | --- |
| `cards_without_cover` | 0 | 0 | 0 | done (#116); regression guard |
| `repo_style_titles` | 5 | 5 | 0 | #121; **owner titles only** — L3 |
| `projects_without_own_social_card` | 14 | 0 | 0 | #120 measured (run 73); owner contact-sheet signoff still L3 |
| `projects_without_structured_data` | 0 | 0 | 0 | guard |
| `images_without_size` | 61 | 0 | 0 | #119 |
| `later_images_not_lazy` | 45 | 0 | 0 | #119 |
| `pages_over_budget` | 0 | 0 | 0 | gate; every page type in `page_budgets.py` |
| `charts_without_title` | — | 0 | 0 | guard (#139) |
| `figures_without_alt` | — | 0 | 0 | guard |

At **5**, the metric is **owner-blocked**. Scripts must not invent the five display titles. Grade L2+ work with judged
indicators and gates, not with a fake drop in `experience_gaps`.

Secondary numbers (gzip bytes of the heaviest page of each type, plus shared assets), refreshed 25 Nov 2026 after
the phone-fit merge: `gz_home` 14,296; `gz_projects_index` 24,305; `gz_case_study` 19,711; `gz_technical_report` 19,143;
`gz_appendix` 11,006; `gz_other_page` 11,714; `gz_styles_css` 18,673; `gz_site_js` 7,946.
Soft limits: CSS 20,000; JavaScript 9,000. `kpi.py` prints an `INFO heaviest_…` line naming the page behind each
`gz_*` size.

## Page transfer budgets

Refreshed 20 November 2026 against the design-stack build (motion + aesthetic hardening). Sizes are gzipped HTML
bytes at compression level 9; the shared stylesheet and script are measured separately because every page pays for
them. `tests/python/test_page_budget.py` and `kpi.py` both import `scripts/hillclimb/page_budgets.py`.

| Page type | Heaviest page now | Measured | Budget | Headroom | Pressure |
| --- | --- | ---: | ---: | ---: | --- |
| Home | `index.html` | 14,296 | 16,000 | 11% | ok |
| Projects index | `projects/index.html` | 24,305 | 26,000 | 7% | yellow (≥90%) |
| Case study | `projects/mapreduce-reloaded.html` | 19,711 | 20,000 | 1% | red (≥95%) |
| Technical report | `projects/natd/report.html` | 19,143 | 22,000 | 13% | ok |
| Appendix | `projects/mailroom-ml/appendix.html` | 12,980 | 24,000 | 46% | ok |
| Other page | `resume.html` | 11,714 | 15,000 | 22% | ok |
| Shared stylesheet | `styles.css` | 18,673 | 20,000 | 7% | yellow |
| Shared script | `assets/js/site.js` | 7,946 | 9,000 | 12% | ok |

The case-study budget was raised from 19,000 to 19,500 on 19 November 2026 because the Track 2 theme cross-fade
script lands on every page and MapReduce was already within 20 bytes of the old ceiling. Phone-width chart
drawings (25 November 2026) put that page at 19,711, so the budget is 20,000. The second drawing is the phone
chart itself, not decorative CSS. Raising a budget is a deliberate decision that belongs in the pull request,
with the reason and the new measurement. The appendix budget was raised from 13,000 to 24,000 on 2 December 2026
(owner decision, #124): the six Mailroom-ML figures become native charts, which would have put the technical report
past its 22,000 budget, so they move to the Mailroom-ML appendix as each is redrawn (12,980 with three of the six charts; the report
fell from 20,282 to 15,431 while it still shows the other three exported figures). Do not trim meaningful content only to pass the gate. Prefer cutting
decorative CSS/JS before raising budgets again.

## Judged indicators (a person or a reviewing agent scores these; a script cannot)

These are the **L2 / L3 scoreboard** while `experience_gaps` sits at 5.

| Indicator | Now (20 Nov 2026) | Target | How it is scored |
| --- | --- | --- | --- |
| Motifs that pass the specificity test | 8 of 14, not yet owner-confirmed | 14 of 14, owner confirmed | Test in #118: cover the title; the drawing must fit only its project |
| Case studies of visual projects that lead with a real screenshot | **2 of 2** (#148) | 2 of 2 | #119; real captures only — **measured done** |
| Motion scale + hero drift + chart draw-in + theme cross-fade | Shipped on design stack (runs 74–86); matrix test incomplete | Spec items + browser proof | #122; still open: page transitions, per-motif life, stat count-up, full reduced-motion/print/forced-colours test |
| Aesthetic hardening (spacing, phone chrome, print leftovers) | Runs 80–86 kept with evidence | No obvious slips at 375/1280 light+dark | Judged; screenshots required |
| Browsers checked | Chromium suite; targeted Firefox/WebKit chart and video cases | Chromium, Firefox, WebKit with scope recorded | #125; real devices remain unverified |

Do not turn a judged indicator into a number by guessing. Record who judged it and attach the screenshot.
Do not tick #122 complete until its unchecked tasks and the motion matrix test land.

## Rules for the loop

1. One small change per experiment. Measure before and after with the commands above.
2. Keep a change only if all gates hold, **`experience_gaps` does not rise** (L2 inherits L1: once the floor is ≤ 5, a keep may not push it above 5), **and** one of: `experience_gaps` falls; a judged indicator improves with evidence at an equal score; a residual roadmap task closes with evidence; or a clear regression risk is removed (guard/hardening) without making the look worse.
3. At L1 complete / L2 active, a flat `experience_gaps` is expected. Log design keeps as judged changes with screenshots (design-spec rule 8). The ledger may still show metric 5; that is not a reason to discard a good craft keep. **This file governs** equal-score judged keeps; `.claude/skills/portfolio-hillclimb/SKILL.md` defers here when the two conflict.
4. Do not game a metric: no hidden images to satisfy a count, no fake sizes, no title changes without the owner's wording.
5. Report `experience_gaps` after each render. Since the experience-scored tooling landed (#126), `autoresearch.sh` also prints the KPI metrics and the ledger can score `experience_gaps` directly: start such a segment with `hc.sh segment "<name>" --metric experience_gaps --gate polish_defects=0`. Never edit the audit, the checks or `kpi.py` to rescue a result.
6. Prefer weight-neutral or weight-negative CSS when projects index or MapReduce are in the red band.

## How to raise each metric

Measured after run 73 + KPI expansion + design stack through run 86: `experience_gaps` = **5**. The remaining gaps are
repository-style display titles (#121). Chart-title and figure-alt guards are at 0; keep them there. Re-run
`kpi.py` before starting; these counts drift as the portfolio grows.

### 1. `repo_style_titles` (5): owner decision first — L3

- The five cards are Digital-Mailroom, Mailroom-ML, RVL-CDIP-Classifier, Mailroom-Corpus-EDA and MapReduce-Reloaded.
- **Lever (#121):** ask the owner for the display titles. Do not write them yourself (rule 4). Once given, change
  only the card and page titles and keep the repository names in links and code.

### 2. Page-weight headroom (gate; pressure bands above)

| Number | 10 Nov | 19 Nov evening | 20 Nov design | 25 Nov phone-fit | Limit | Note |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `gz_projects_index` | 23,702 | 24,670 | 24,968 | 24,305 | 26,000 | Yellow; still tight for a new card |
| `gz_case_study` | 16,028 | 19,008 | 19,255 | 19,711 | 20,000 | Red; phone chart drawing is the ceiling |
| `gz_home` | 14,127 | 14,816 | 15,103 | 14,296 | 16,000 | Under the yellow band after the fresh render |
| `gz_styles_css` | 14,935 | 15,653 | 17,850 | 18,673 | 20,000 | Yellow; motion plus the two-row phone header |
| `gz_site_js` | 5,683 | 6,643 | 7,199 | 7,946 | 9,000 | Phone chart swap sits on the shared script |

### 3. `#120` social cards (measured closed; owner signoff open — L3)

- Run 73 wrote `assets/og/<slug>.png` from cover motifs via `scripts/build/make-og.py` and set absolute `image:` URLs.
- `projects_without_own_social_card=0`. Keep regenerating after #118 motif redraws; owner contact-sheet signoff remains.

### 4. Track 2 residual (#122) — L2

Still open relative to the issue checklist: cross-page view transitions, per-motif hover life (one motif first for
approval), stat count-up with final number in HTML, and a browser test that the motion matrix is off under reduced
motion, print and forced colours. Shipped pieces (tokens, hero drift, chart draw-in, theme cross-fade, nav/card
polish) count toward L2 craft but do not close #122 alone.

## Metrics worth adding next

`experience_gaps` already includes chart-title and figure-alt guards and full-site page budgets. Each new candidate
needs a separate, reviewed change to `kpi.py` (or a test), a fresh baseline recorded here, and a target. Never add
one in the same pull request that improves it. Prefer candidates that score **L2** work the ledger currently
flattens to `5 → 5`.

| Candidate | Why | How to count |
| --- | --- | --- |
| `motion_matrix_gaps` | Track 2 “done when” is still manual | Count of #122 checklist items without a passing browser assertion (reduced motion / print / forced colours) |
| `layout_shift` | `images_without_size` is a proxy; this measures the effect (probed now; 0 at 375 px on 2026-11-28) | Playwright `PerformanceObserver('layout-shift')` on the five heaviest pages at 375 px; report the worst page |
| `largest_paint_ms` | Real speed, not only bytes | Playwright LCP on the home and projects index pages, median of 3 runs; report it, do not gate on it, because CI timing is noisy |
| `wip_pages_without_status` | Portfolio expansion adds WIP tracks; stale claims confuse visitors | Project pages whose front matter or body marks WIP but lack a visible status callout the audit already expects |
| `weight_pressure` | Soft yellow/red bands above are easy to ignore (`hc.sh next` already weighs them) | Count of page/asset rows at ≥90% of budget; report beside `pages_over_budget` |

## Adaptive priorities (choose the next area from the evidence)

The scored metric is fixed within a segment, so on its own the loop only chases yesterday's benchmark. Two
unscored tools let new weak points in:

1. **Discovery probes** (`hc.sh probe`, `scripts/hillclimb/probes.cjs`) measure what the audit does not: focus
   that changes nothing visible, phone controls between 24 and 44 px, layout shift, motion under reduced motion,
   centred prose over three lines, paragraphs of more than 160 characters that run over 90 or under 30 characters per line, card rows whose titles or
   descriptions start at different heights, cover drawings that fill under 55% of their panel, SVG text contrast,
   type and colour sprawl, and (probe version 3) body paragraphs and list items whose last line is one word
   (`widow`), a link icon or closing punctuation that wraps to a line apart from its word (`glue_break`), wrapped
   h1–h4 headings with a line pitch over 1.4× their size (`heading_leading`), and figures more than half bright in
   the dark theme (`dark_glare`). Fixture tests for the version 3 probes: `node --test tests/node/probes.test.cjs`.
   Each run appends one record to `autoresearch.probes.jsonl`, marked `full` (no
   `--pages`), with its page `inventory` and probe `version`; a record with capture `errors` is kept for diagnosis
   but never ranked. Records from before inventories were kept are never compared for growth or promotion;
   history restarts with the first full-site capture that has one.
2. **The prioritizer** (`hc.sh next`, `scripts/hillclimb/priorities.py`) keeps a Beta posterior of "an experiment
   here is kept" for each area (weight, focus, touch, alignment, readability, type, colour, motion, audit,
   experience, content), with an empirical-Bayes prior from every ledger run that classifies into an area. Outcomes
   are recency-weighted: a run counts half as much 30 experiments later, so a run of recent failures cools an area
   even after a hundred old keeps. It sizes each area's need from the
   newest full, error-free probe record (log-scaled; a signal that grew since the last record over the same pages
   and probe version counts 1.5×; a probe the previous record did not run is never growth), page weight against the
   budgets above, polish findings, open experience gaps that are not owner-blocked, open backlog items tagged
   `#area/<name>` in `autoresearch.ideas.md` (judged findings from screenshot reviews), and an exploration need of
   up to 0.5 for an area no run has touched in the last 30 experiments. Thompson sampling draws a keep rate from
   each posterior and a need from Gamma(need, 1) and gives each area's chance of being the best next bet,
   `P(best)`: one small probe count leads but no longer takes every pick. Areas that keep failing cool off; areas
   that were never tried keep a wide posterior and win their share of near-ties. Probe areas: `widow` and
   `glue_break` size readability, `heading_leading` type, `dark_glare` colour.

Log each run with `"area": "<name>"` in its ASI so the posterior learns from it; untagged runs are classified by
keywords. A person (or a reviewing agent with screenshots) can judge a probe signal acceptable with
`#waive/<probe>=<count>` in the backlog: the signal adds no need until its count rises above that number, so a
regression still resurfaces. Write the reason on the same line. The ranking chooses work; it never scores it and never rescues a run.

**Changing what is scored (the recursive step).** `hc.sh next` prints `PROMOTE` for a probe signal seen in three
or more records whose count fell between two records while a kept run in its area was logged, and `RETIRE` for
an area whose posterior keep rate, (keeps + 1) / (tries + 2), is under 20% after six or more tries. A promotion becomes a scored metric only at a segment boundary, in its own reviewed
commit to `kpi.py` or the audit with a recorded baseline (the rule under "Metrics worth adding next" still
holds: never in the same pull request that improves it). A probe that proves noisy is fixed or dropped in its own
commit, never to rescue a run.

Baseline on 2026-11-28 (`e5c0424`, 43 pages): `measure=304` (the reading column is 752 px of 15.5 px text, about
85–96 characters per line on desktop), `tap_near_miss=53` (card title links at 43 px, Copy buttons at 26 px),
`focus_unseen=13` (the first mark of a chart is already highlighted, so its focus adds nothing), `cover_empty=10`
(single-card rows on the projects index), `row_misalign=4`, `centered_prose=3` (the home hero), `type_sprawl=9`
(17 distinct sizes), and 0 for layout shift, reduced-motion animation, SVG contrast and colour sprawl.
First ranking: readability 70%, weight 29% (CSS 96%, case study 99.5% of budget), touch 1%.

Probe version 3 baseline on 2026-12-02 (`520b187`, 44 pages): `widow=271` (157 paragraphs, 114 list items; body
`p`/`li` have no `text-wrap: pretty`, which a trial injection cut to about a dozen), `glue_break=13` (external-link
icons wrapping below their link text, one lone full stop on Langton's Ant), `heading_leading=15` (prose `h3`
inherits the body's 1.6 leading; `h2` is 1.18), `dark_glare=26` (matplotlib SVG charts deliberately seated on a white
plate in dark mode, plus light-background JPEG charts and a light-theme app screenshot). Ranking with recency-weighted
outcomes and Gamma-sampled need: readability 76%, colour 11%, type 5%, touch 5%, alignment 3% (before: touch 100%).

## Making the loop score experience (#126)

Landed 2026-11-12 in the experience-ledger tooling PR:

1. The primary metric name comes from the segment config; `polish_defects` is only the default (`scripts/hillclimb/ledger.py`).
2. `autoresearch.sh` runs `kpi.py` after the polish audit and prints both sets of `METRIC` lines.
3. Start the segment with `hc.sh segment "<name>" --metric experience_gaps --gate polish_defects=0`, then log the baseline on the same commit with `hc.sh baseline`. A run whose gate fails cannot be logged as keep.
4. Regression tests live in `tests/python/test_ledger.py`.

While `experience_gaps` is stuck at 5, keep using that segment for the polish gate, but grade session success by
**level L2/L3 criteria**, not by expecting the ledger best to beat run 73’s metric of 5.

## Success points

- **L1 / Track 1 measured complete:** `experience_gaps` ≤ 5 (only the title decision left) and both lead screenshots in place. **Met** (run 73 + #148).
- **L2 / craft bar:** residual #122 motion items and aesthetic hardening land with evidence; weight stays out of red where possible. **In progress** (design stack runs 74–86).
- **L3 / owner closure:** #121 titles, #118 motif confirmation, #120 OG contact-sheet signoff.
- **L4 / roadmap complete:** `experience_gaps` = 0, all judged indicators at target, all gates green with three-browser scope recorded.
