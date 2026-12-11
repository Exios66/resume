# Autoresearch: polish the portfolio site

## Objective
Hill-climb toward a fully polished, professional, beautiful portfolio that builds on the existing design
(Newsreader/Inter/JetBrains Mono, teal accent, light/dark themes, cards, inline SVG charts and diagrams).
Fix what visitors, keyboard users and screen-reader users actually meet; never trade looks for a lower count.

## Metrics
- **Primary:** `polish_defects` (weighted defect points, lower is better), from `autoresearch.audit.cjs` on a fresh render.
  - axe-core violations x impact (critical 10, serious 5, moderate 2, minor 1), 375/414/768/1280 px, light and dark
  - layout: page overflow 20; crushed or clipped table cells 2 each (320 and 375 px); tables wider than the screen 1;
    tap targets < 24 px 1; unique text < 12 px 1 (375 px); invisible focusable controls 5 (per combo)
  - structure: heading skips 2, pages without exactly one h1 2
  - errors: console, network, broken images 10 each
  - lint: no 404 page 10; résumé "Portfolio" text 3; résumé lacks GitHub profile 3; search titles repeat site name 3;
    `mailroom-ml` spelling 1; "Open to Relocation" 1
- **Secondary:** axe_points, layout_points, error_points, structure_points, lint_points, pages, css_kb, audit_s, render_s

## How to run
`bash autoresearch.sh > run.log 2>&1` (renders with Quarto 1.10.19 at /opt/quarto, ~70 s); breakdown in `audit.details.json`.
Checks: `bash autoresearch.checks.sh` (Lua via bundled pandoc, Node, pytest + Chromium; ~70 s).

## Files in scope
`styles.css`, `assets/js/site.js`, `scripts/*.lua`, `scripts/post-render.py`, `partials/**`, `_quarto.yml`, every `.qmd`,
new `404.qmd`, `docs/` (rendered output only, always via `quarto render`), `assets/Jack_Burleson_Resume.pdf`
(regenerate with `scripts/make-resume-pdf.py` whenever `resume.qmd` changes), tests that encode the exact content changed.

## Off limits
`autoresearch.checks.sh` is fixed. `autoresearch.sh` and `autoresearch.audit.cjs` are fixed within each segment; audit extensions require a separate commit and a new baseline. Never hand-edit `docs/`.
Project numbers and claims (must match source repos). Removing or hiding content to dodge a check.

## Constraints and anti-cheating rules
- All checks pass. Do not delete or weaken a test; update a test only when it pins the exact text being changed on purpose.
- Visual review of screenshots for every kept change (SHOT_DIR=... node autoresearch.audit.cjs). A lower count that looks worse is a discard.
- No `display:none`/`aria-hidden` tricks to hide defects; no shrinking content to avoid overflow checks.
- Commit sources + rendered `docs/` together per experiment; restore `docs/sitemap.xml` churn on discards via revert.
- Current branch: `t3/portfolio-search-discovery`; PR #108 stacked on #107. Never work on main.

## Segments
- 0: original audit (served at /docs/). 1: audit serves docs/ at /resume/ like GitHub Pages.
- 2: adds typography (separator that starts a line 2, ends a line 1; heading ending on a one-word line 1, at 375 and 1280 light);
  stretched card links measured by the overlay box; table-cell lines counted from text nodes, not padded code boxes.
- 3: characters clipped by an overflow ancestor are not counted (they are not seen).
- 4: mobile checks (crushed cells, table overflow, tap targets, small text) also run at 375 px dark.
- 5: 414 and 768 px coverage in both themes.
- 6: SVG label size measured after viewBox scaling (one point per undersized figure and viewport/theme).

## What's been tried
| # | Seg | Description | polish_defects | Status |
|---|---|---|---|---|
| 0 | 0 | Baseline (620 axe scrollable-region-focusable, 280 invisible copy buttons, 152 table issues) | 1282 | keep |
| 1 | 0 | Visible text-labelled code copy button | 988 | keep |
| 2 | 0 | Keyboard access (tabindex/role/label) for scrolling tables, code blocks, diagrams | 368 | keep |
| 3 | 0 | Inline code pre-wrap + overflow-wrap anywhere | 657 | discard |
| 4 | 0 | Inline code pre-wrap + break-word | 388 | discard |
| 5 | 0 | Stack text-heavy tables into labelled rows on phones | 311 | keep |
| 6 | 0 | Column-aware table classification; stacked figures label-left value-right | 291 | keep |
| 7 | 0 | Résumé contact shows addresses, adds GitHub, Mailroom-ML spelling, PDF regenerated | 283 | keep |
| 8 | 0 | Custom 404 page (scored badly only because audit served /docs/) | 1105 | discard |
| 9 | 1 | Segment 1 baseline | 283 | keep |
| 10 | 1 | Custom 404 page with site chrome and ways back | 274 | keep |
| 11 | 1 | Search results drop the repeated site name | 271 | keep |
| 12 | 1 | 24 px tap targets: site title, back links | 193 | keep |
| 13 | 1 | Labels and caption code at 12 px minimum; project pager stacks under 480 px | 101 | keep |
| 14 | 1 | Tighter number grids on phones | 87 | keep |
| 15 | 1 | Psychometric band row split into three rows (metric-blind, still worth doing) | 87 | discard |
| 16 | 1 | Tables whose cells hold links now stack (table filter moved to post-render) | 85 | keep |
| 17 | 1 | Hyphenate grid headers on phones | 97 | discard |
| 18 | 2 | Segment 2 baseline | 63 | keep |
| 19 | 2 | Separator splitting (scored badly: audit counted clipped separators) | 162 | discard |
| 20 | 3 | Segment 3 baseline | 63 | keep |
| 21 | 3 | Separators never start or end a wrapped label | 42 | keep |
| 22 | 3 | Balanced heading lines (text-wrap: balance on h1-h3) | 22 | keep |
| 23 | 3 | Baseline on this machine (Quarto 1.10.19, LC_ALL=C) | 22 | keep |
| 24 | 3 | <wbr> after separators in long inline code inside table cells | 20 | keep |
| 25 | 3 | min-width 12ch for first table column on phones | 29 | discard |
| 26 | 3 | Second tightening notch for number grids at 480 px | 20 | discard |
| 27 | 3 | Stack classifier prose threshold 60 -> 45 characters | 19 | keep |
| 28 | 3 | Sticky first column with scroll edge on phone number grids (metric-blind) | 19 | keep |
| 29 | 3 | Stack 4+-column grids whose first column holds a 20+ char row label | 9 | keep |
| 30 | 3 | Scope tabular-nums to numeric cells (metric-blind) | 9 | keep |
| 31 | 3 | Stack grids with 16+ char row labels | 7 | keep |
| 32 | 3 | Low vs high AUC header text | 5 | keep |
| 33 | 3 | Split band shares into one row per band (metric-blind) | 5 | keep |
| 34 | 3 | rvl-cdip appendix v0 cell names its slice (metric-blind) | 5 | keep |
| 35 | 3 | Label prose row headings in stacked tables (metric-blind) | 5 | keep |
| 36 | 3 | Run-comparison header names the subclass condition in prose | 5 | discard |
| 37 | 3 | Compact phone header nav (metric-blind) | 5 | keep |
| 38 | 3 | Remove duplicate back link on report and appendix pages (metric-blind) | 5 | keep |
| 39 | 4 | Baseline: tap targets, small text, crushed cells and table overflow now checked at 375 px dark | 6 | keep |
| 40 | 4 | Stack grids of at most two rows and four or more columns | 3 | keep |
| 41 | 4 | Trim horizontal grid padding at 480 px | 3 | discard |
| 42 | 4 | Stack grids with 12+ char row labels | 2 | keep |
| 43 | 4 | Stack five-plus-column grids with three or more rows | 1 | keep |

