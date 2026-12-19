> Archived on 19 December 2026, after #205, and no longer edited. The current state is [`.10x/wiki/now.md`](../wiki/now.md) and the condensed timeline is [`.10x/wiki/history.md`](../wiki/history.md). Paths under `.10x/reviews/<folder>/` below now live on the `evidence` branch at `reviews/<folder>/` (`git show origin/evidence:reviews/<folder>/README.md`).

# Handoff

## Recent shipping audit (17 December 2026, follow-up branch)

PRs #184–#195 are on main at `c0c4773e`, and 142/142 deployed files match it. See `.10x/reviews/2026-12-17-shipping-audit/README.md` for the promise ledger, current verification and reviewed screenshots. Follow-up repairs in this branch address the remaining Research typography finding and missed test/documentation findings; do not call them shipped until merged. The current excellence measurement is 7, not the historical 5 (four titles and three line-length findings on this machine). Clarity still needs a real project ID; repository settings now allow squash merges only, with branch deletion on merge. For stacked PRs, GitHub retargets an open child to `main` when its parent branch is deleted; the rebase procedure uses the noted `origin/<child>` tip and old parent commit SHA, not the deleted branch ref, so it still applies. No older roadmap issue or open #177 scope is declared complete by this audit.

Read `AGENTS.md`, `.github/BUILDING.md`, `scripts/hillclimb/README.md`, this file, `.10x/status.md`, and the live issue before editing. Run `bash scripts/setup-agent.sh` once per worktree and source `.autoresearch-tools/env.sh` in every render/audit shell. Doctor must end with `All tools present.`

## Current state (2026-12-17)

Branch `claude/loss-ledger-m3a`: the Loss Ledger case study reports insurance-sql M3a (Mack against the ODP bootstrap) and pins 39603c6. When insurance-sql M3b lands (reported-incurred chain-ladder, Bornhuetter–Ferguson, Cape Cod), re-pin the page, add the new methods to the comparison table, and extend `.10x/reviews/loss-ledger-page/check_numbers.py` from that commit's `results/results.json`. Run it against the pinned results file before opening the PR.

## Current state (2026-12-16)

Branch `claude/sweet-shannon-wcsgcl`, PR #192. It contains:
- Microsoft Clarity analytics, inert until the owner adds a project ID. See "Visitor analytics" in `.github/BUILDING.md`, which also gives the UTM link to use on LinkedIn Featured.
- `og:url`/`og:type` on every page.
- An accuracy and consistency sweep checked against all 18 project repositories.

Next steps:
1. The owner creates a Clarity project and sends the ID.
2. Set `<meta name="clarity-project" content="…">` in `partials/layout/head.html` and render. The browser tests already cover the loader with a test ID.

Open owner questions are listed in `.10x/status.md` and the PR body.

## Current state (2026-12-15, deployed)

