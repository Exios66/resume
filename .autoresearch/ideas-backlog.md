# Ideas backlog (prune as they land)

Done: copy button, scroll-region access, stacked tables, 404 page, résumé contact, search titles, tap targets,
tiny text, separators, balanced headings, wbr in table-cell code, stack classifier (prose column 45+, row label
12+, two-row grids, five-column grids), sticky first column + scroll edge, scoped tabular-nums, AUC / band /
v0 content fixes, labelled prose rows, compact phone header, duplicate back link removed, mobile checks at
375 px dark (segment 4).

Checked on the craft-harden pass (runs 87–89) and left alone: footer inset already matches the page at 375; dark card and Explore hairlines stay visible; writing-index kickers do not wrap; balancing the research degree splits "Data" from "Science".

Open:
1. Layout findings are 0. The one accepted finding is the "Graduate research, UW–Madison" heading widow
   (UW–Madison is a single unit). The second widow found in run 46, the Writing title at 768 px, was fixed in run 49.
2. Projects category chip styling is deferred: browser measurement shows 44px targets and a 4px row gap already. Establish a navigation benefit before changing presentation.
3. Completed in runs 51–52: report contents columns align, reading order matches the grid, and full-cell links provide 44px targets with hover/focus feedback.
4. Content consistency (owner facts needed): unify date formats; "Simulations" shortcut vs "Side projects &
   interests" heading; expand "DSHB" on first use.
5. Audit coverage: real Firefox/WebKit, real devices and screen readers were never checked.
6. New audit segments from issue 106 still available: performance budget, chart and
   diagram contrast, link and asset integrity, metadata (titles, canonical, og:image), print layout, reduced
   motion, other engines.


## Next batch after runs 44–49
- Completed: new 414/768 coverage, tablet prose tables, undergraduate credential structure, SVG rendered label-size coverage and readable figures; PR candidates now include durable screenshots and quantitative keep rationale.
- Next visualization audit segment: SVG text/essential mark contrast in both themes (axe excludes much SVG), then forced colors and reduced motion checks. Keep the audit fixed within each segment.
- Completed: report contents alignment and 44px targets, measured in segment 7 (211 → 127 → 1). Next: report opening structure, project artifact labels and search page-type labels; define their evaluation before experimenting. Category chips remain deferred pending a demonstrated benefit.
- Prose backlog: shorten repeated introductory inventories and make report takeaways easier to scan, preserving all claims and source-backed metrics. Owner facts still needed for the open content-accuracy issues.
- Continue screenshots for every progressing PR candidate, with before/after metrics and reason for keeping it. Never publish evidence under docs/.


## PR review and deployment readiness TODOs
- [x] Validate the complete merge-base diff of PR #107 and triage every unresolved inline review against the current HEAD. Fix confirmed code defects in a separate implementation pass, then rerun validation and resolve only addressed threads.
- [ ] Verify fresh-clone setup on macOS and Linux (amd64 and aarch64), pinned Python/Node Playwright compatibility, browser installation, Quarto extraction/version selection and locale initialization.
- [x] Remove accidentally published build/test dependencies from `docs/` and prevent them from returning during rendering.
- [x] Reconcile review evidence paths and stale experiment/backlog summaries against the append-only ledger and archived screenshots.
- [x] Test the built site on a local dev server: assets, navigation, search, theme persistence, report controls, figures and résumé download at phone/tablet/desktop widths.
- [x] Test deployment compatibility in a GitHub Pages simulation: serve the build under `/resume/`, use directory index URLs, return the custom 404 for missing nested paths, and verify nested links, CSS/JS/font/image/PDF URLs, canonical metadata and browser errors.
- [x] Record the dev-server and simulated-deployment results and coverage limits; require the same checks on the final merge candidate. A local simulation does not prove the live CDN, Pages configuration or deployed headers.
- [ ] After an authorized merge/deploy, verify the actual portfolio URL against the built artifact and repeat the critical navigation/search/theme/404/PDF smoke checks.