## Remaining at 1 point
- Heading widow: 1 ("Graduate research, UW–Madison" at 375 px; UW–Madison is one unit, acceptable). Layout defects are zero (no page overflow, no wide tables, no crushed or clipped cells, no tiny text, no small tap targets in light or dark).

## Remaining at 5 points (superseded: segment 4 landed 0 layout points, see "Remaining at 1 point")
- Tables wider than the screen: 4 findings at the close of segment 3 (AUC band table at 320; mailroom-ml cohort table at 320 and 375; mailroom-ml report run comparison at 320). All have been stacked in segment 4.

## Environment notes from this resume
- This machine's Quarto is 1.9.38; the site was built with 1.10.19. `QUARTO=$PWD/.autoresearch-tools/bin/quarto` points at a locally downloaded 1.10.19.
- This machine's `LANG=C.UTF-8` changed Lua pattern byte semantics (pandoc's embedded Lua treats UTF-8 lead bytes as `%a`), failing `tests/test_charts.lua`'s "4×" formatting and differing from the committed docs. Run the loop with `LC_ALL=C`.

## Remaining at 22 points
- Tables wider than the screen: 13 (see "Remaining at 19 points" above). They scroll and are keyboard reachable.
- Crushed table cells: 4 cells (8 pts), long code paths and model names in narrow columns.
- Heading widow: 1 ("Graduate research, UW–Madison" at 375 px; UW–Madison is one unit, acceptable).

## Learnings
- This machine's default `LANG=C.UTF-8` made pandoc's embedded Lua treat UTF-8 lead bytes as `%a` in patterns
  ("×" matched, `fmt(4, "×")` rendered "4 ×"); `LC_ALL=C` restores byte-based semantics everywhere.
- Inter's `tnum` widens the hyphen ("x-x" 21.7px -> 25.1px measured in the browser), so table-wide
  `font-variant-numeric: tabular-nums` put gaps into labels like DeepSeek-R1-Distill-Llama-8B; it now applies
  to right-aligned cells and .num cells only.
- A stacking classifier works best from three signals: a prose column of 45+ chars, a row label of 16+ chars
  in a 4+-column grid, and plain wordiness; each converted real crush/wide findings.
- `position: sticky` on the first column of phone grids plus a scroll-only edge (`site.js` data-scrolls)
  makes wide number grids readable without gaming the audit.
- The site's browser test pins 44 px nav touch targets; shrink headings only in width, not height.
- Stacked rows whose first cell is a full claim (40+ chars) need their column label displayed
  (tables.lua data-prose-rows, CSS in the 720 px block).
- Quarto base CSS sets `code { white-space: pre }` and relaxes it only for `p code`/`dd code`; table-cell code can't wrap.
- Quarto's copy button needs Bootstrap Icons, which `theme: none` never loads, so it renders 12x2 px.
- `quarto render` rewrites every `lastmod` in `docs/sitemap.xml`; that churn is expected (restore it on discards).
- Quarto's project link resolver rebuilds any table whose cells hold a link and drops attributes a filter added; table
  stacking therefore runs in `scripts/tables.lua` registered `at: post-render`.
- Lua patterns are byte-based: compare multi-byte prefixes (≥ ≤ − ≈ ±) as whole strings.
- `content: attr(data-label) / ""` keeps stacked-table labels from being read twice by screen readers.
- Tests that match `class="kicker"` exactly break when a filter adds classes; match by class membership.
- Hyphenating headers or wrapping inline code anywhere both made layout worse.

## Segment 5 completed
Baseline run 44: 24 points at 414/768 added coverage. Hypothesis: extending only prose-table stacking to 800px removes the 10 crushed tablet cells while preserving desktop grids.

Run 45 kept: 24 → 4; ten crushed tablet cells removed. Run 46 kept: 4 → 2; separating the undergraduate credential from its concentration and GPA removed two orphan separators at 414 px. Facts unchanged; résumé PDF regenerated.

Run 46 kept: 4 → 2. Segment 5 closes with zero layout/axe/error/structure/lint/separator points; two heading widows remain.

## Segment 6: visualization legibility
Add one point per chart/diagram per audited viewport/theme with text rendered below 12px (0.05px tolerance). Measure font size through the SVG screen transform, including scrollable offscreen labels. Baseline before changing any site CSS. Browser confirmed NATD ticks render at 9.75px on a 375px phone; current HTML-only tiny-text check skips SVG.

Segment 6 baseline run 47: 174 points (172 small-SVG figure findings, two heading widows). Run 48 hypothesis: preserve the 640px chart and 800px diagram coordinate widths rather than downscaling text; contain horizontal scrolling, keep captions visible, extend chart scroll guidance through tablet widths and remove minimum widths in print. Prototype confirms 9.75px → 12px phone chart ticks without page overflow.

Run 48 refinement before decision: initial label-size fix scored 2 but screenshots showed cropped desktop diagrams and hidden positive bars on phones. Correctness also caught the initial focused mark tooltip being out of view. Expand diagram width within desktop paper margins, retain print margins, and size bar-label gutters to short category names so the positive zero line stays visible. The Lua collision assertion now checks against the intentionally changed category-label coordinate rather than a fixed 190px gutter. Rebenchmark and rerun all checks on amended commit.

