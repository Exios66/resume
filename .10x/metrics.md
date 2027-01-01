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
| 15 Dec 2026 (segment 27) | **5** | Re-measured on 46 pages and 17 projects; still only the five owner titles (unchanged after runs 216–228) |
| 19 Dec 2026 (#205) | **0** | Owner-approved spaced titles for the five repository-named projects (#121), approved 18 Dec 2026; measured with 19 projects on #205 rebuilt over #202–#204 |

`polish_defects` has been **0** for many segments. Equal-score `5 → 5` keeps no longer prove Track 1 progress; they are craft work under the levels below. Do not treat a flat `experience_gaps` chart as failure, and do not invent titles or motifs to force the number down.

## Standards remeasured (1 December 2026): the excellence bar

`polish_defects` (0) and `experience_gaps` (0 since #205 applied the owner's titles) no longer separate a good change from a neutral one:
both are saturated. On 1 December 2026 the built site (`8120d41`, 44 pages) was measured against stricter bars,
in real browsers, to find how far it is from a distinguished portfolio rather than a compliant one. Those bars are
now a scored KPI, `excellence_gaps`, printed by `scripts/hillclimb/excellence.cjs` (run by `autoresearch.sh`).

### What was raised

| Standard | Old bar (still a gate) | New bar (scored) | Why |
| --- | --- | --- | --- |
| Text contrast | WCAG AA, 4.5:1 (axe, Chromium) | **WCAG AAA, 7:1** (4.5:1 for large text), light and dark, 375 and 1280 px | Readers on phones outdoors and readers with low vision; axe leaves AAA "incomplete", so the script computes it |
| Phone targets | 24 px (WCAG 2.2 AA) | **44 × 44 px** (WCAG 2.5.5 AAA) outside running text | Thumb-sized controls; chart marks count their 44 px source-table row |
| Phone text size | 12 px | **14 px** for visible HTML text at 375 px (monospace 13 px; superscript and subscript marks exempt) | The 13.4 px small step (nav, kickers, tags, captions) is below comfortable phone reading |
| Line length | 30–90 characters (probe, unscored) | **45–80 characters** per line for prose over 160 characters at 1280 px | The classic readable measure; the 720 px column gives 82–90 |
| Sentences | none | **≤ 35 words** in prose | A hiring reader skims; long sentences hide the result |
| First load | per-page HTML gzip budgets (13–26 KB) | **≤ 150 KB** transferred on a phone, cold cache, gzip as GitHub Pages serves it | Fonts alone are 161–182 KB today |
| Speed | none | **LCP ≤ 2.5 s** on a throttled phone (150 ms RTT, 1.6 Mbps, 4× CPU: Lighthouse's mobile profile) | Core Web Vitals "good" on a slow connection, not on a workstation |
| Search snippets | none | **title ≤ 60, description 50–160 characters** | Longer ones are cut off in search results and link previews |
| Other engines | Chromium audit; targeted Firefox/WebKit cases | **0 axe A/AA and best-practice violations and no sideways scroll in Firefox and WebKit** at 375 px, every page | Holds the 0 measured today as a guard |

### Baseline (1 December 2026, `8120d41`)

Each part counts pages that miss its bar (0–44), so no part swamps another; `*_items` beside it counts the elements,
so progress inside a part shows before a page clears.

| Part | Pages | Items | What drives it |
| --- | ---: | ---: | --- |
| `contrast_pages` | 44 | 4,706 | Muted `#536569` (6.1:1) and accent `#0e6f7a` (5.9:1) on white and on the tint `#e3f0f0`; dark tags `#5cc6d0` on `#123a40` (5.0:1); all pass AA |
| `small_text_pages` | 44 | 3,031 | The .84rem (13.4 px) small step: nav links, kickers, tags, dates, stat labels, captions, chart tools |
| `heavy_pages` | 44 | 44 | Fonts 161–182 KB (Newsreader 90 KB with its opsz axis, Inter 400/600/700, JetBrains Mono on code pages); median first load 218 KB, max 681 KB (Neuron Atlas lead image, 464 KB) |
| `measure_pages` | 31 | 108 | 720 px column at 17 px: 82–90 characters per line |
| `snippet_pages` | 25 | 28 | Case-study descriptions of 162–283 characters (they double as the on-page summary since run 191); home title 76 |
| `sentence_pages` | 22 | 59 | 36–50-word sentences in case studies and appendices |
| `target_pages` | 3 | 24 | Footnote back-links 32 px (MapReduce, NATD report); résumé contact chips 28 px tall |
| `slow_pages` | 1 | 1 | Neuron Atlas: LCP 3.9 s, the 464 KB lead JPEG (next slowest 2.1 s) |
| `engine_pages` | 0 | 0 | Guard |
| **`excellence_gaps`** | **214** | | |

Correction (segment 26, after run 202): the first cut held monospace and footnote superscripts to 14 px too. Code
set at 0.88em in JetBrains Mono reads as large as 14 px Inter, and a footnote mark is not reading text, so the bar is
13 px for monospace and exempts `sup`/`sub`. Re-baselined in segment 26.

### Re-baseline (15 December 2026, segment 27, `75c66f7`, 46 pages)

The site grew from 44 to 46 pages (Crypto Signal Research and Claims Desk MCP case studies), so the targets were
reset on a fresh measurement of the current build rather than carried over from run 205. Same bars, same script;
`excellence_gaps` is **134** (126 at run 214 on 44 pages; the two new case studies add one page each to measure,
sentence, heavy and snippet). Gates on the same commit: `polish_defects` 0, `experience_gaps` 5, checks 472 passed.

| Part | Pages | Items | What drives it now |
| --- | ---: | ---: | --- |
| `heavy_pages` | 46 | 46 | Fonts 164 KB before code (Newsreader 92 KB, Inter 400/600/700 at 24 KB each; JetBrains Mono 21 KB on code pages); first load median 220 KB, lightest 171 KB (404), max 683 KB (Neuron Atlas) |
| `measure_pages` | 33 | 120 | 720 px column at 17 px: 80–90 characters per line in paragraphs and list items |
| `snippet_pages` | 27 | 30 | Case-study and report descriptions of 162–283 characters (they double as the on-page summary); titles over 60 on home (76), NATD (65), NATD report (83), Psychometric report (62) |
| `sentence_pages` | 24 | 63 | 36–76-word sentences: case studies, reports, the home lede, the résumé and the projects intro |
| `target_pages` | 3 | 24 | Footnote back-links 32 × 32 px (MapReduce, NATD report); résumé contact chips 28 px tall |
| `slow_pages` | 1 | 1 | Neuron Atlas: LCP 3.9 s from its 464 KB lead JPEG |
| `contrast_pages` | 0 | 0 | Guard since run 202 |
| `small_text_pages` | 0 | 0 | Guard since run 205 |
| `engine_pages` | 0 | 0 | Guard |
| **`excellence_gaps`** | **134** | | |

Speed context (1 December run): median first load 218 KB, median LCP 1.0–1.3 s (noisy between runs; the page counts
above 2.5 s and 1.8 s were stable across three runs). One full measurement takes about 2.5 minutes.

### Goals

History (segments 25–26, 44 pages): baseline 214 on 1 December; 170 after the AAA colour tokens (run 202);
126 after the 14 px small step (run 205). Both earlier E1 levers are done and now guards.

Targets reset at segment 27 (15 December 2026), counted from the 46-page baseline:

| Milestone | `excellence_gaps` | What it takes (expected levers) |
| --- | ---: | --- |
| **E0** baseline (run 215) | 134 | — |
| **E1** | ≤ 100 | 44 px footnote back-links and résumé chips (−3); reading measure ≤ 80 characters on prose without narrowing tables or figures (up to −33) |
| **E2** | ≤ 60 | Short meta descriptions written separately from the on-page summary (up to −27; titles only with the owner's wording); fonts trimmed toward 100 KB (subset or instance Newsreader, fewer Inter weights) |
| **E3** | ≤ 20 | Text pages under 150 KB first load (fonts plus HTML, CSS and script); Neuron Atlas lead image sized for phones; long sentences split page by page (author's words kept) |
| **E4** | **0** | Every page meets every bar above, in all three engines |

Progress in segment 27 (15 December 2026, all keeps, each with `hc.sh checks` 472 passed and browser proof records):

| Run | Change | `excellence_gaps` | Milestone |
| --- | --- | ---: | --- |
| 215 | Baseline (`75c66f7`) | 134 | E0 |
| 216 | 44 px footnote back-links and résumé contact chips on phones | 131 | |
| 217 | Prose capped at 37em (near 75 characters a line) on desktop; tables, figures, chips and the résumé keep their width | 99 | **E1** |
| 218 | Newsreader split into a preloaded ASCII core and an extended file, optical size 20–72 | 92 | |
| 219 | One variable Inter (400–700) replaces three statics | 58 | **E2** |
| 220 | Separate 50–160-character meta descriptions on 26 pages | 35 | |
| 221–223 | Long sentences split on 24 pages, author's words kept (résumé left as the owner's PDF) | 12 | **E3** at 222 |
| 224 | Neuron Atlas lead served from a srcset (LCP 3.9 s → under 2 s) | 11 | |
| 225 | Prose cap no longer narrows images inside paragraphs (hardening) | 11 | |
| 226 | Search index fetched when a search starts, not on load | 10 | |
| 227 | Recordings fetch poster and metadata only near the viewport; the hidden theme take fetches nothing | 8 | |
| 228 | Code font without ligature tables, split core/extended; WebP lead variants (Wave Lab, Neuron) | **6** | |

Now (run 228, `2887fe1`): `heavy_pages` 0 (first load median 118 KB, max 150 KB; it was 220 and 683), `slow_pages` 0
(LCP median 1.4 s, max 1.7 s), `contrast`/`target`/`small_text`/`engine` 0. The six left are not reachable by an honest
site edit inside this segment:

- `snippet_pages` 4: titles over 60 characters on the home page (76), NATD (65), NATD report (83) and Psychometric
  report (62). They need the owner's wording (same rule as `repo_style_titles`).
- `sentence_pages` 1: a 40-word résumé bullet that mirrors the owner's PDF; change both together or not at all.
- `measure_pages` 1: MapReduce's "Fault tolerance" item measures 43 characters per line because the bar counts the
  parent item and its five nested bullets as one 601-character block; each bullet reads at about 69. This is a
  measuring artefact (the nesting dates from #99). Fix the bar at a segment boundary (skip an item's text that
  belongs to a nested list) rather than flattening the list.

Stretch beyond E4 (not scored yet; promote at a segment boundary once E3 holds): LCP ≤ 1.8 s on the same profile,
first load ≤ 100 KB, SVG chart text at AAA, a reading-level ceiling for ledes, and the judged L3 items below.

Rules for this KPI:
- Raising a bar again, or adding a part, happens only at a segment boundary in its own commit with a fresh baseline
  here; never in the change that improves it, never to rescue a run.
- Do not reach a bar by shrinking or hiding content: no deleting sentences or captions to pass a count, no
  lowering text size elsewhere, no removing a control. A long sentence is split or tightened with its meaning kept;
  a description is shortened by writing a separate, accurate meta description.
- Colour changes keep the brand hue (teal accent, slate ink) and must keep AA everywhere it already holds, including
  forced colours and print. Since run 204 the palette has two teals on purpose: `--accent` (`#0b575f` light,
  `#7cd1d9` dark) for all small text, and `--brand`, the owner's original teal (`#0e6f7a` / `#5cc6d0`), for rules,
  borders, icons and large figures (AAA large text needs 4.5:1, which it meets). Fuchsia `--pop` (`#fe01b1`) marks
  decoration only: bullets, the iteration-history timeline nodes on six technical reports, hovered-link underlines,
  card arrows, the reading bar, the logo. Keep the original teal
  and fuchsia visible; the owner asked for both.

## Quality levels (grade the loop here)

Each level assumes every lower level still holds. Agents pick the **lowest incomplete** level as the grading bar for a session.

| Level | Name | Bar | How to pass a keep | Stop / escalate when |
| --- | --- | --- | --- | --- |
| **L0** | Safety net | `polish_defects=0`, checks pass, `pages_over_budget=0` | Regression only: discard any break | A deliberate design finding is recorded, not gamed away |
| **L1** | Measured Track 1 | `experience_gaps` ≤ 5, all KPI parts at target except owner titles | A keep that lowers a gap, or a guard that prevents a regression | Remaining gaps are only `repo_style_titles` (**current**) |
| **L2** | Craft / Track 2–3 | Judged motion and layout feel finished; weight soft limits hold | Screenshots + checks; log as judged keep when the number is flat | Owner says stop, or residual #122 tasks need a design section |
| **L3** | Owner closure | Titles, motif specificity, OG contact sheet signed off | Owner wording / confirmation only | #118, #120 signoff, #121 titles done |
| **L4** | Roadmap complete | `experience_gaps=0` + all judged indicators at target + three-engine scope recorded | Issue #117 acceptance | Close #126 / #117 with evidence |

**Current grade (15 Dec 2026):** **L1 held; excellence bar reset at segment 27 (134 on 46 pages) and taken to 6 by run 228: E1, E2 and E3 met; E4 waits on the owner's titles and résumé wording and one bar fix.** Measured Track 1 is complete except owner-gated titles. Experiments are now scored on `excellence_gaps` (above), gated by `polish_defects=0` and `experience_gaps ≤ 5`. A judged L2 keep is still allowed at an equal `excellence_gaps`, but no keep may raise it.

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
node scripts/hillclimb/excellence.cjs     # prints METRIC excellence_gaps=... and its parts (about 2.5 minutes)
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

| Part | Baseline | Now (15 Dec 2026) | Target | Closed by |
| --- | ---: | ---: | --- | --- |
| `cards_without_cover` | 0 | 0 | 0 | done (#116); regression guard |
| `repo_style_titles` | 5 | 0 (#205) | 0 | owner-approved titles (#121) applied in #205; now a regression guard |
| `projects_without_own_social_card` | 14 | 0 | 0 | #120 measured (run 73); owner contact-sheet signoff still L3 |
| `projects_without_structured_data` | 0 | 0 | 0 | guard |
| `images_without_size` | 61 | 0 | 0 | #119 |
| `later_images_not_lazy` | 45 | 0 | 0 | #119 |
| `pages_over_budget` | 0 | 0 | 0 | gate; every page type in `page_budgets.py` |
| `charts_without_title` | — | 0 | 0 | guard (#139) |
| `figures_without_alt` | — | 0 | 0 | guard |

The owner approved the five display titles on 18 Dec 2026 and #205 applied them; scripts must still not invent titles. Grade L2+ work with judged
indicators and gates, not with a fake drop in `experience_gaps`.

Secondary numbers (gzip bytes of the heaviest page of each type, plus shared assets), refreshed 15 Dec 2026 after
run 228 (`2887fe1`): `gz_home` 11,366; `gz_projects_index` 25,032; `gz_case_study` 19,670; `gz_technical_report` 21,932;
`gz_appendix` 8,158; `gz_other_page` 8,822; `gz_styles_css` 14,472; `gz_site_js` 7,525.
Limits since 30 Dec 2026: CSS 24,000; JavaScript 10,000. `kpi.py` prints an `INFO heaviest_…` line naming the page behind each
`gz_*` size.

## The museum: `museum_gaps` (lower is better, target 0)

The three scores above load `emergence.html` with the museum closed. Main and #303, which redraws every sky and adds an entrance,
score the same on all of them: `polish_defects` 2, `experience_gaps` 0, `excellence_gaps` 8. `hc.sh museum`
(`scripts/hillclimb/museum.cjs`) opens the museum as a visitor does, goes to every space (the guided hall, the walked hall, each
room, the entrance), and counts the spaces that miss each bar at 375 x 812 and 1280 x 800. Ten parts are summed, so none swamps
another; `museum_*_items` beside each shows progress before a space clears.

| Part | Bar | Why this bar |
| --- | --- | --- |
| `museum_axe_spaces` | 0 WCAG A/AA or best-practice violations | The site's own gate, which never saw the open museum |
| `museum_target_spaces` | 44 x 44 px controls on a phone | The excellence bar |
| `museum_text_spaces` | 14 px words on a phone (monospace 13 px) | The excellence bar |
| `museum_contrast_spaces` | 7:1 (large 4.5:1) against 95% of the pixels really behind the words | The excellence bar reads flat backgrounds, and here the background is a room |
| `museum_dark_spaces` | at most 5% of a picture pure black | Crushed blacks (#302): detail nobody can see |
| `museum_glare_spaces` | at most 1% burnt out to white | Lamps may burn out; floors, skies and façades may not |
| `museum_heavy_spaces` | 2,000 KB from login to standing in the hall; 400 KB to enter a room | 10 s and 2 s on the slow phone network of the excellence bar (1.6 Mbps) |
| `museum_dense_spaces` | 1,000,000 corners and 100 draw calls a frame | Above every space but the garden on 1 January 2027; keeps the next room from being the second |
| `museum_slow_spaces` | a frame costs at most 15 times a fixed drawing timed beside it | Most rooms, the traced water of the wave room included, cost 8 to 11; half as much again is an outlier. Timing beside a yardstick cancels most of the machine, not all of it |
| `museum_error_spaces` | 0 exceptions, console or WebGL errors, failed requests | Guard |

### Baselines (1 January 2027, software WebGL in headless Chromium)

| Part | `main` (`c7c98c6a`) | #303 as opened (`2618e461`) | #303 after its first fixes (`8abeab3e`) |
| --- | ---: | ---: | ---: |
| `museum_axe_spaces` | 0 | 0 | 0 |
| `museum_target_spaces` | 0 | 0 | 0 |
| `museum_text_spaces` | 1 | 16 | 1 |
| `museum_contrast_spaces` | 7 | 8 | 7 |
| `museum_dark_spaces` | 1 | 1 | 1 |
| `museum_glare_spaces` | 0 | 0 | 0 |
| `museum_heavy_spaces` | 0 | 3 | 3 |
| `museum_dense_spaces` | 1 | 1 | 1 |
| `museum_slow_spaces` | 2 | 3 | 3 |
| `museum_error_spaces` | 0 | 0 | 0 |
| **`museum_gaps`** | **12** (15 spaces) | **32** (16 spaces) | **16** (16 spaces) |

With #299 merged, which adds the lower level, both stay where they were: `main` (`8d98f8a6`) **12** over 16 spaces, #303 (`d450c569`, and `47523e0a` after its review) **16** over 17. The
lower level misses no bar.

The first reading paid for itself: #303 had set the ways out at 13 px on phones in every space, put brass words on pale paving, and
downloaded the hall's 393 KB picture twice. Its four gaps over `main` are what it costs: 2,207 KB to the hall (1,733 on `main`),
Twin Orbits 528 KB, Axon Grove 641 KB, and a Tide hall frame at 20 yardsticks (8 on `main`).

Run twice, the same build gave the same count in every part. The frame cost moved by at most 1.0 yardstick between runs.

### Goals

| Milestone | `museum_gaps` | Levers |
| --- | ---: | --- |
| **M1** | ≤ 9 | Nearly full shade where the placard's words begin, in the rooms as at the entrance (contrast, 7 spaces) |
| **M2** | ≤ 5 | Opening: what the hall alone needs (`rotunda.bin` 399 KB, `murals.webp` 225 KB) fetched once a visitor goes in; the entrance's light packed smaller (418 KB). `grove.webp` (641 KB) and Twin Orbits' sky (528 KB) below 400 KB |
| **M3** | ≤ 2 | Tide hall's water and sky, and the hall, under 15 yardsticks; the guided hall's hint at 14 px |
| **M4** | **0** | The garden's planting instanced (corners, draw calls, cost); light in the aquarium's upper water |

### Judged indicators of the museum

A count cannot tell a fine room from a plain one. Judge each space from `hc.sh museum --shots <folder>`, before and after, at both
sizes, arriving and looking up. Give each row 0 to 3: **0** broken or missing, **1** plain or repeats another room, **2** finished,
**3** a visitor would stop and look. Write who judged it and one sentence of what was seen. Do not add the marks to `museum_gaps`.

| Indicator | What a 3 needs | What makes it a 0 |
| --- | --- | --- |
| Sky and horizon | True to its place and hour: real constellations whole and named, depth from near land to far, no seam where the two meet | A cut-off name, a repeated tile, a visible edge or banding |
| Architecture | The language of #302 (arch, column, cornice, inlay) with joints, edges and thickness at arm's length | Gaps between blocks, things that float, a wall with no thickness |
| Materials | Stone, metal, wood and water each told apart without their colour, at the right scale | One texture for everything; grain that swims as the view turns |
| Light | The exhibit is the brightest thing that matters; objects stand on their shadows | Light from nowhere, objects that hover |
| Focus and sightlines | The exhibit, the way on and the way out can be found from the arrival point | Words or a beam across the exhibit |
| Arrival | The step from one space to the next reads as one place | A flash, a jump, an empty frame |

### Keep rules for a museum segment

1. Start with `hc.sh segment "<name>" --metric museum_gaps --gate polish_defects=2 --gate experience_gaps=0 --gate excellence_gaps=8`
   (each gate at its value on `main` that day).
2. Keep a change only if `museum_gaps` and every `museum_*_items` do not rise, and one of them falls or a judged indicator rises by a
   mark with both pictures as evidence. No indicator may fall in any space.
3. Count a `museum_slow_spaces` change only when two runs on an idle machine agree. It is a CPU renderer: check a real phone before
   calling a room fast.
4. Do not meet a bar by taking away: no fewer stars, no dimmer skies, no smaller picture to save bytes that a visitor would miss.
5. A new room joins the count by itself (`ROOMS` in `guestbook-rules.js`). Say in the pull request what it added.

Tried and rejected: a part for "empty" pictures, the share of patches with no texture. It marked the clear skies of #303 worst (47% of
the Lattice's view upward, against 0% for the clouds it replaced), so it would have paid for clouding them over.

## Page transfer budgets

Refreshed 31 December 2026 after #296. Sizes are gzipped HTML
bytes at compression level 9; the shared stylesheet and script are measured separately because every page pays for
them. `tests/python/test_page_budget.py` and `kpi.py` both import `scripts/hillclimb/page_budgets.py`.

| Page type | Heaviest page now | Measured | Budget | Headroom | Pressure |
| --- | --- | ---: | ---: | ---: | --- |
| Home | `index.html` | 13,792 | 16,000 | 14% | ok |
| Projects index | `projects/index.html` | 24,129 | 28,000 | 14% | ok |
| Case study | `projects/rvl-cdip-classifier.html` | 19,867 | 22,000 | 10% | yellow (≥90%) |
| Technical report | `projects/rvl-cdip-classifier/report.html` | 22,864 | 24,000 | 5% | red (≥95%) |
| Appendix | `projects/rvl-cdip-classifier/appendix.html` | 12,278 | 13,000 | 6% | yellow (≥90%) |
| Other page | `about.html` | 12,929 | 15,000 | 14% | ok |
| Shared stylesheet | `styles.css` | 19,220 | 24,000 | 20% | ok |
| Shared script | `assets/js/site.js` | 6,956 | 10,000 | 30% | ok |

Measured on 30 December 2026 at #288. The technical report is 7 bytes from its limit: the next word on it, or in the shared
header, fails the gate until something is cut or the owner raises the limit. On 15 December 2026 the owner asked that the limits fit the content the pages
now have to carry, so three budgets were raised by 2,000 bytes each: projects index 26,000 to 28,000, case study
20,000 to 22,000 and technical report 22,000 to 24,000. The reason is the plain-language standard: every case
study now opens by saying what the project is, labels each headline number with what it measures, and explains
specialist terms where they are used (`tests/python/test_case_study_narrative.py`). That is prose a reader needs,
and at 98% to 99.9% of the old budgets the next explanation would have failed the gate. The 150 KB first-load bar
in `excellence.cjs` still measures first-load transfer against that target (a scored finding, not a failing check), and the 35-word sentence bar is unchanged, because short
sentences serve the same reader.

On 30 December 2026 (#283) the owner asked for more room in the shared files, used efficiently. The stylesheet went from
20,000 to 24,000 and the script from 9,000 to 10,000. Both are now minified by the esbuild that Quarto ships, which took
the script from 8,732 to 6,956. The limits come from the 150 KB first load: the heaviest page outside the museum took
141 KB, and filling both budgets adds 8.6 KB. The museum page was already over at 151 KB on `main` (152 KB on the branch).
#288 brought it to 141.8 KB, from 149.4 measured the same way.

The case-study budget was raised from 19,000 to 19,500 on 19 November 2026 because the Track 2 theme cross-fade
script lands on every page and MapReduce was already within 20 bytes of the old ceiling. Phone-width chart
drawings (25 November 2026) put that page at 19,711, so the budget is 20,000. The second drawing is the phone
chart itself, not decorative CSS. Raising a budget is a deliberate decision that belongs in the pull request,
with the reason and the new measurement. Do not trim meaningful content only to pass the gate. Prefer cutting
decorative CSS/JS before raising budgets again.

## Judged indicators (a person or a reviewing agent scores these; a script cannot)

These are the **L2 / L3 scoreboard** while `experience_gaps` sits at 5.

| Indicator | Now (15 Dec 2026) | Target | How it is scored |
| --- | --- | --- | --- |
| Motifs that pass the specificity test | 8 of the 14 judged on 20 Nov, not yet owner-confirmed; 17 covers now, the 3 added since not yet judged | 14 of 14, owner confirmed | Test in #118: cover the title; the drawing must fit only its project |
| Case studies of visual projects that lead with a real screenshot | **2 of 2** (#148) | 2 of 2 | #119; real captures only — **measured done** |
| Motion scale + chart draw-in + theme cross-fade + page transitions + stat count-up + motif life (17 of 17) + matrix test | Runs 74–86; 208–214 (the latter merged in #181); the two covers added 15 Dec carry motif life (grow, pulse) | Spec items + browser proof | #122; open: the hero drift is no longer on the page (its tokens are unused), owner call |
| Aesthetic hardening (spacing, phone chrome, print leftovers) | Runs 80–86 kept with evidence | No obvious slips at 375/1280 light+dark | Judged; screenshots required |
| Browsers checked | Chromium suite; targeted Firefox/WebKit chart and video cases | Chromium, Firefox, WebKit with scope recorded | #125; real devices remain unverified |

Do not turn a judged indicator into a number by guessing. Record who judged it and attach the screenshot.
Do not tick #122 complete until its unchecked tasks and the motion matrix test land.

## Rules for the loop

1. One small change per experiment. Measure before and after with the commands above.
2. In an excellence segment (from 1 December 2026): keep a change only if the gates hold (`polish_defects=0`, `experience_gaps ≤ 5`, checks pass), **`excellence_gaps` does not rise and no part's `*_items` rises** (one exception: owner-requested new content may add items to a part its page already fails because of a site-wide cause, such as new paragraphs at the current column width; say so in the ASI), and either `excellence_gaps` falls, or a part's `*_items` falls at an equal `excellence_gaps` (progress inside a part), or the change is a judged L2 keep under rule 3. In an `experience_gaps` segment the rule below still applies.
2a. Keep a change only if all gates hold, **`experience_gaps` does not rise** (L2 inherits L1: once the floor is ≤ 5, a keep may not push it above 5), **and** one of: `experience_gaps` falls; a judged indicator improves with evidence at an equal score; a residual roadmap task closes with evidence; or a clear regression risk is removed (guard/hardening) without making the look worse.
3. At L1 complete / L2 active, a flat `experience_gaps` is expected. Log design keeps as judged changes with screenshots (design-spec rule 8). The ledger may still show metric 5; that is not a reason to discard a good craft keep. **This file governs** equal-score judged keeps; `.claude/skills/portfolio-hillclimb/SKILL.md` defers here when the two conflict.
4. Do not game a metric: no hidden images to satisfy a count, no fake sizes, no title changes without the owner's wording.
5. Report `experience_gaps` after each render. Since the experience-scored tooling landed (#126), `autoresearch.sh` also prints the KPI metrics and the ledger can score `experience_gaps` directly: start such a segment with `hc.sh segment "<name>" --metric experience_gaps --gate polish_defects=0`. Never edit the audit, the checks or `kpi.py` to rescue a result.
6. Prefer weight-neutral or weight-negative CSS when projects index or MapReduce are in the red band.

## How to raise each metric

Measured after run 73 + KPI expansion + design stack through run 86, and again at the segment 27 baseline
(15 December 2026): `experience_gaps` = **5**. The remaining gaps are
repository-style display titles (#121). Chart-title and figure-alt guards are at 0; keep them there. Re-run
`kpi.py` before starting; these counts drift as the portfolio grows.

### 1. `repo_style_titles` (0 since #205): owner titles approved 18 Dec 2026

- On 18 Dec 2026 the owner approved professional spacing for the five repository-named projects: Digital Mailroom,
  Mailroom ML, RVL-CDIP Classifier (RVL-CDIP is the dataset's own name), Mailroom Corpus EDA and MapReduce Reloaded.
- Repository names stay in links, code, clone commands and the résumé, which mirrors the owner's committed PDF
  (`assets/Jack_Burleson_Resume.pdf`). Renaming them there needs a new PDF from the owner first.
- Keep the count at 0: a new project gets a spaced display title, not its repository name.

### 2. Page-weight headroom (gate; pressure bands above)

| Number | 10 Nov | 19 Nov evening | 20 Nov design | 25 Nov phone-fit | 15 Dec seg. 27 | 15 Dec run 228 | Limit | Note |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `gz_projects_index` | 23,702 | 24,670 | 24,968 | 24,305 | 25,041 | 25,032 | 28,000 | Now 25,397 after the plain-language sweep; limit raised from 26,000 |
| `gz_case_study` | 16,028 | 19,008 | 19,255 | 19,711 | 19,744 | 19,670 | 22,000 | Now 19,733; limit raised from 20,000 |
| `gz_technical_report` | — | — | — | 19,143 | 21,918 | 21,932 | 24,000 | Now 21,981; limit raised from 22,000 |
| `gz_home` | 14,127 | 14,816 | 15,103 | 14,296 | 11,374 | 11,366 | 16,000 | Ok |
| `gz_styles_css` | 14,935 | 15,653 | 17,850 | 18,673 | 14,269 | 14,472 | 20,000 | Ok |
| `gz_site_js` | 5,683 | 6,643 | 7,199 | 7,946 | 7,379 | 7,525 | 9,000 | Ok |

### 3. `#120` social cards (measured closed; owner signoff open — L3)

- Run 73 wrote `assets/og/<slug>.png` from cover motifs via `scripts/build/make-og.py` and set absolute `image:` URLs.
- `projects_without_own_social_card=0`. Keep regenerating after #118 motif redraws; owner contact-sheet signoff remains.

### 4. Track 2 residual (#122) — L2

Runs 208–211 (9 December 2026) shipped the remaining code tasks: stat count-up (final value in the HTML, real
value in a clipped span while counting), cross-document view transitions (out-then-in fade, steady sticky
header, a card title that moves into its case-study heading), one motif ride (Wave Laboratory ship, for owner
approval) and `test_motion_is_off_under_reduced_motion_print_and_forced_colours` with a control. The matrix test
found forced colours still ran transitions; run 211 turned them off. The owner approved the ride; runs 212–214
(10 December) gave all 15 covers motif life with per-card browser proof. Still open: the hero drift named in the
issue is not on the current home page (owner call).

## Metrics worth adding next

`experience_gaps` already includes chart-title and figure-alt guards and full-site page budgets. Each new candidate
needs a separate, reviewed change to `kpi.py` (or a test), a fresh baseline recorded here, and a target. Never add
one in the same pull request that improves it. Prefer candidates that score **L2** work the ledger currently
flattens to `5 → 5`.

| Candidate | Why | How to count |
| --- | --- | --- |
| `motion_matrix_gaps` | Track 2 “done when” is now a browser test (run 211); a count is only needed if new motion lands | Count of #122 checklist items without a passing browser assertion (reduced motion / print / forced colours) |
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
   and type and colour sprawl. Each run appends one record to `autoresearch.probes.jsonl`, marked `full` (no
   `--pages`), with its page `inventory` and probe `version`; a record with capture `errors` is kept for diagnosis
   but never ranked. Records from before inventories were kept are never compared for growth or promotion;
   history restarts with the first full-site capture that has one.
2. **The prioritizer** (`hc.sh next`, `scripts/hillclimb/priorities.py`) keeps a Beta posterior of "an experiment
   here is kept" for each area (weight, focus, touch, alignment, readability, type, colour, motion, audit,
   experience, content), with an empirical-Bayes prior from every ledger run that classifies into an area. It sizes each area's need from the
   newest full, error-free probe record (log-scaled; a signal that grew since the last record over the same pages
   and probe version counts 1.5×), page weight against the
   budgets above, polish findings, open experience gaps that are not owner-blocked, and open backlog items tagged
   `#area/<name>` in `autoresearch.ideas.md` (judged findings from screenshot reviews). Thompson sampling gives
   each area's chance of being the best next bet, `P(best)`. Areas that keep failing cool off; areas that were
   never tried keep a wide posterior and win their share of near-ties.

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

Re-probed on 2026-12-15 at the segment 27 baseline (`75c66f7`, 46 pages): `measure=0`, `focus_unseen=0`,
`row_misalign=0`, `layout_shift=0`, `centered_prose=0`, `tap_near_miss=4` (the résumé contact chips, 28 px tall),
`cover_empty=12` (single-card rows on the projects index at 1280 px), `type_sprawl=3` (waived up to 3). `hc.sh next`
ranks weight first (P(best) 100%): projects index 96%, case study 99% and technical report 100% of budget.

Re-probed after run 228 (`2887fe1`): the same except `tap_near_miss=0` (run 216 made the résumé chips 44 px).
`cover_empty=12` and `type_sprawl=3` are unchanged; `hc.sh next` still ranks weight first, now for the gzip budgets
in the red band rather than first load.

## Making the loop score experience (#126)

Landed 2026-11-12 in the experience-ledger tooling PR:

1. The primary metric name comes from the segment config; `polish_defects` is only the default (`scripts/hillclimb/ledger.py`).
2. `autoresearch.sh` runs `kpi.py` after the polish audit and prints both sets of `METRIC` lines.
3. Start the segment with `hc.sh segment "<name>" --metric experience_gaps --gate polish_defects=0`, then log the baseline on the same commit with `hc.sh baseline`. A run whose gate fails cannot be logged as keep.
4. Regression tests live in `tests/python/test_ledger.py`.

While `experience_gaps` is stuck at 5, keep using that segment for the polish gate, but grade session success by
**level L2/L3 criteria**, not by expecting the ledger best to beat run 73’s metric of 5.

## Success points

- **Excellence bar (reset 15 December 2026, segment 27):** E1 (`excellence_gaps` ≤ 100), E2 (≤ 60), E3 (≤ 20), E4 (0). Baseline 134 on 46 pages (run 215). E1 met at run 217 (99), E2 at run 219 (58), E3 at run 222 (20); 6 after run 228. The first bar's baseline was 214 on 1 December 2026 (44 pages).

- **L1 / Track 1 measured complete:** `experience_gaps` ≤ 5 (only the title decision left) and both lead screenshots in place. **Met** (run 73 + #148).
- **L2 / craft bar:** residual #122 motion items and aesthetic hardening land with evidence; weight stays out of red where possible. **In progress** (design stack runs 74–86).
- **L3 / owner closure:** #121 titles, #118 motif confirmation, #120 OG contact-sheet signoff.
- **L4 / roadmap complete:** `experience_gaps` = 0, all judged indicators at target, all gates green with three-browser scope recorded.