### Confirmed review follow-up at PR HEAD `0ca9b3b`
- [x] Fix the Linux Quarto extraction path: the upstream v1.10.19 archive contains `quarto-1.10.19/`, while setup validates `.autoresearch-tools/bin/quarto`.
- [x] Recognize Linux `aarch64` as ARM64 rather than falling through to the amd64 archive.
- [x] Install/validate the Chromium revision required by both Playwright clients. Current Node 1.65.0 expects revision 1254; pinned Python 1.64.1 expects revision 1248. The cache-directory wildcard and Node-only doctor do not establish Python readiness.
- [x] Synchronize all pinned test requirements in an existing venv, including pypdf; propagate installation failures instead of reporting readiness.
- [x] Validate the pinned Quarto 1.10.19 version for both the QUARTO override and installed PATH selection.
- [x] Create `.autoresearch-tools/` before writing the Lua locale probe when Quarto is already installed. A fresh worktree otherwise skips the required C-locale detection.
- [x] Remove the 19 Playwright assets (3,005,955 bytes) accidentally committed under `docs/node_modules/` and exclude test/build dependencies from Quarto resource discovery.
- [x] Preserve a labelled inline code span's ID on only one split fragment. Pandoc reproduction currently emits three `id="code-ref"` nodes for `long/path/component`.
- [x] Link archived evidence records to the tracked screenshots rather than ignored `.hillclimb-shots/` paths.
- [x] Reconcile the run-25 table score (20) with its append-only ledger result (29), and prune the completed 414/768 viewport backlog item. Document that Chromium may be installed in the user cache outside the worktree.

Initial validation (review only, no code fixes or commits): `scripts/hillclimb/hc.sh doctor` passed; `bash autoresearch.checks.sh` passed 197 tests and 611 subtests, with 2 deselected (43.26s). Direct `node autoresearch.audit.cjs` passed with polish_defects=1, layout/axe/errors/structure/lint=0 across all 43 pages. The local `/resume/` simulation returned all 101 referenced local URLs with HTTP 200, directory indexes with 200, the PDF with application/pdf, and a missing nested route with the custom 404 and working `/resume/` recovery links. Browser smoke checks confirmed theme persistence, search (11 calibration results), and phone chart scrolling/tooltip on the dev server. This does not verify a fresh Linux build or the live GitHub Pages deployment.

Review baseline before patches: 14 unresolved threads, 2 already resolved. The omitted Writing heading-widow and pending run-46 comments are superseded by runs 49 and 46 respectively; do not reintroduce the resolved widow. The RVL result-column heading remains a low-risk clarification of a pre-existing mixed-slice column. CodeAnt skipped the large PR; CodeRabbit's latest check is neutral/rate-limited, not a fresh approval. GitGuardian passed. No pending reviewer assignments.


Patch validation supersedes that initial review: all confirmed code/documentation findings are patched, including the RVL result-column heading clarification. Bootstrap/table regressions and deployment compatibility checks are now automated. Full gate: **220 passed, 2 deselected, 611 subtests passed** (100.63s); fixed audit remains **1**, with zero new findings. See [review-patches-2026-11-08.md](records/review-patches-2026-11-08.md) for commands, evidence and limits. Native Linux setup remains unchecked; archive/architecture paths were tested with fixtures and the real tar extractor. Live deployment remains pending an authorized merge.

## Next batch after runs 50–52
- See [project-improvement-plan.md](records/project-improvement-plan.md) for eight brainstormed experiments with visitor benefits, evaluation criteria, scope and risks.
- Priority: report opening finding/evidence/constraint structure, project artifact labels, search page-type labels (completed in run 54; filtering in run 55), reproducibility panel, chart-to-table navigation. Optional category filters need evidence that jump links are insufficient, plus no-JavaScript/reset/history behavior.
- Keep historical M9b/M9c distinctions and reused-test-split caveats, RVL tuning/control slices and usable-row denominators. No new project claims or numbers without source verification.
- Segment 7 complete: 211 → 127 → 1, two keeps, no discards, no new findings. Both candidates passed 220 tests and 611 subtests; screenshots archived with evidence. Only the accepted research UW–Madison widow remains.

## Leg 2 / PR108 completed
- [x] Destination-type labels in search, run 54: 100 → 12 in segment 8, no lost/added results.
- [x] Native page-type filter, exact subsets/order restoration, shareable q/type URLs and safe readiness/fallback behavior, run 55: 12 → 4.
- [ ] Next measurable polish: search snippet separator wrapping at 375/414 (3 typography points newly exposed by the populated-search baseline). Prefer informative body context over repeated title/kicker text while retaining provenance and claims.
- [ ] Next creative leg: report evidence-first openings; project cards with explicit live-demo/recording/report/source artifact distinctions; chart-to-table navigation. Establish the evaluation before changing the UI.
- PR107 and PR108 are merged; PR108 merge is 8d430f2. PR109 starts from that actual main revision.