## PR progress evidence policy
For every candidate that proceeds, update its leg PR (#107 through run 52; #108 from run 53) with actual reviewed screenshots, the fixed segment's before/after metrics and findings delta, checks on the experiment commit, and why the candidate was kept. Store review images under `.autoresearch/screenshots/`, outside `docs/`, and embed durable raw image URLs. Include refinements and any failed checks honestly; never advance a candidate on score alone.

Run 48 kept: 174 → 2 after refinement, full checks and reviewed screenshots. Run 49 hypothesis: a 320px minimum for Writing cards (rather than 300px) gives long essay titles and summaries a full tablet row, preserving two columns on desktop and removing the 768px heading widow. Scope only the Writing index. This batch targets four kept candidates, then snapshots the backlog for the next iterations.


## Current hand-off: runs 44–49
Four kept candidates completed this batch. PR #107 includes actual screenshots, metrics, validation and reasons each proceeded. Durable images are in `.autoresearch/screenshots/`; the exact verification commands and limits are in `.autoresearch/records/verification-2026-11-08.md`.

| Run | Segment | Candidate | Score | Decision |
|---|---|---|---|---|
| 44 | 5 | 414/768 coverage baseline | 24 | baseline keep |
| 45 | 5 | Tablet prose tables | 4 | keep |
| 46 | 5 | Undergraduate education structure | 2 | keep |
| 47 | 6 | Rendered SVG legibility baseline | 174 | baseline keep |
| 48 | 6 | Readable charts/diagrams, adaptive bar-label gutters | 2 | keep after refinement |
| 49 | 6 | Writing cards give titles and summaries tablet room | 1 | keep |

Final gate on experiment 29a03e3: 197 passed, 2 deselected, 611 subtests passed in 44.50s. All 43 pages audited; axe/layout/error/structure/lint/separator points are zero. Only the accepted research heading widow at 375 light remains (UW–Madison is an indivisible name). Initial run-48 tooltip failure was fixed and checked before keeping; no other discarded candidates in this batch. Segment scores are comparable only within a segment.

Next: SVG contrast, then report contents alignment, Projects category chips and page-type search labels. These need new fixed evaluations before metric-blind features can proceed. No live merge/deploy, other engines, real devices, screen readers or external destinations checked. Resume from the saved backlog on the existing branch.


## Review remediation after run 49
Confirmed PR #107 review findings are patched: pinned/synchronized bootstrap, both Chromium clients verified, platform/extraction and locale handling, unique code IDs, excluded local tooling from published output, corrected ledger summary/evidence links/backlog, and clarified the RVL result scope. No benchmark/check rules were weakened or changed. This is review remediation rather than a new score-seeking experiment; polish_defects remains 1. Full gate: 220 passed, 2 deselected, 611 subtests passed (100.63s). Dev-root and /resume/ deployment cases now run in the suite at 375/768/1280, both themes. Four reviewed screenshots and the exact validation record are archived in .autoresearch/. Native Linux execution and live deployment remain open.

## Segment 7: report navigation
Two-candidate batch. Extend the audit before editing the site: one point per visible report contents whose column starts differ by more than 2 CSS px, and one point per contents with any link below a 44×44 CSS px touch area at phone/tablet widths (<=768). Navigation is distinct from inline prose; project nav already uses 44px. Existing buckets stay unchanged. Baseline source is 9d22cf5. Hypothesis 1: a responsive grid aligns columns and keeps DOM reading order row-by-row. Hypothesis 2: full-cell links provide accessible touch areas and clearer focus/hover feedback. Projects chip styling deferred: measured row gap is already 4px. Do not invent a spacing defect.

## Segment 7 completed: runs 50–52
Baseline run 50 at e42480d: 211 = 84 column-alignment + 126 contents touch-target findings + one accepted heading widow. Run 51 source commit 070351d, keep/gate commit a668ed9: 127, all 84 alignment findings removed. The intervening a668ed9 commit only adds the research plan; evidence records the provenance explicitly. Run 52 at 7412851: 1, all 126 touch-target findings removed. No added findings for either candidate. Compare only within segment 7.

Both candidates passed 220 tests, 2 deselected, 611 subtests; run 51 95.70s and run 52 76.46s. Reviewed six captures per candidate at 375/768/1280 in both themes plus the run-52 phone keyboard-focus capture, and two baseline captures. Contents navigation keeps all text, destinations and report claims. Browser verified alignment, 44px targets, focus/Tab/Enter, padded-edge pointer activation and target positioning. The phone contents panel grows to 451.20px for reliable touch targets; screenshots judged readable.

Two-candidate iteration budget complete. See project-improvement-plan.md in the committed snapshot for eight prioritized follow-on hypotheses, required evaluations and prose constraints. Next: structure a report opening around finding/evidence/constraint with all run/split limitations preserved; then project artifact labels and search page-type labels. SVG contrast and platform/deployment checks remain open. No audit/check definitions changed after the segment baseline. No candidate discarded; one baseline screenshot attempt during rendering timed out and was rerun successfully after rendering.

## Leg 2 / segment 8: search discovery
Stacked branch t3/portfolio-search-discovery starts at PR107 review-closeout 2425775. New PR targets t3/resume-auto-research-loops, not main, so its diff contains only this leg. Two candidates: destination-type badges and a page-type filter with shareable URLs. New audit committed before site edits: load real calibration results at every non-layout-only viewport/theme; one point per result missing a visible correct destination-type label; one point per unavailable/incorrect filter behavior. Filter must preserve the query, return exactly the matching subset for case studies/reports/appendices and restore all results. Existing axe/layout/content checks apply to populated search. Check definitions remain fixed.

## Leg 2 complete: runs 53–55 / PR108
PR107 review closeout: all 16 inline threads resolved, no pending assignments; earlier duplicate-run nitpick already fixed. Commit 2425775 strengthens the appendix navigation assertion, 3 targeted tests passed. New branch starts at that exact parent and PR108 targets its branch, not main.

Segment 8 baseline 53 at fda83d9: 100 (88 missing-type-label points, 8 filter points, 3 snippet separator points, accepted research widow). Run 54 fbfef77 kept: 100 → 12; route-derived destination badges, unchanged 11 calibration matches and relevance; full gate 220 passed, 2 deselected, 611 subtests, 137.16s. Run 55 b1e51e7 kept: 12 → 4; native page-type filter, exact subsets/restoration, URL state, empty/error/delayed/no-JavaScript behavior; full gate 225 passed, 2 deselected, 611 subtests, 74.77s. Audit fixed throughout; tests add assertions for intentionally introduced labels/controls.

Two baseline screenshots, six run-54 screenshots and ten run-55 screenshots were opened and reviewed. Extra phone form height accepted for a labelled 46px native control. Arrow/Enter selection was not established by collaborative preview; Tab focus and native selection via the select tool were verified. Targeted tests first hit a noscript-wrapper matcher limitation; paragraph assertion corrected, then six targeted tests passed. No product candidate discarded.

Two-candidate batch complete; next: informative search snippets and separator wrapping (3 newly exposed baseline points), then report finding/evidence/constraint openings, project artifact labels and chart-to-table navigation. Final score 4; all axe/layout/error/structure/lint points zero, with typography only. Native Linux/other engines/real devices/screen readers/live deployment remain unchecked. Current main→PR107→PR108 merge-tree simulation is conflict-free and matches the candidate tree. No actual merge/deploy performed.

Pre-publication correction: source review after run 55 found a print cascade regression (the screen grid rule overrode the earlier form hide rule). Added assertion failed as expected, then fixed in 3eed785 by scoping display:grid to screen media. Fresh render/audit stays 4; full gate on 3eed785 passes 225 tests, 2 deselected, 611 subtests in 77.00s. Three renewed screenshots opened, including actual print media showing the form hidden. Original keep history retained; this is a correctness repair, not a new metric-blind experiment.

## Segment 9: numbered research citations
User requests inline citations and footnote numbers with clear source access and unobstructed reading. Start with NATD's 17 already documented scholarly references, preserving all source URLs, bibliographic text and verification caveats. Shared native Quarto footnotes and site styling support later adoption elsewhere. New fixed criterion before site edits: each of the 17 literature citations must have a visible number, a resolving source note with external source link and return path to its reference. Baseline before converting parenthetical author links. No external source re-verification claimed; this is a formatting/navigation change. One candidate in this batch.

Segment 9 baseline run 56 scored 140 and passed 225 tests/611 subtests, but pre-experiment browser inspection found the literature selector assumed a section container: this site flattens section headings to H2. No product candidate was applied. Correct the audit scope to the report .page in a separate commit and start segment 10 before any UI change. Baseline screenshot attempts with the same bad descendant selector timed out; rerun with the actual H3 ID. Preserve the original baseline record.

## Segment 10 completed: runs 58-59
The committed citation candidate regressed three measured surfaces (64 invisible focusable footnote-ref links, an axe region over the template-level footnotes section, snippet separators). Repaired inside the same idea and the run commit:
- styles.css gives a.footnote-ref 3 px inline padding, so every superscript number is a real clickable box.
- scripts/post-render.py seats the end-of-document footnotes section inside <main> before the footer (Pandoc writes footnotes after the body; a unit test pins the behaviour). The pivot was discovering the footnotes block does not exist in the pandoc AST at filter time (Quarto/HTML template emits it after $body$), so it cannot be moved from an AST filter.
- scripts/post-render.py normalises the flattened search-index body's label separators to semicolons (unit test added), so a snippet wrap can no longer open or close a line with a separator; page markup keeps its dots.
- tests/test_natd.py's reference pin now reads the two links the citation work adds (source + return arrow); said in the log.
Runs 58-59 kept: 140 -> 1 (run-58: citations with repaired seams), then 1 -> 0 (run-59: research.qmd heading 'Graduate research at UW–Madison' — the comma phrasing forced text-wrap: balance into a 2+1 split ending on the single token UW–MADISON; the two-token final line clears the widow check). Full gate after each keep; run-58 233 passed, 2 deselected, 611 subtests in 132.76 s; run-59 233 passed in 108.10 s. Screenshots at 375/414/1280 reviewed (citations, source notes, live search results, the balanced heading).
polish_defects is 0 for the first time: every bucket zero on the audit's full viewport/theme coverage (320/375/414/768/1280).

## PR108 merge preparation
PR107 was already merged into main at f981b6c. Handoff branch reconciliation: remote child still held superseded 6c749ed; its validated amendment 8145ba7 and subsequent zero-score work were local and had mistakenly been pushed to the former parent branch. Recorded the superseded child ancestry while preserving the validated tree, merged current origin/main, and retargeted PR108 to main. Code tree is unchanged from 8435743. Full gate on reconciled 6e90bf7: 233 passed, 2 deselected, 611 subtests in 79.68s; fresh render/audit 0 across 43 pages, all buckets zero (48.3s audit, 20s render). No unresolved threads, requested reviewers or change-request reviews at final review read. No valid review is dismissed without fixing it.

Ten new actual screenshots cover citation prose and Research at 375/1280 in both themes plus phone-light/desktop-dark source notes. All opened and checked for private data. Archived prior run58/59 captures too; run-59-widow-375-light is the BEFORE heading, not the kept outcome. No native Linux, other engines, real devices, screen readers or live CDN verification claimed.

## Segment 11: print reading surfaces
PR108 merged into main at 8d430f2 after reconciled validation, 233 tests/611 subtests and fresh audit 0. New branch t3/portfolio-print-reading starts at that merge. One-candidate budget: keep screen navigation out of printed reading surfaces. Fixed criterion committed before CSS edits: at 1280 light CSS print media, one point per visible screen-navigation container on each of 43 pages; a hidden primary h1 adds one point. Check header/footer, project tabs/contents/pager, search form/suggestions/status/results. Keep main content, citations, source notes and figures. This does not evaluate PDF pagination, printer dialogs or real paper. Hypothesis: later display:flex rules override earlier print-hide selectors; a final print-specific navigation rule restores the intended paper view without changing screen interaction.

Segment11 baseline run60: 38, 233 tests/611 subtests passed, but print title criterion falsely counted Home and Resume because it only selected native h1, whereas both valid level-one headings are divs with role=heading/aria-level=1. Before any product edit, correct selector in its own audit commit and start segment12; real navigation baseline is 36. Initial baseline retained; do not claim those two semantic false positives were site defects. Captured eight actual before print states, confirming pager/suggestions visible and semantic title visible.

## Segment 12 complete: print navigation / PR109
Corrected semantic-heading audit committed before the candidate; baseline run61 at d3305c3: 36, 233 passed/611 subtests (75.10s). Run62 at ab26129: 0, 233 passed, 2 deselected, 611 subtests (78.44s). One CSS selector restores print hiding of project pagers and search suggestions after later flex declarations. All 36 findings removed, none added; all 43 primary titles remain visible. Eight before and eight after print-media captures opened at 375/1280 with light/dark preferences, checked for private data; screen pager navigation and suggestion search exercised in the collaborative browser. No audit/check changes after baseline, no discarded product candidate. The one-candidate budget is complete.

PR108 merged into main as 8d430f2; its deployed home, filtered search, citation/return navigation, research heading, theme persistence, PDF response and custom 404 passed a bounded live smoke check (pr108-live-smoke.md). PR109 starts from that actual merge, not a stack simulation. Next: report finding/evidence/constraint openings and artifact labels need their own fixed evaluation; print pagination, contrast, metadata and asset integrity remain backlogged. Other engines, physical devices, screen readers, native printer dialogs and PDF pagination remain unchecked.

## Segment 13: chart evidence explorer
New leg from merged main 689b6a4, branch t3/portfolio-evidence-explorer, following PR107/108/109. Two-candidate budget: (1) native two-way chart/source-table navigation; (2) coordinated focus/hover row highlighting with a persistent full-source readout. Existing seven generated charts across bars, dumbbell, step and strip reuse their authored tables; no new data or project claims. New fixed audit before source edits: at every normal viewport/theme, one point per chart missing native source/return links with unique targets and focusable landing points, and one per chart whose first/last focused marks do not outline the matching source row and display all its source cells in a visible readout. Existing whole-site checks remain unchanged. Links must work without JS; table values/headers/caveats remain intact; print and forced-colors behavior are manually checked. Subjective design and scientific interpretation remain screenshot/source review judgments, not inferred from the score.

Segment13 complete: run63 baseline112 → run64 ab7ca7a56 → run65 e5c3d670. Run64 gate237 tests/611 subtests75.46s; run65 gate241 tests/611 subtests79.73s. Existing broad checks unchanged; tests added to pin the intentionally introduced interactions. Run64 descriptive-text presentation was refined before its single keep decision. All final screenshots reviewed. Initial audit-edit command failed before applying a product edit; interrupted unscored render was rerun successfully and generated scratch files cleared by the full render.

## Segment14: readable stacked-table captions
Visual review revealed a pre-existing Langton benchmark caption compressed to about72px inside a335px stacked table. Caption content and CSS predate the feature. Extend the audit in its own commit before fixing CSS: one layout point per visible stacked-table caption below90% of its block table width, every normal viewport/theme. Do not compare across segments. One additional candidate to restore caption reading width without changing text, data or native desktop layout.

Segment14 complete: run66 baseline6 → run67 3ed86e70; 249 passed, 2 deselected, 611 subtests passed in 80.98s (0:01:20). Caption reading width restored without changing text or native desktop layout. This additional one-candidate budget and the two-candidate visualization budget are complete. All screenshots reviewed; exact source gates and limits in chart-evidence-verification.md. PR110 is based on merged main689b6a4. Follow-on objectives are ranked in uncovered-aspects-queue.md; contrast, uncertainty-aware storytelling, artifact labels, preferences, performance and portability remain open.

## Segment15: MapReduce effect and uncertainty
Two-candidate leg from merged main bd2605c. Source authentication and checkpoint-review plan in mapreduce-visualization-plan.md. Compare E2 duration with an injected slow worker, then a signed paired-effect interval without one. New fixed audit before product edits; existing correctness-gate definition unchanged. Screenshots and checkpoint review required before every keep. Broader uncovered objectives remain queued.

Segment15 completed: run68 baseline16 → run69 e08048a8 → run70 211e0120. Final gate: 257 passed, 2 deselected, 634 subtests passed in 229.57s (0:03:49). Both ideas refined after screenshot/code review before their single keeps; audit unchanged. Earlier duration gate had one recorded local-server teardown warning; initial interval gate was interrupted for refinement, not claimed as passed. Archived source/review checkpoints and 17 reviewed captures. Two-candidate budget complete; review/merge PR111 next. MapReduce follow-ons and the broader uncovered objectives remain in the queue.

## Segment 17 craft hardening (runs 87–89)
L2 judged keeps on `cursor/craft-harden-1d08`. `polish_defects` stayed 0 and `experience_gaps` stayed 5. Checks: 321 passed, 705 subtests.
- Run 87 `b612eb1`: wrapped section headings keep the node inset on every line. A non-breaking space keeps the three-word appendix heading off a one-word last line.
- Run 88 `6b377d3`: timeline disks sit on the rail (`left` −27px / −23px). Measured center delta 0 at 375 and 1280.
- Run 89 `e4e4f5d`: on phones the research degree breaks after the colon. Desktop stays one line.
Scouted and not changed: footer inset already matches the page; dark card hairlines are still visible; writing-index kickers do not wrap; `text-wrap: balance` on the degree splits "Data" from "Science" and was not shipped. Net CSS gzip 17,850 → 18,086. Projects index and MapReduce case study gzip ended where they started (24,968 and 19,255).


## Segment16: reviewed MapReduce condition and numeric guards
Separate audit commit 58b3897 strengthens the documented CPU condition and numeric source-cell guards. Baseline run71 score0, 258 tests/634 subtests passed in234.75s. This correctness review does not change segment15 history or claim a new metric improvement. Fractional-width input fixed in ecbabf7; explicit-domain preservation in908d5aa and collapsed-domain guard in06622bf. Final source06622bf full gate:258 passed,2 deselected,634 subtests,166.61s,no warnings. The intermediate908 gate was interrupted for checkpoint refinement. Existing17 captures remain representative; current-source local8-case smoke passed. Source/verification and follow-on MapReduce queue archived. Two-candidate leg and review fixes complete; publish, resolve verified threads and merge with current checks.

## Segments 18–19: content truth and de-clutter (26 Nov 2026)
Branch `claude/magical-babbage-0xtnx7` from main `1ee7583`. Segment 18 baseline run 90: 0 / experience_gaps 5, 332 passed, 930 subtests.
Segment 19 starts with audit commit `ca18fe4`: `inspectMapReduceEvidence` pinned the superseded 11 Nov three-run E2 values (17.58/11.24 s, −0.11 [−0.38, +0.16]); it now expects the five-run interleaved rerun at 8f0ddb9 published on MapReduce main 6d93f33 (17.90/11.36 s, −0.14 [−0.36, +0.08]). Baseline run 91 = 16 (stale page), logged checks_failed because a browser test runs the updated inspector on the stale page.
- Run 92 keep: MapReduce core-complete status (no WIP), all evaluation numbers from the rerun, E7 LATE row, failure cost in seconds, 228 PRs / 24 ADRs. 16 → 0.
- Run 93 keep: measured tests — Wave Lab 972 (932 unit + 40 validation, 3211918), Mailroom Reloaded 1,844 pytest + 397 node (8c35413); Neuron Atlas provenance without internal issue ref.
- Run 94 keep: AeroGlobe intro/caveat cut to plain status; live site checked (Timeline, Time zones, Logbook, Search); 451 tests in 54 of 56 files (2 need a release-hosted tz file, HTTP 401); 8,091 TS lines.
- Run 95 keep: Degen 419 pytest + 18 node scripts all pass (80399bf); projects-index disclaimer to one line.
- Run 96 keep: Mailroom-ML 384 passed/55 skipped core suite (01c2272); Corpus EDA 1,114 tests: 1,046 passed, 67 skipped, 1 failed (aed8481, labeling review portal); Wave appendix and Reloaded report updated.
Langton's ant 108 re-run and matches. Source repos for NATD, PDT, Personas, RVL-CDIP, Digital-Mailroom have no commits after the cited revisions.

## Segment 20: visual craft (26 Nov 2026, runs 97–104)

Metric `experience_gaps` with gate `polish_defects=0`; every run stayed 0 / 5. All keeps are judged L2 craft
keeps with screenshots in `.hillclimb-shots/run-NN-*` and records in `.hillclimb-evidence/`.

- 98 Hero: removed the wireframe "constellation" masks (and their drift animation) beside the name; the lede
  is darker, 1.12rem in a 54ch measure with `text-wrap: pretty` (1.02rem on phones). CSS −5.8 KB raw.
- 99 About: 28px above the closing résumé button.
- 100 Explore tiles: the site arrow at the end of each title (mask of the same path as `icon-go`), nudges on
  hover; descriptions in sentence case.
- 101 AeroGlobe card: route search, time-zone overlay and logbook stated as live (the case study already
  said so); 8 lines instead of 11, so the Corpus-EDA neighbour no longer has a gap.
- 102 Projects: category jump links are pills drawn inside unchanged 44px tap areas; `.project-jump a`
  joined the underline exclusion list.
- 103 `.actions` is left-aligned by default; only `.hero .actions` centres (case studies, reports, 404).
- 104 Footer: GitHub · LinkedIn · Email text pills on every page. The icon version pushed the MapReduce
  case study to 20,087 gz bytes (experience_gaps 6) and was replaced before the keep.

Learnings: the MapReduce case study has ~230 gz bytes of headroom; anything added to every page's chrome
must be measured against it. Footer screenshots need a short page (404) because `--at` cannot scroll past
the document end.

## Segment 21: adaptive priorities and craft (28 Nov 2026, runs 106–116)

Metric `experience_gaps` with gate `polish_defects=0`; every run stayed 0 / 5. New tooling (not experiments):
`scripts/hillclimb/probes.cjs` (`hc.sh probe`) and `scripts/hillclimb/priorities.py` (`hc.sh next`), described
in `.10x/metrics.md` "Adaptive priorities". Each pick below came from `hc.sh next`, re-run after every keep.

| Run | Area | Result |
|---|---|---|
| 107 | readability | checks_failed: a second `@media (min-width: 721px)` block hid the first from a test helper |
| 108 | readability | keep: desktop body 17px/1.65 inside the existing wide-screen block; probe measure 304 → 36 |
| 109 | alignment | discard: shorter Neuron Atlas kicker aligned 1280 but broke 768 and dropped information |
| 110 | alignment | keep: four-card grid cards share row tracks (subgrid); home row_misalign fixed at every width |
| 111 | weight | keep (override of a 75% alignment pick: CSS at 97% of budget): comments stripped from published CSS/JS in post-render; gz CSS 19,431 → 13,024, JS 8,250 → 6,343 |
| 112 | touch | checks_failed: translated pages keep their own Copy row rule; 44px button covered code at 320px German |
| 113 | touch | keep: 44px phone Copy and chart source rows, Copy row height shared through `--copy-row`; tap_near_miss 41 → 0 |
| 114 | type | keep: hero lede 1.24rem in 40em (desktop); phone left-align prototyped and rejected |
| 115 | alignment | keep: writing cards share row tracks; titles bottom-aligned onto their kicker |
| 116 | type | keep: .76–.87rem folded onto .75/.84rem; 30 → 23 distinct sizes at 1280 |

Learnings:
- Push only after a keep. A pushed failed experiment cannot be amended; it costs a revert and a new run number.
- `block(CSS, "@media (min-width: 721px)")` in tests reads the first such block: add to existing media blocks.
- Translated pages have their own rules (end of styles.css) that outrank phone rules; share values through a
  custom property rather than duplicating numbers.
- Subgrid is the right fix for card-row alignment; copy edits that align one width break another.
- Probe signals are evidence, not goals. Three were judged and waived in the backlog with reasons
  (`cover_empty=10` framed covers, `centered_prose=3` phone hero (owner call), `row_misalign=2` title tops
  differ by design). A waived signal resurfaces if it grows.
- Probe fixes go in their own commits (ed6bbe3: running-text and stretched links), with a fresh full baseline.

- Re-authored after a container restart reset git config (author must be noreply): run 125 30a31c5 is now 4988370, run 126 2652974 is now 07e2c0b. Trees identical (empty diff); checks passed on the original hashes.

## Segment 22: owner decisions and source data (29 Nov 2026, runs 124–139)

Owner answers to the viz-sweep questions plus "pull the files from the source repos as necessary". Every keep is one
item from `.10x/reviews/viz-sweep/README.md` (Follow-up section), polish_defects 0 throughout, experience_gaps 5.

| Run | Area | Result |
|---|---|---|
| 124–126 | owner decisions | keep: topic kickers with status tags; chart readout closed until a mark is selected; 44px back links |
| 127 | diagram | checks_failed: a gate label touched the conflict arrow; 128 keep: Digital-Mailroom data-flow diagram |
| 129 | charts | keep: psych AUC dumbbell with a chance line (ROC impossible: no per-respondent predictions) |
| 130–131 | charts | checks_failed: image floor 60 tripped; FIGURE_SLUGS and a source-table count still expected the old figures |
| 132 | charts | keep: Corpus-EDA documents per class and strata by test share |
| 133 | content | discard: dotted ruling source line put a separator at a line start (375); 134 keep: MORNINGSTAR ruling card |
| 135 | charts | keep: RVL routing gain and billed cost, single axis, linear |
| 136 | media | keep: Langton highway clip, 3.4 MB GIF to 98 KB MP4 with poster |
| 137 | media | keep: Mandalay Bay screens recaptured from 80399bf |
| 138 | media | checks_failed: AeroGlobe test pinned "no img"; 139 keep with the pin replaced by a provenance check |

Learnings:
- pandoc.image.size cannot read ffmpeg-written JPEGs; the site filter then aborts the whole render and leaves
  docs/ half deleted. Encode content JPEGs with Pillow. (A video poster is not read by the filter.)
- `hc.sh experiment` numbers runs from the ledger, so a soft reset and rerun before logging keeps the same N.
- At 1280x800 AeroGlobe's header wraps to two rows and covers both panel headings; capture at 1440x900.
- Mailroom Reloaded captures from 545d8b7 still match HEAD 8c35413: checked, not replaced.
- Open: the RVL case study gives the v19 escalation two ways (97.5→96.9% at 7.8x, and 96.2→94.3% at about 7.5x).

## Segment 23: polish loop after PR #173 (29 Nov 2026, runs 140–174)

Baseline 140 on 2db23e6 (main after #173): polish_defects 0, experience_gaps 5, all probes recorded. Each keep is an
equal-score L2 craft or weight change allowed by `.10x/metrics.md`; gates held on every run.

| Run | Area | Result |
|---|---|---|
| 141 | alignment | keep: multi-card project grids share subgrid row tracks, so descriptions and tags line up across a row |
| 142 | alignment | keep: four-part cards (writing, home) span four rows; the empty fifth track added 10px under each card |
| 143 | focus | keep: a focused chart mark is solid 2.5px, its linked row siblings dashed 1.25px (focus_unseen 6 → 0); regression assertion added |
| 144 | weight | keep: crossrefs-hover and citations-hover off; about 1.2 KB gz less on every page (heaviest case study 99.7% → 93.5% of budget) |
| 145 | weight | keep: post-render drops Popper, Tippy and two stylesheets on pages that never call them (4 requests, ~49 KB raw) |
| 146 | weight | keep: post-render drops tabby.min.js where no tabset exists (all pages) |
| 147 | weight | keep: syntax-highlighting stylesheet only on the 11 pages with highlighted code |
| 148 | touch | discard: 44px contact links left the non-link location row short (uneven 36/44 rhythm) |
| 149 | touch | keep: home contact rows 44px on phones, even rhythm |

Learnings:
- `cmd && cmd && (checks) &` backgrounds the whole AND-list; screenshots then ran mid-render. Background only the checks.
- Quarto calls `new window.ClipboardJS(...)` unguarded in its after-body script, so clipboard.min.js must stay on
  every page; Tabby is only called inside a loop over tabsets and Tippy only inside the unused tippyHover.
- Pages went from 10 JS/CSS requests to 5 (6 on pages with highlighted code).
- row_misalign on the writing index (2) is the deliberate end-aligned title; cover_empty (10) is the 8:3 motif in a
  tall single-card side panel; measure (56) is 91–93 characters per line in the 760px column. All judged, not chased.

### Runs 150–164 (type scale, touch, motion, readability)

| Run | Area | Result |
|---|---|---|
| 150 | type | keep: controls (nav, buttons, back link, project tabs) share the 14.5px table/card step (.88rem → .9rem) |
| 151 | type | keep: search key hint 12px, the smallest step (was 10.5px, the only sub-12px text) |
| 152 | type | keep: routing-gate figure title uses the chart-title style (15px sans), balanced; 19px serif outlier gone |
| 153 | type | keep: sub/sup .8em with a 12px floor (body subscripts were a lone 14px) |
| 154 | type | keep: home tagline and featured-card text on the 17px body step (was 16px) |
| 155 | type | keep: résumé entry titles on 17px (were 16.5px, under the bullets they head) |
| 156 | type | keep: prose h3 1.3rem, the card-title step (browser default was 19.9px) |
| 157 | type | keep: Explore tile titles 1.3rem at every width (24px outlier gone) |
| 158 | touch | keep: home "All projects" link 44px tall, offsets identical (measured with layout offsets, reduced motion) |
| 159 | motion | keep: preload Inter 400/600; RVL report CLS 0.186 → 0 (kicker reflowed when Inter swapped in) |
| 160 | type | keep: stat numbers on the h2 clamp (33.6px → 32px) |
| 161 | type | keep: code blocks .84rem (13.4px), the small-text step, not a fixed 13px |
| 162 | type | keep: ruling source label on the .84rem caption step (last 13px text) |
| 163 | readability | keep: reading column 760 → 720px (about 88 characters per line; measure 56 → 6); stat tiles 14px side padding so values wrap as before |
| 164 | content | discard: non-breaking space in "≈ $0.0004" made the number itself break ($0.000 / 4) under overflow-wrap:anywhere |

Distinct text sizes at 1280 (light): 19 → 11 (type_sprawl 11 → 2; the two left are the h2 and page-title steps).
Probes now: focus_unseen 0, layout_shift 0, measure 6 (long references and URLs), tap_near_miss 4 (résumé contact
pills, an owner design call), row_misalign 2 and cover_empty 10 (judged, waived).

Learnings:
- A script in the scratchpad resolves a different Playwright/Chromium than scripts/hillclimb; the RVL layout shift
  only reproduced with the repo's own `node_modules/playwright`. Require it by absolute path in scratch scripts.
- `getBoundingClientRect` includes reveal-animation transforms; compare layout with offsetTop and reduced motion.
- An inline-flex link with min-height 44px and -10px block margins keeps its line box (the `.back` pattern).
- A font that is not preloaded can reflow text after first paint even with `font-display: swap`; preload every
  weight that each page uses (Inter 400/600 here), not only the display face.
- Stopping checks to amend an experiment fails the background job by design; read the log tail ("Terminated")
  before treating it as a failure.

### Runs 165–173 (weight, tablet header, phone rows, footnotes)

| Run | Area | Result |
|---|---|---|
| 165 | weight | discard: `code-annotations: false` has no effect in Quarto 1.10.19; the handler is still emitted |
| 166 | weight | keep: post-render drops the code-annotation handler where no code is annotated (about 1.1 KB gz per page) |
| 167 | weight | keep: post-render drops the external-link href restore, inert without quarto-nav.js (about 0.4 KB gz per page) |
| 168 | weight | keep: post-render drops the uncalled tippyHover helper with the tooltip library (about 0.2 KB gz per page) |
| 169 | alignment | keep: tablet header (721–864px) on one 73px row; Home dropped as on phones, tighter links, no key hint |
| 170 | alignment | keep: project tabs on phones grow to fill their row, so wrapped rows end flush |
| 171 | weight | keep: one lede rule with the home values; the base and phone rules were always overridden (computed styles identical) |
| 172 | alignment | keep: one rule above footnotes; Pandoc's hr inside the bordered section drew a second 32px lower |
| 173 | alignment | keep: search suggestion chips wrap under the first chip, not under "Try" |
| 174 | readability | keep: tables of 3+ columns that Pandoc split evenly (from `\|---\|` separators) size by content; two-column contrasts and uneven widths kept. 38 tables shorter, 0 taller at 1024/1280; total table height -7% |
| 175 | content | keep: MORNINGSTAR folds in the LLM_Personas b731f9b court-record export as native site components (member vote-alignment chart, dissent table, metrics-vs-export recount, 13-ruling record, a 90-test run I executed at b731f9b, hardening fixes). Iframe of the export's showcase not used: Google Fonts requests, foreign styling and a fictional-character bench. Side fix: tables.lua marks short hyphenated tokens (dates, case numbers, tallies) `whole` (nowrap); hyphen-split tokens 29 → 0 |
| 176 | alignment | keep: full-width chart row bands reach 5 units past the drawing (`.chart-body` gets 8px inline room offset by a negative margin), so the focus ring clears edge-flush row labels: 6px gap at 1280, 4px on phones; chart-body scrolling unchanged |
| 177 | alignment | keep: a labelled mark's tooltip is placed clear of its whole row band (hit band plus row labels), so on phones it no longer covers the row's own label; new browser test fails before, passes after |
| 178 | content | keep: RVL cost tile shows `≈$0.0004` with a small closed-up approx sign (like a unit) and tiles get 10px side padding at ≤360px, so the value keeps one line at 320–1440; new browser test fails before, passes after |
| 179 | weight | keep: post-render drops Quarto's dead Tabby setup loop from the after-body script on pages with no tabset (all 43), ~65 B gz per page; copy button verified |
| 180 | colour | keep: forced colours: second series (bars and dots) outlined, legend keys drawn in system colours, so two-series charts keep their key; the old forced bar rule lost on specificity; new test fails on main, passes |
| 181 | weight | keep: Newsreader weight axis cut to 400–600 (opsz kept): 132 kB to 92 kB on every page; 0 of 1,388 serif element heights changed across 42 pages x 4 widths |
| 182 | weight | keep: search key hint set in Inter 600, so the code font (21 kB) loads only on the 29 pages that show code (was 42) |
| 183 | readability | keep: notes list capped at 40em (the body measure in em), NATD reference lines 67-96 -> 56-71 cpl; MapReduce M = 32 / R = 4 no-break |
| 184 | type | keep: .card p, .explore-card and .degree on the 14.4px step (were 14.72 and 14.88); 31 blocks one line shorter, none longer; 17px for the 16.8px leads wrapped résumé titles, reverted |
| 185 | readability | discard: en-dash no-wrap page ranges in NATD notes; the citation test pins the source notes byte-for-byte |

Review fix 0867a31 (not a run): post-render pruning edits only Quarto's after-body script; Tippy calls counted after removing only Quarto's helper; data-original-href in any case or quoting. Docs unchanged; gate 405 passed.

Page weight after 166–168 (gz): home 13,071 → 11,313; projects index 23,051 → 21,289; heaviest case study
18,625 → 16,908 (93% → 85% of budget); heaviest technical report 20,587 → 18,878 (94% → 86%).

Learnings:
- Quarto 1.10.19 emits the code-annotation handler even with `code-annotations: false`; strip it in post-render.
- Inline Quarto script surgery stays safe when each regex is anchored on start and end markers, applied only when
  the page lacks the markup the code serves, and every resulting script is checked with `node --check`.
- A bare text label in a wrapping flex row ("Try" + chips) makes later rows start under the label; wrap the
  items in their own flex box and baseline-align the label.
- Pandoc puts an `<hr>` inside the footnotes section; a bordered section shows two rules.
- Pandoc turns pipe-table dash counts into `<col>` widths once a row is long; `|---|---|` means an even split nobody chose.
  A two-column even split can be deliberate (a contrast table), so keep it.
- styles.css re-sets some components in a late refinement layer (e.g. `.stat` padding near line 970); a media
  override placed beside the first rule loses to it. Put overrides after the last rule for that selector.
- Measuring line counts with Range client rects miscounts once a value holds a smaller nested span; divide the
  element's height by its line-height instead.
- Under forced colours, CSS backgrounds (legend keys) vanish unless they name a system colour, while SVG fills set
  by a more specific author rule survive; give each series a system-colour solid/outline encoding and match its key.

### Segment 24, runs 195–200 (Telematics Risk Model and merged PRs 176–178)

Branch `claude/laughing-gates-qnqal9` from main `38b5fab`. Merged the open PRs with merge commits: #178 (Telematics
Risk Model case study), #176 (Mailroom-ML selective-risk relabel) and #177 (runs 192–194, owner job-search list; that
branch is still active). The case study pinned telematics-risk `a4a4503`; the repository has since made LightGBM
deterministic and fixed the per-doubling ratio, so the page now uses `bb0f641` (curated-feature GBM 0.698, lift split
+0.14/+0.04, GLM 60% of the lift, Thursday fifth in SHAP, fleet harsh braking −2 (−13, +8) and acceleration 0 (−3, +1)
per doubling, A/E 0.98 by sex without either factor, 41 tests and ruff re-run here on Python 3.13). Segment scored on
`experience_gaps` with the `polish_defects=0` gate; baseline 5 / 0 at 44 pages, gate 423 passed / 2,127 subtests.