Segment 27, the two new projects (Crypto Signal Research, Claims Desk MCP) and the RVL slice wording are on `main` (`b6f1a66`, PR #184) and live. Proof that GitHub Pages serves this build (134/134 files by hash, live verify records, screenshots) is in `.10x/reviews/deploy-segment-27/README.md`. Review dispositions are in `.10x/reviews/review-184/README.md`. Before the next deploy, compare every `docs/` file on `main` with what Pages serves: for each file, check that `git show origin/main:docs/<file> | sha256sum` equals `curl -s --compressed https://exios66.github.io/resume/<file> | sha256sum`. Then run `hc.sh verify <name> --url https://exios66.github.io/resume/ …`. Live Firefox cannot run from a container whose HTTPS proxy CA Firefox does not trust; do not disable TLS checks to get around this. On a recording page, a live `failed count == 0` check fails on a benign `net::ERR_ABORTED`: the browser cancels the visible take's `.mp4` once its metadata loads. Keep a request check anyway. Combine `failed count <= 1`, no resource-timing entry with `responseStatus >= 400`, and `readyState >= 1 && !error` on the visible takes, and confirm that the one failure listed is the take's own `.mp4` (as in `records/live-posters-requests.json`). Next segment: fix the measure bar for nested lists (MapReduce artefact). The four long titles and the résumé bullet need the owner.

## Current state (2026-12-15)

Branch `claude/inspiring-newton-xjsra5`, segment 27 at `excellence_gaps=6` (run 228, `2887fe1`), merged in #184 (see above). Progress table and what is left are in `.10x/metrics.md` ("Progress in segment 27"). Every page is under 150 KB first load and 2.5 s LCP; keep it so: a new lead screenshot gets WebP variants from `scripts/build/make-srcset.py` plus `resources:` front matter (Quarto does not copy srcset files on its own), a new recording uses `data-poster` with `preload="none"`, and fonts are re-cut with `scripts/build/make-fonts.py` (`--mono --skip-newsreader` for code). The six left need the owner (titles on home, NATD, NATD report and Psychometric report; the résumé bullet with the PDF) or a bar fix at a new segment (nested list items in `measure_pages`). Next by `hc.sh next`: weight, now the gzip budgets (projects index 96%, case study 98%, technical report 99.7%). Stretch bars to promote at the next segment: LCP ≤ 1.8 s, first load ≤ 100 KB.

## Current state (2026-12-10)

Segment 26, runs 208–214 (motion), merged in #181 (`1941385`). Every #122 code task now has a browser assertion, and the owner approved the Wave Laboratory ride, so runs 212–214 gave all 15 covers motif life: `life(kind, body)` in `scripts/build/make-covers.py` wraps one focal element in `<g class="cv-life cv-<kind>">`, and `styles.css` ("Motif life") gives nine kinds their keyframes. Add a cover's motion by choosing a kind there; never hand-edit the SVGs (`test_covers_match_their_generator`). Card ids differ from slugs for natd, llm-personas, degen-llms and telematics-risk. The issue stays open for the hero drift, which the current home page no longer has (owner call). Weight is the constraint for anything in the page HTML: the RVL and Psych Twin reports are at 99.6% of 22,000 gz, which is why the Back-navigation title morph and speculation rules wait. The ranked motion and polish backlog is the last section of `autoresearch.ideas.md` (snapshot in `.autoresearch/`). For transition evidence, freeze view-transition animations at one shared time (`document.getAnimations()` on `::view-transition-*`), not per-animation percentages.

## Current state (2026-12-01, night)

Segment 26 at `excellence_gaps=126` (run 206). E1 (≤ 120) needs six more pages: the three 44 px target pages (footnote back-links on MapReduce and the NATD report, résumé contact chips) and short meta descriptions (25 pages) are the nearest. The checks now need GitHub for `check_versions.py`; when a project publishes a new release tag the gate fails until its `[Version X.Y.Z]{.tag .status}` is updated on the case study and the projects card.

## Current state (2026-12-01, later)

Segment 26 scores `excellence_gaps` (170 at run 203) with gates `polish_defects=0` and `experience_gaps=5`. The benchmark now takes about 4.5 minutes (render, audit, KPI, excellence). Next levers, in expected yield: the .84rem small step and .75rem labels to 14 px (44 pages; check the phone nav still fits at 320–390 px, and tables at .84rem), fonts under 100 KB (44 pages: subset Newsreader, check Inter 700 use), short meta descriptions separate from the on-page summary (25), then measure and sentences. Owner calls worth asking before they land: the deeper teal from run 202 (reversible in two tokens), and whether case-study ledes may get a shorter meta description.

## Current state (2026-12-01)

Branch `claude/laughing-gates-qnqal9`, segment 24 (runs 195–200), pushed. It merges open PRs #178, #176 and #177 into one build. #177's branch (`claude/focused-faraday-talpbn`) is still being worked on; when it lands, the overlap is its own history, so expect clean merges except `docs/` (re-render). Its open review findings (evidence paths, forced-colour lower whisker, paired-difference caveat on RVL Wilson intervals, two tick-collision edge cases in `charts.lua`) were left to that branch. Telematics Risk Model is checked against telematics-risk `bb0f641`; update the page if that repository regenerates its reports again. Next by `hc.sh next`: weight (RVL report 99% of budget), then interval-chart desktop width (see the ideas file).

## Current state (2026-11-28)

Branch `claude/magical-babbage-0xtnx7`, segment 21 (runs 106–116), pushed, no PR yet. Start a session with `hc.sh restore`, `hc.sh status`, then `hc.sh next`: it ranks improvement areas from the ledger, the latest full `hc.sh probe` record, page weight and tagged backlog items. Re-run `hc.sh probe` every few keeps and at a segment start; log runs with `"area"` in the ASI. Current ranking after run 116: type 79% (next: fold the .88–.93rem cluster; hero "•" vs "·" separators; Explore tile title face), focus 16% (`focus_unseen=13`: a chart's first mark is pre-highlighted, so focusing it shows nothing new), weight 4% (case study 99.5%, projects index 94%). Open probe refinement for its own commit: `row_misalign` should compare where a title meets its kicker. Owner call: the phone home hero is seven centred lines; only a shorter lede fixes it.

## Current state (2026-11-26)

Branch `claude/magical-babbage-0xtnx7`, runs 90–96 (segments 18–19), pushed, no PR yet. Content-truth pass: each project page was checked against its repository and stale snapshot/grep counts were replaced by test runs made on 26 November (see `.10x/status.md`). MapReduce-Reloaded is now presented as core complete with the `8f0ddb9` rerun; the audit commit `ca18fe4` moved `inspectMapReduceEvidence` to those values. Hedging walls were cut on AeroGlobe, the projects index, Neuron Atlas (no internal issue numbers) and Degen. Upstream issues for the owner: one failing Corpus EDA test, one ruff finding in mailroom-ml. MapReduce case study is 19,697 / 20,000 gzip, so an E7 chart needs a weight trade.

## Current state (2026-11-25)

`main` is merge `b1d38f5`. #160, #161, #163, #164, #165 and #144 are merged. There is no open pull request. Recorded `experience_gaps` is 5 and `polish_defects` is 0. MapReduce is 19,711 / 20,000 gzip bytes after the phone chart. The projects index is 24,305 / 26,000.

Shipped since the 20 November note: craft keeps for wrapped headings, timeline nodes and the phone degree break (#165); phone-width chart drawings, the two-row phone header, full-size screenshot links and Wave Laboratory subscripts (#144). Social cards from run 73 are on main. Explore is four home tiles. Motion tokens, hero drift, chart draw-in and the theme cross-fade are on main.

Still open, with the acceptance that is not done: #118 motif signoff, #120 owner contact sheet, #121 remaining layout tasks (owner titles approved 18 Dec 2026 and applied in #205), #122 hero drift (owner call), #123 single-row header, active section mark, category chips, no-JS filter and motif pager, #124's remaining chart kinds, #125's content issues plus forced-colour and device checks, and #126 until its L4 acceptance is met (#205 brings `experience_gaps` to 0; the judged indicators remain). Also #33, #71, #76 (entries listed, attribution wording not), #84, #106, #112, #143, #153 and #166. Do not invent titles, employment or the RVL-CDIP cost sentence.

The 12 November paragraph below that calls #144 an open PR, and the remaining-work line that says #120 still needs cards, are out of date. #144 is merged. The cards exist. The owner contact sheet does not.

GitHub issue checkboxes were not updated in the 25 November pass: the app token returned `403 Resource not accessible by integration` for issue edits and comments. Trust this file and `.10x/status.md` over an unchecked box that this section marks shipped.

## Current state (2026-11-20)

Quality levels live in `.10x/metrics.md`. **L1 (measured Track 1) is held** at `experience_gaps=0` since #205 applied the owner's approved project titles (approved 18 Dec 2026). The research loop grades **L2 craft** next: judged motion/aesthetics and weight pressure, not a further drop in `experience_gaps`. Design-stack keeps through run 86 cover Track 2 tokens, hero drift, theme cross-fade, Explore tiles, chart draw-in, and phone/print hardening; #122 residual tasks (page transitions, motif life, stat count-up, matrix test) remain.

Project stage was checked against the source repositories, not guessed. AeroGlobe and MapReduce-Reloaded keep their "in active development" kickers and now also carry a WIP tag on the project index and the case study. AeroGlobe's planned list no longer says the logbook, time-zone overlay, history panel and route search are unbuilt; the README at `a011ff7` (8 November 2026) describes them as built, and the page says they were not re-run here. The appendix checklist matches that split. A real historical day is still not claimed on the live site. MapReduce charts stay the 11 November `def9c62` snapshot. The caveat records the later README summary at `6d93f33`, with the 3.7× word-count figure from E0 at `3a907de` (the other experiments in that README ran at `8f0ddb9`) and the planned section no longer says E7 was never run. AeroGlobe's narrative stays the 23 October snapshot; its 282 declarations and 8,090 TypeScript lines stay the 30 October recount. Wave Laboratory's October grep count stays; the README at `261979b` reports 632 passing tests, not re-run here. Neuron Atlas findings stay the 6 November review; `main` later moved to `7d15c18`. The corpus report still describes `v9.2`; the analysis README at `aed84818` still pins that loader, and `v9.4` is not called staged.

MapReduce sits in the **red** case-study weight band (19,711 / 20,000) after the phone-width chart drawing. Projects index is yellow (24,305 / 26,000). Prefer weight-neutral CSS and shorter copy before raising budgets again. `kpi.py` and `test_page_budget.py` share `scripts/hillclimb/page_budgets.py`.

Per-project Open Graph cards shipped in hill-climb run 73 (`e128dee`): `projects_without_own_social_card=0`. Owner contact-sheet signoff is **L3**; do not invent display titles (#121).

On 15 December 2026 the owner confirmed the Avis Budget Group driver and logistics job, which is now on the résumé, and the regression no longer bars that name. It still forbids `Jan 2026 – Present`. #71 stays open for the Wisconsin Union role and the Meijer date split.

`.github/BUILDING.md` no longer claims invisible HTML TODOs in the sources; those comments are gone and open gaps stay on the issues.

Next priority by level: **L2** residual #122 and weight-safe craft; **L3** #121 titles, #118 motif confirmation, #120 OG signoff; then #153 and content issues #71/#76/#84/#112.

## Current state (2026-11-12)

#119 shipped in #148 (merge `2b11221`). Wave Laboratory and Neuron Atlas lead with existing real captures; `site.lua` sizes local content images from their headers, with lead-image eager loading above the first section heading and lazy loading elsewhere. Current `experience_gaps=19`; this does not mean #126 is complete.

#146, #147 and #148 merged to main on 2026-11-12 (merge commits `21ecacc`, `d743cb8`, `2b11221`). The private-research wording, RVL-CDIP hosted-study links and lead-capture/image-loading behavior are all in main; keep them when re-rendering.

Next priority: #120 social cards, #121 display titles/layout, #118 motif signoff, residual #122–#125 tasks, #126 milestones (its experience-scored ledger/benchmark tooling is shipped; start the experience segment and baseline before experience-scored keeps), and #153 ELIZA-Terminal refinement for Parkside inclusion. The older batch notes below describe historical contributions. #138–#142 and #145–#148 have since merged; #130, #136, #137 and #119 are closed with evidence. #114 is closed after its remaining content shipped in #146. #144 is another open PR with phone chart/header and full-size raster-link changes; shipped #148 does not duplicate those features.

## Implemented batch

#131 adds project JSON-LD; #132 enforces transfer budgets; #133 aligns three-engine setup and verification caches; #134 adds slash search with progressive shortcut metadata; #135 groups supporting files and fixes diagram label collisions; #129 adds the MapReduce status recording and preserves motion preferences/manual pauses. The batch merges in that order with merge commits. Use GitHub for actual merge state rather than assuming an open historical PR has shipped.

All CodeAnt inline findings and general nitpicks in this batch were inspected, including duplicate no-script ARIA and manual-pause findings. Valid defects were fixed and verified; the old missing-rendered-schema concern was already superseded by current HTML. Summary nitpicks cannot be resolved as threads: PR dispositions and `.10x/reviews/pr-review-followup/README.md` record the result. CodeRabbit's later docstring-only warning was fixed and carried through the stack.

Evidence from review follow-up is under `.10x/reviews/pr-review-followup/`; diagram evidence is under `.10x/reviews/psych-twin-label/`; existing video evidence is under `.10x/reviews/track4-b/`. Keep evidence outside docs/. The checked-in source recording includes its already-public workstation hostname. No private session URLs belong in public PRs, issues or logs.

## Remaining work and boundaries

- The approved design remains `.10x/specs/2026-11-10-portfolio-experience-v2-design.md`. Owner priority is Track 1 first. #118 retains motif redraw/signoff work; diagram collision repair does not complete that visual review.
- #119 shipped in #148, with real lead screenshots, intrinsic dimensions/lazy loading and delayed-image geometry checks. #120's cards are on main (1200×630, one per project); the owner contact sheet is still open. Set matching image-alt when a motif changes and regenerate the card.
- #121 display titles and remaining layout decisions need the owner. Do not invent replacements or project results.
- #123 slash shortcut is implemented, but the phone header, full active section rail, category/filter work and motif-bearing project pager are not completed by this batch. Existing report/appendix TOCs and plain project pager links should not be rebuilt blindly.
- #124 has the diagram regression and #115 recording contribution; chart conversions, new chart kinds and other visualisations remain. Existing chart restyles require the owner's draft review as specified in #124.
- #125 structured data, transfer budgets and secondary-engine setup/tests are implemented. Broader content, forced-colour coverage and owner phone/tablet checks remain; close only the shipped subtasks.
- #122 video behavior now follows live reduced motion, visibility and manual pause. This does not complete the roadmap's motion scale, transitions, motif/chart animation or print/forced-colour matrix.
- #126 is at experience_gaps=19 on main (124 before #148). Its experience-scored ledger/benchmark tooling is shipped in this PR: the segment config names the scored metric, `autoresearch.sh` prints both metric sets, and a `polish_defects=0` gate is enforced on keeps. Start the experience segment and baseline before experience-scored keeps.
- #130 and #137 were completed by #138; #136 was completed by #142. The issue closures cite their evidence.

## Verification and shipping

Use the command map for focused checks and `bash autoresearch.checks.sh` after behavior changes. Before this documentation update, combined behavior passed 285 tests/634 subtests plus 28 Node tests and Lua checks; later docstrings passed four focused browser cases. Final integration results and issue dispositions belong in the shipping report. Do not claim prior branch checks ran on a later main merge commit.

For authorized PR merges, confirm current head/checks, squash-merge with --squash and --match-head-commit (titles end in the PR number), then rebase, retarget and verify the next layer as AGENTS.md describes. Older history includes merge commits; new merges never use them. Keep branches while downstream PRs use them. Close complete issues after shipping; update partial tracks with actual merged PRs, evidence and remaining scope. App-native PR watchers should be stopped on handback.