Pre-publication print-form regression repaired in 3eed785; screen-only grid rule and four print assertions, full gate 225 passed/611 subtests. Print pagination and pre-existing search-suggestion print styling remain unmeasured backlog items.

Done in segment 10: numbered citations and source notes on the NATD report (runs 58-59), end-of-document
footnotes seated inside main, snippet separators flattened to semicolons, footnote-ref boxes, and the
heading widow cleared by rephrasing. polish_defects is 0.

Open (segments must be re-baselined per issue 106's contract before adding checks):
1. Chart and diagram contrast under dark theme (SVG text/lines), reduced motion and forced colors.
2. Link and asset integrity: internal anchors and natural-vs-displayed image size.
3. Metadata coverage: unique title and description, canonical URL, og:image per page.
4. Performance budget: page weight, font files, CLS and largest paint from Playwright's timeline.
5. Print layout: report-page table and figure breaks (the resume already prints on two pages).
6. Search: page type labels live; informative snippets gate may be worth a segment of its own.
7. Other engines (Firefox/WebKit), real devices, screen readers, live deployment.

## Segment 12 completion
- [x] Print navigation cascade: project pagers and search suggestions hidden in print; 36 → 0, run62. Screen interactions preserved.
- [x] Bounded live deployment smoke for merged PR108 (see pr108-live-smoke.md); broad live coverage and native Linux remain open.
- [ ] Print report table/figure pagination and native PDF output need a separate evaluation.
- [ ] Next creative candidate: evidence-first report opening with explicit finding, evidence and constraint, retaining every historical split/run caveat.

## Visualization evidence leg / PR110
- [x] Native chart-to-table and return navigation without JavaScript across seven generated charts (run64).
- [x] Coordinated mark/source-row focus and persistent full-source context, including benchmark replicates (run65).
- [x] Full reading width for stacked table captions, preserving the benchmark limitation text (run67).
- [x] Static inventory of 43 built pages: metadata presence, unique titles, local destinations and fragment targets; see site-coverage-inventory.json for limits.
- [ ] Follow uncovered-aspects-queue.md: essential SVG contrast first, then uncertainty-aware evidence ladder/report prose, saved-figure source links and artifact labels. Preferences/performance/native portability/PDF pagination remain open.

## MapReduce next focus
- [x] Source-pinned backup-duration comparison, three-run/fixed-order limits adjacent.
- [x] Signed mean/95% interval from ten interleaved pairs, zero-crossing uncertainty visible.
- [ ] Follow-on: worker scaling shape, shuffle-phase interpretation and failure recovery, only after authenticating the matching source data and defining fixed evaluations.
- Review checkpoints: source/design before edit, diff/visual/function after render, evidence before keep, entire PR and open reviews before merge.

## From segment 19 (26 Nov 2026)
- Case-study "actions" buttons (View the code) duplicate the Code tab directly above them; consider dropping one (pinned by tests and an Issue #51 ordering rule — owner call).
- Corpus EDA: one failing test upstream (test_save_logs_model_attribution_and_manual_verification); update the page once the owner fixes it.
- mailroom-ml: `ruff check .` reports one fixable issue at 01c2272 upstream.
- Wave Lab live demo (14 Nov) predates clouds/sun shafts; refresh the captures after a redeploy.
- MapReduce: an E7 chart would be welcome but the case study sits at 19,697 / 20,000 gzip.

### After segment 20 (visual craft)
- Hover/focus states of the new pills and Explore arrows are not screenshotted (shot.cjs has no hover option); add one.
- Single-card project rows: the cover panel could crop its motif (preserveAspectRatio slice) to fill the panel.
- Featured card kickers on Neuron Atlas wrap to two lines on desktop; a shorter kicker would align the row.
- Page weight: MapReduce case study at 19,768 / 20,000 gz; trim before adding more chrome.

### Segment 21: adaptive priorities (28 Nov 2026)
Tag open items with `#area/<name>` so `hc.sh next` counts them (areas: weight focus touch alignment readability type colour motion audit experience content).
- [x] (run 111) Strip comments from the published styles.css and site.js in post-render (CSS 96%, JS 92% of budget; ~6 KB gz of headroom) #area/weight
- [x] (run 110, subgrid) Home Featured row: Neuron Atlas kicker wraps, so its description starts lower than Wave Laboratory's (row_misalign) #area/alignment
- [x] Projects index single-card rows: cover drawing fills under 55% of its panel. Judged 28 Nov: the 8:3 motif centred in its panel reads as a framed illustration; slice-cropping to fill would cut MapReduce's inputs/output. Waived: #waive/cover_empty=10
- [x] (run 114) Home hero lede (1.12rem) now barely above 17px desktop body; give it more size or weight
- [ ] Phone home hero: seven centred lines of lede. Left-align prototyped 28 Nov and rejected (clashes with the centred hero); only a shorter lede (owner's words) would fix it. Owner call. #waive/centered_prose=3
- [x] Report tabs wrap 2+2(+1) on phones; consider a scrollable single row #area/alignment (run 170: rows fill and end flush; scrolling would hide tabs)
- [x] Tablet (721-880 px) header: title sits 4 px from the edge with its diamond touching it, nav on a second row #area/alignment (run 169: one 73px row at 721-864)
- [x] Type sprawl: runs 150–162 folded the remaining near-duplicate steps; 11 sizes left at 1280 (code is em-relative)
- [x] (run 113) Card title links and chart source rows are 43 px / 37 px tall on phones (tap_near_miss=53) #area/touch
- [x] (Stale: tap_near_miss is 4 after segments 22-23; only the resume chips remain, below.) Probe v2 (PR #170 review) stopped skipping controls inside paragraphs: tap_near_miss=150 on phones. Footer profile pills are 32 px tall (3 on every page, 129), `.back` links 24 px (14), chips 28 px (6), one `.more` 24 px. Standalone controls, not running text #area/touch
- [ ] Hero separators: "•" in the hero tagline, "·" everywhere else #area/type (owner call, 30 Nov: the role line is the owner's title, also on the résumé and baked into the social card; the difference is slight)
- [x] Explore tile titles use the serif face, card titles the sans #area/type (judged 29 Nov: the Explore list is a serif index of title + one-line description between rules, not a card; the face marks it as navigation. No change.)
- [x] Projects-index diagram is a card inside a card #area/alignment (judged 30 Nov: all 17 diagram pages share the framed figure; unframing one page breaks the convention. No change.)
- [ ] Case-study "View the code" button duplicates the Code tab (owner call)
- [x] (run 115) Writing index: essay card descriptions start at different heights. Now aligned; the probe still reports the two titles' tops, which differ by design (bottom-aligned titles). #waive/row_misalign=2
- [x] Probe refinement (own commit): row_misalign accepts titles sharing a bottom edge (Writing index kickers); 2 → 0

## Segment 23 queue
- [x] Phone chart tooltip covered the focused row's own label (rvl-cdip dumbbell at 375). Done in run 177: the tooltip is placed clear of the union of the hit band and row labels; a browser test pins it.
- [x] (run 176) Dumbbell row hit bands start at the svg edge, so the right-aligned row label's first letter sits ~2px inside the focus ring (run-143-rvl-chart-1280-light.png). Inset the band or pad the label in scripts/filters/charts.lua.
- measure probe: body paragraphs run 91-93 characters per line in the 760px column; narrowing the column is global, low value.
- cover_empty: single-card side covers draw an 8:3 motif inside a tall panel; cropping would lose content.
- writing index titles row: end-aligned titles are deliberate (short title stays on its kicker); probe row_misalign flags it.
- [x] RVL stat "≈ $0.0004" broke after ≈ at 1280 (pre-existing). Done in run 178: ≈ set small and closed up, 10px tile padding at ≤360px; was: A non-breaking space split the number (run 164); try a narrow no-break space only if the tile measures wide enough #area/content
- [x] Dead rule: `.lede p` base and its phone size are overridden on the only page with a lede (home) #area/weight (run 171)
- [ ] Résumé contact pills 28px tall, 6px apart (tap_near_miss 4): owner design call #area/touch
- [x] Quarto after-body script: the tabset loop was dead on every page. Done in run 179 (dropped where no panel-tabset; ~65 B gz per page); clipboard setup is needed #area/weight
- [x] measure probe flags 3 NATD report footnotes (83 median, 96 max cpl in 14.4px notes on the body measure). First judged acceptable; reconsidered in run 183: the notes column was 47em against a 40em body, so the list is now capped at 40em (56-71 cpl, measure probe 0). #area/readability
- [x] Reference page ranges written with a hyphen ("643-659") broke at line end in the notes column. Run 186: a site.lua note filter sets bare ranges with an APA en dash in a no-break span at render time (source notes unchanged); 10 split ranges at 320-1280 before, 0 after in three engines. #area/readability
- [x] Near-duplicate sizes 14.72 (.card p) and 14.88 (.degree) moved to the 14.4 step in run 184. The 16.8px résumé entry titles stay: at 17px they wrap. #area/type
- [x] Forced-colours sweep (30 Nov, after run 180): all 42 pages, light and dark emulation. Remaining non-system SVG colours are the theme's own tokens; every essential text/stroke is >= 5.9:1 against Canvas. Only the accent box fill is 1.2:1, bounded by its 5.9:1 outline. No further change. #area/colour
- [x] type_sprawl 3 (23px, 32px, 54.5px at 1280) judged 30 Nov, run 186 cycle: the 11 sizes are the scale plus em-relative children: the "≈" prefix in an RVL stat (.72em of 32px) and code inside report h3s (.88em of 20.8px). Pinning them to scale steps would shrink or enlarge them against their parent for no reader benefit. #waive/type_sprawl=3

## After segment 24
- #area/layout Interval charts draw at a fixed 320-unit width, so at 1280 the right third of the frame is empty
  (Telematics, NATD). Consider a wider desktop drawing like bars' narrow/wide pair.
- #area/weight RVL report 99% and Psych Twin report 98% of the technical-report budget after #177's charts; coordinate
  with that branch before trimming chart markup.
- #area/content Résumé and home do not list Telematics Risk Model; owner call (résumé entries are owner-curated, #71).
- #area/readability Psych Twin SHAP table header "Mean absolute SHAP (points)" wraps to 4 lines at 375 after run 197.

## Excellence bar (segment 25, baseline 214; see .10x/metrics.md)
- #area/colour AAA contrast: light muted #536569 (6.1:1) and accent #0e6f7a (5.9:1) on white/tint; dark tag #5cc6d0 on #123a40 (5.0:1). Darken within the hue. contrast_pages 44.
- #area/type 14 px phone text: the .84rem small step (13.4 px) to .875rem; check the nav still fits one row at 375/320. small_text_pages 44.
- #area/weight Fonts 161-182 KB: subset/instance Newsreader (90 KB, opsz axis), check whether Inter 700 is used, JetBrains Mono only where code shows. heavy_pages 44.
- #area/weight Neuron Atlas lead JPEG 464 KB: responsive sizes for phones (slow_pages 1, first load 681 KB).
- #area/readability Measure 82-90 cpl at 1280: column or size so long prose sits at 45-80. measure_pages 31.
- #area/content Meta descriptions 162-283 chars double as the on-page summary (run 191): add a short description field for the meta tag. snippet_pages 25.
- #area/content 59 sentences over 35 words on 22 pages: split or tighten, meaning kept.
- #area/touch Footnote back-links 32 px (MapReduce, NATD report); résumé contact chips 28 px tall. target_pages 3.

## Motion and polish backlog (9 Dec 2026, after runs 208-211; #122 code tasks done, ship motif awaits owner)
Ranked by value for weight. Pages are tight: technical reports sit at 21,917 / 22,000 gz, so anything added
to every page's HTML needs a weight trade first; shared CSS (13.9 / 20 KB) and site.js (7.3 / 9 KB) have room.
- [x] #area/motion Motif life on all 15 covers (owner approved the ride; runs 212-214, 10 Dec): one focal element
  each, nine kinds (pulse, bob, nudge, wobble, ride, flare, tilt, tip, grow) via make-covers.py life().
- #area/motion Theme toggle as a same-document view transition: a circular reveal from the toggle
  (document.startViewTransition + clip-path on ::view-transition-new(root)); Chrome, Safari 18+, Firefox 144+;
  falls back to the current 280 ms cross-fade. site.js only, no per-page bytes.
- #area/weight Scroll-driven reveals: replace the IntersectionObserver card fade and chart draw-in with
  animation-timeline: view() where supported (@supports), keeping the observer as fallback; Interop 2026 focus
  area, so Firefox/Safari parity should land this year. Could later drop JS bytes.
- #area/motion Return morph (case study -> its card on Back): needs a pagereveal listener in the head
  (~440 B gz per page); first take of run 209 pushed two reports over budget. Revisit after a report weight trim.
- #area/weight Speculation rules (prefetch, eagerness moderate) for same-site links: makes navigations, and so
  the view transitions, near-instant in Chromium. Inline JSON costs bytes on every page and GitHub Pages cannot
  send the Speculation-Rules header; same weight trade as above. Safari/Firefox only prototyping prefetch.
- #area/navigation On-this-page list marks the current section (#123): scroll-driven or observer-based
  aria-current on the TOC link; pairs with the existing reading bar.
- [x] #area/readability text-wrap: pretty on body prose: run 226 (lone last words 12 -> 0 at 1280, 8 -> 0 at 375).
- #area/motion Dead tokens: --motion-drift and --motion-ambient are unused (the hero constellation drift is no
  longer on the page); either remove them or bring back a hero motif with drift. Owner call.
- Not applicable today: animated <details> (interpolate-size, ::details-content) and @starting-style popovers;
  the site has no details, dialog or popover elements.

## After runs 215-220 (10 Dec 2026)
- [x] Theme toggle and print button moved into site.js (run 215): every page 770-870 B gz lighter; reports now 21,074 / 22,000.
- [x] Theme toggle circular reveal (run 216), feathered 48px edge (run 217, owner asked), choice saved at the click (run 219, fixes a run 216 race that run 218's gate caught).
- [x] Footnote back-links 44px tap boxes, layout unchanged (run 220; target_pages 3 -> 1).
- [waived] #area/touch Résumé contact chips stay 28px tall: owner kept the compact look (10 Dec). Do not raise again.
- [x] #area/readability NATD report notes 14-15 back arrow: no longer reproduces (11 Dec; arrows sit beside the last word at 375-1280).
- #area/motion Return morph (case study -> card on Back) is no longer blocked on report weight (926 B gz headroom after run 215; it needs ~440 B per page).
- #area/weight Scroll-driven reveals judged low value for now: same look, and no bytes saved while the observer fallback stays.

## After run 221 (10 Dec 2026)
- [x] Back morph (run 221): Back from a case study or essay moves its title back into its card (pagereveal, card pages only).
  Home falls back to a fade when scroll is not yet restored at pagereveal (card off-screen at first paint).
- [x] Flake: test_recording_pause_survives_theme_switch failed ~half the time since run 216 (hover tilt deferred
  past the reveal, Playwright stability retry scrolled the recording out of view). Test waits for the toggle to settle.
- #area/navigation "On this page" rail (#123): at >=1280 the inline TOC floats into the right margin, sticky,
  with the current section marked (aria-current=location). CSS float + sticky, ~0 bytes per page; marking in site.js.

## After runs 224-231 (11 Dec 2026)
- [x] Weight: clipboard.js only on pages with a copy button (run 229).
- [x] Content after the merged portfolio PRs: psych755 1.0.1 (225), MORNINGSTAR tests/licence/merge (227-228), RVL CLI (230), corpus v9.3 pin (231).
- #area/content Corpus report and appendix tables still describe v9.2; rebuilding them for v9.3 needs the v9.3 audit outputs.
- #area/weight Technical reports at 96% of budget (21,102 / 22,000); the inline SVG charts are 5.5 KB gz of the heaviest one.
- [x] Excellence: font split and variable Inter (236-237), lazy search index (238), responsive lead images (239), 680 px / 18 px measure (240), long sentences on 23 pages (241-248).
- #area/sentence Résumé: two Psychometric Digital Twin bullets over 35 words; regenerate the two-page PDF in the same run.
- #area/weight Heavy first loads left: mapreduce-reloaded 420 KB (poster images; lossless WebP alone does not cross 150 KB), langtons-ant 258 KB (video poster/preload), neuron-atlas 151 KB (1 KB over).
- #area/measure Eight pages have paragraphs under 45 characters a line (narrow cards/columns); check each before changing layout.
- #area/weight Quarto's base CSS (quarto-html-*.min.css, 3.5 KB gz on every page) holds layout rules the pages use; absorbing the needed ones into styles.css could drop the request. Cross-cutting: test figures, code wrapping and visually-hidden first.
- [waived] #area/weight Langton's Ant keeps autoplaying its 96 KB clip on load (240 KB first load): owner decision (12 Dec). Do not defer or gate the clip to pass the 150 KB bar.
- #area/weight Owner call: Newsreader opsz pinned would save ~18 KB on every page at the cost of optical sizing on headings.