| Run | Area | Result |
|---|---|---|
| 195 | baseline | keep: merged PRs, Telematics numbers at bb0f641, .gitignore |
| 196 | consistency | keep: Insurance pricing group heading gets the balance icon; test that every group heading has one icon |
| 197 | readability | keep: separators differing only by alignment colons (`---` vs `---:`) count as even splits; 35 of 248 table views shorter, 1 taller (Psych Twin SHAP header at 375, +22px); Telematics model column 4 lines -> 1-2 |
| 198 | alignment | discard: side-by-side interval labels with a flat 8.5-unit character width also moved NATD's roomy helpful row |
| 199 | alignment | keep: same idea with per-character widths; only the Telematics harsh-acceleration row changes ("−+1%" -> "−3% +1%") |
| 200 | content | keep: bar, interval and step labels repeat the source cell's decimals (0.560, 17.90 s, 2.0×); one browser test pinned 17.9 s |

Not done on purpose: page weight (RVL report at 99% of budget). The weight is #177's new charts, still in progress on
that branch, so trimming here would collide with it.

Learnings:
- Pandoc counts an alignment colon as a dash, so `|---|---:|` gives 3:4 widths; an "even split" test must allow it.
- Chart label width: Inter bold digits are about 7 units, `%` 10, signs 8, space and point 3.5 in the 320-unit
  interval drawing; a flat per-character width overestimates labels with spaces and points.
- `hc.sh shot --at` needs a selector that exists on the page (a chart's `-title` id, not the `-data` table id when the
  table sits in the chart block).

### Segments 25–26: the excellence bar (runs 201–203)

Standards remeasured on 1 December 2026: `excellence.cjs` scores stricter bars (see `.10x/metrics.md`). Baseline 214
(run 201). Run 202 kept: AAA colour tokens, 214 → 170, contrast_items 4706 → 0. Segment 26: the phone-text bar
corrected for monospace (13 px) and sup/sub (exempt) in its own commit; baseline 170 (run 203).

Learnings:
- axe-core leaves `color-contrast-enhanced` incomplete on this site (182 of 182 nodes), so AAA needs its own
  computation: composite text colour and ancestor opacity over the nearest solid backgrounds.
- Throttled LCP medians move 20% between runs; page counts over 2.5 s and 1.8 s did not, so score counts, not medians.
- A local server without gzip overstated first-load sizes by half; serve gzip as GitHub Pages does.
- Run 204 (owner request): the original teal returns as `--brand` on non-text structure and large figures, fuchsia on
  bullets and hover underlines; AAA text untouched. A prose-link rule's `text-decoration` shorthand resets the
  underline colour, so a hover colour needs the same selector plus `:hover`.
- Correction to run 204: the fuchsia timeline nodes do show. `.timeline` is the "Iteration history" list on six
  technical reports (Mandalay Bay, MORNINGSTAR, Mailroom-ML, RVL-CDIP-Classifier, Wave Laboratory, Mailroom
  Reloaded). The run-204 record's "not used on any page" came from a search of top-level pages only. Reviewed after
  the fact at 375/1280 light/dark (`.autoresearch/screenshots/run-204-followup-timeline-*.png`): fuchsia nodes on the
  original-teal line, legible in both themes. `tests/python/test_brand_colours.py` now pins the two-teal palette, the
  fuchsia marks and the report timelines.
- Run 205: one 14 px small step and a 13 px code floor; the phone nav needed 4 px link padding at <=390 px and 2 px
  at <=340 px to keep five 14 px links on one row (measure rows at 320/344/360/375/390, not only 375).
- Run 206 (owner request): newest release tags shown on nine projects; `check_versions.py` in the checks. A release
  is a three-part semver tag; manifest versions without a tag (AeroGlobe 1.0.0, Mailroom-ML 0.1.0) are not releases.
- Run 207: Digital-Mailroom sorter cost comparison (sandbox PR 596). Then main (PR 180) merged in; main's Telematics
  page supersedes this branch's (telematics-risk 249a2c4 is newer than bb0f641). Merged build re-measured: 126.
- Runs 224-231 (11 Dec 2026). Run 224 (text-wrap: pretty on `p`) failed checks only on the psych755 version gate;
  it is ledgered as `a322494`, which became `b326e9b8` when its commits were re-authored to the noreply committer
  (tree identical; the revert names `b326e9b8`). Run 225 shows psych755 1.0.1 and records v1.0.1 in
  `tests/python/test_versions.py`; it was amended after a push, so `0a302c23` merges the pushed pre-amend
  `58c92dd0` (same tree). Run 226 re-applied run 224 unchanged. Runs 227/228/230/231: facts after the merged
  portfolio PRs (MORNINGSTAR 107 tests at 07e0851, MIT licence and merged hardening; RVL CLI takes an image;
  corpus repository pins v9.3 and v9.3.1 exists unpinned). Run 229: clipboard.js and Quarto's copy setup dropped
  on the 33 pages with no copy button (~0.8 KB gz HTML and a 3.2 KB gz request each).
- The repo's SessionStart hook `.claude/hooks/git-identity.sh` resets local user.email to the owner's address on
  each session start; the Stop hook wants the noreply committer. Check `git config user.email` before committing.
- Superseded verify records (wrong selector/scope, pre-amend or pre-rewrite hashes) live in
  `.hillclimb-evidence/verify/superseded/` and are named in each run's evidence notes.
- The NATD notes back-arrow wrap (backlog) no longer reproduces: notes 14-15 end "[Verified] ↩" on one line.
- Runs 232-235 (11 Dec 2026): see the ledger table; excellence_gaps fell to 97 before run 236.
- Runs 236-240, weight and measure. 236: one variable Inter file (Fontsource 5.3.1, wght 400-700) replaced the
  static 400/600/700 files; `.entry-head strong` 650 -> 700 (650 always rendered as 700). 237:
  `scripts/build/split-font.py` splits each family into a `-latin-core` file (ASCII, invisible, punctuation and a
  per-family site set) and an `-extra` file with exact unicode-ranges; `tests/python/test_fonts.py` checks every
  range equals its file's cmap and the OG templates match (fonttools and brotli pinned). Font bytes 105-126 KB ->
  66-82 KB per page. 238: search index loads on intent (focus, hover, touch, filter change, `?q=`), not on
  arrival; the filter stays enabled until a load fails. 239: `make-image-sizes.py` makes 720/1080/1440 WebP copies;
  post-render adds srcset/sizes to the two big lead images (Neuron Atlas LCP max 3316 -> 1592 ms). 240: 680 px
  column with 18 px body text at >=721 px (paragraphs over 80 characters a line 109 -> 0); stat values nowrap only
  at >=721 px (nowrap everywhere overflowed phones).
- Runs 241-248, sentences. Split every sentence over 35 words (excellence counts words after removing code,
  katex, sup and footnote refs) on 23 pages, keeping the author's facts and wording. A sentence that starts with a
  code chip merges into the one before it once code is removed; lead with words instead (LLM Personas). Keep
  phrases tests pin (e.g. "451 tests passed in 54 of 56 files"). The scratch measure lives in
  `long-measure.txt`; `sentences.cjs` lists every long sentence in the build. excellence_gaps 32 -> 13.
- Left for the résumé: two bullets (Psychometric Digital Twin) over 35 words. The PDF is generated from
  `docs/resume.html` by `scripts/build/make-resume-pdf.py` and must stay two pages; regenerate it in the same run.
- Run 249 also fixed the résumé PDF generator: Chromium prints variable fonts as Type 3 glyph drawings
  (135 KB, uneven spacing in Poppler). `make-resume-pdf.py` now cuts static Inter (400/600/700) and Newsreader
  (400/600, opsz 32) instances, resets font-variation-settings for print, and the PDF is 47 KB with TrueType
  subsets; `test_resume_pdf.py` pins "no Type 3". Pin every axis (Newsreader has opsz as well as wght).
- Segment 27 (audit fix): the excellence measure bucketed line-box centres into 6 px bins, so padded code chips
  and superscripts counted as extra lines; it now groups boxes within half a line height. 12 -> 5 with no site
  change. The remaining measure item is the LLM Personas ruling source note at 81 cpl (15.75 px muted text,
  card padding matches the other boxes): judged acceptable, not tuned.
- Run 251: MapReduce themed clip. Posters are WebP at 1360 px (the 680 px column at 2x). The dark take carries
  data-poster and preload="none"; site.js gives it both only when it is on show (theme attribute observer and
  prefers-color-scheme listener). Light keeps its poster for no-JS pages. 421 KB -> under 150 KB. Playwright's
  WebKit (Linux, GStreamer) still fetches the hidden MP4 despite preload=none; unknown for real Safari.
- Run 252: Langton's Ant poster JPEG 42 KB -> WebP 24 KB (judged keep, page 258 -> 240 KB).
- Left for the owner: Langton's Ant stays heavy because its 96 KB clip autoplays when in view on load (deferring
  it only to pass the bar would be gaming); Neuron Atlas is 152 KB (2 KB over; the lead image is already the
  720w WebP the phone needs, and pinning Newsreader's opsz would save 18 KB a page but drops optical sizing the
  design uses). Contact chips stay 28 px (waived).
