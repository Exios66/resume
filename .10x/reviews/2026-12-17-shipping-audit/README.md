# Recent shipping and presentation audit — 17 December 2026

Audited the twelve most recent PRs targeting `main`, #184–#195 (merged 15–17 December), against `c0c4773e87dea573445cab293eb352f6e58fb44e`. Read their descriptions, general comments, review bodies and all 56 inline threads; every thread connection and nested comment connection reported no next page. Historical green checks were not treated as a fresh verification.

**The deployed site matches the merged build: 142 of 142 files match by SHA-256.** See [deployment.json](deployment.json). The check fetched each tracked `docs/` path with `Accept-Encoding: identity` and compared it with `git show c0c4773e:docs/<path>`. The latest GitHub Pages deployment also identifies `c0c4773e`. No publishing drift was found. The fixes in this follow-up are separate from that deployed baseline and are not yet claimed shipped.

## Findings fixed in this branch

1. **Research qualifications were demoted to a footnote-sized column.** The unresolved [#188 review](https://github.com/Exios66/resume/pull/188#discussion_r4936590705) is valid on current main and live: coursework is 14 px muted text beside 17 px body copy at 1280 px. Note typography now requires the explicit `.split-note` class on the Projects audit note. Research keeps the split and divider, but both qualification paragraphs use body typography. The browser regression failed in both desktop themes before the fix; the before/after record proves equal size and color afterwards. Mobile typography stays unchanged.
2. **Direct integrity-test execution silently skipped six checks.** CodeAnt's general comment on #192 was still valid. Moving `unittest.main()` to the end makes direct execution run 22 tests instead of 16, including five source-claim checks and the analytics check. Pytest already discovered them; this was a direct-run coverage gap, not proof of broken analytics.
3. **The promised exact-four homepage assertion was only a subset assertion.** The #191 CodeAnt nitpick remains valid in `test_links.py`. Home now requires equality with the four selected destinations. The existing cover-count test provided additional protection; the live site itself already had the right four projects.
4. **The Clarity implementation plan still prescribed obsolete disclosure copy.** The #192 general nitpick was valid. The plan now matches the approved, shipped disclosure and its show-only-after-tag-load behavior. No analytics ID or tracking behavior changed.
5. **LLM Island's promised Lua registration regression was absent.** The resolved #189 thread did not correspond to a case in `test_site.lua`. Added assertions for its CreativeWork name/URL and its Claims Desk MCP / Wave Laboratory pager neighbors. Rendered-page coverage already existed.

These are focused review repairs, not a new visual experiment or a claimed hill-climb score improvement. Audit definitions and thresholds were left unchanged.

## Promise-to-delivery ledger

| PR | What is present on current main | Verification and remaining boundary |
|---|---|---|
| [184](https://github.com/Exios66/resume/pull/184) | Crypto Signal Research and Claims Desk pages/cards/covers/social metadata/pager; qualified RVL results; lazy search/media; lighter fonts | Current source-claim, integrity and browser checks; full audit. This pass does not recompute the original RVL experiments. |
| [185](https://github.com/Exios66/resume/pull/185) | Historical live-deployment evidence | Fresh 142-file deployment comparison replaces reliance on the old 134-file snapshot for today's delivery claim. |
| [186](https://github.com/Exios66/resume/pull/186) | Plain-language case-study openings, labels and definitions; deliberate larger budgets | Narrative/content tests and current page-budget checks. Specialist reports remain specialist; a passing phrase assertion is not a universal readability judgment. |
| [187](https://github.com/Exios66/resume/pull/187) | Completed degree, research evidence cards, synchronized résumé PDF | Source/PDF regressions and deployment hashes. Research's baseline error figures distinguish pooled, in-sample and cross-validated estimates. |
| [188](https://github.com/Exios66/resume/pull/188) | Wide galleries, lone-card side panels, home editorial rails; print role/search deduplication | The remaining Research typography defect is repaired here. Existing rail, print, search and image-quality validation fixes remain in source. |
| [189](https://github.com/Exios66/resume/pull/189) | Avis job, Telematics résumé entry, LLM Island, private Alignment-Gym description, published-as-developed capstone wording | Seven home cards were deliberately superseded by #191, not lost. LLM Island remains in development; no real-model results claimed. Lua gap repaired here. |
| [190](https://github.com/Exios66/resume/pull/190) | Claims Desk says status changes require confirmation and reports cost per task | Current Projects card and case study agree. Its Home card was intentionally removed by #191. |
| [191](https://github.com/Exios66/resume/pull/191) | Exactly Digital-Mailroom, Mailroom-ML, Neuron Atlas and Telematics on Home | Four live cards; tightened exact-destination assertion. |
| [192](https://github.com/Exios66/resume/pull/192) | Guarded Clarity loader/events, conditional notice, canonical Open Graph metadata, accuracy corrections | Analytics browser tests use interception; **real analytics is off because no ID is set**. Two missed general-comment fixes addressed here. |
| [193](https://github.com/Exios66/resume/pull/193) | Loss Ledger page/card/chart/metadata/search/pager; versions; level featured-card rows | 19-repository live release check, search exercised in the shared browser, page matrix and full suite. |
| [194](https://github.com/Exios66/resume/pull/194) | Mack/ODP table, interval-score comparison, prototype disclosure and survival-selection caveat | Re-fetched `results/results.json` at insurance-sql `39603c6`; checker: **47 checks, 0 mismatches**. Live external report and `#methods` load at 375 px with no horizontal overflow. Did not rerun dbt or the underlying statistical study. |
| [195](https://github.com/Exios66/resume/pull/195) | Session hook, guarded late setup, quoting/error handling, atomic env file and squash-policy documentation | Setup and hook regressions. Server enforcement followed this audit on 17 December 2026: repository settings now allow squash merges only (`allow_squash_merge=true`; merge commits and rebases disabled) and delete the branch on merge. The documentation and the setting now agree. |

## Presentation assessment

The existing design follows the approved 29 November direction: oversized Newsreader name, teal and deep-petrol surfaces, restrained magenta focal points, project-specific drawings, and four curated featured projects. It presents a coherent technical identity. The Research repair gives the actual skills equal prominence with the degree instead of making them look incidental.

The full baseline audit reports `polish_defects=0`, `experience_gaps=5`, `pages_over_budget=0`, and `excellence_gaps=7`. The five experience gaps are the retained repository-style titles, not missing imagery or metadata. The seven excellence gaps are four long page titles and three line-measure findings (Mailroom-ML 43 cpl, MapReduce 42 cpl, Wave report rounded to 45 cpl). These machine-dependent measurements differ from the previous five-gap report; no threshold was changed to hide the difference.

Baseline first-load transfer: median 120 KB, maximum 147 KB. Throttled-phone LCP: median 864 ms, maximum 1,404 ms. These are local lab measurements, not field-user performance guarantees. Research's change is readability and hierarchy, not a new aesthetic direction. A shorter Home introduction could bring project evidence forward on phones, but is a future editorial decision rather than an invented result or an unrequested replacement identity.

Shared-browser checks exercised the live theme toggle, Projects → Insurance anchor → Loss Ledger, the new methods section, lazy-index search for Loss Ledger (one index request, two matching pages), and the external report's methods anchor. Local Research theme switching was also exercised after the fix. No messages, forms or other external state were submitted.

## Verification

Exact command list and results are recorded below; all render/audit shells sourced `. .autoresearch-tools/env.sh`. `hc.sh` below means `scripts/hillclimb/hc.sh` from the repository root.

- `bash scripts/setup-agent.sh`; `scripts/hillclimb/hc.sh doctor`: pinned Quarto 1.10.19 and matching Python/Node Playwright 1.64.1; Chromium, Firefox and WebKit launch. Doctor ends **All tools present.** The second setup's final doctor overlapped a render's temporary removal of `docs/` and reported the built site missing; a subsequent standalone doctor passed. No missing dependency was bypassed.
- `bash autoresearch.sh`: complete baseline render, polish, KPI, excellence/speed/secondary-engine audit; [baseline.log](baseline.log).
- `RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/browser/test_browser.py -k research_coursework`: before change, **2 failed / 4 passed**, both failures at 1280 px; [research-before.log](research-before.log).
- `.venv/bin/python tests/python/test_site_integrity.py -v`: **16 → 22 passing tests**; [before](integrity-before.log), [after](integrity-after.log).
- `python3 -I .10x/reviews/loss-ledger-page/check_numbers.py .10x/reviews/2026-12-17-shipping-audit/loss-ledger-results.json projects/loss-ledger.qmd`: **47 checks, 0 mismatches**; [numbers.log](numbers.log).
- `"$QUARTO" render --quiet`: regenerated `docs/`; sitemap timestamp-only churn restored only after confirming the URL set did not change.
- `bash autoresearch.checks.sh`: **510 passed, 2,251 subtests passed; All checks passed**, plus Lua and 31 Node tests and 19 repositories' current release tags; [checks.log](checks.log).
- `AXE_PATH=.autoresearch-tools/node_modules/axe-core/axe.min.js node autoresearch.audit.cjs`: post-fix complete polish audit; [polish-after.log](polish-after.log).
- `.venv/bin/python scripts/hillclimb/kpi.py`: [kpi-after.log](kpi-after.log).
- `AXE_PATH=.autoresearch-tools/node_modules/axe-core/axe.min.js node scripts/hillclimb/excellence.cjs --skip speed,engines`: post-fix contrast, targets, text, measure, sentences and snippets; [excellence-after.log](excellence-after.log). Timing was not remeasured under concurrent tests; engine coverage comes from the matrix and gate.
- `hc.sh compare research-body-text --rev c0c4773e --pages research.html --widths 375,1280` with equal-size, equal-color, no-error and no-overflow assertions: **4 failing expectations before → 0 after**; [record](verify/research-body-text.json). Exact expressions are in the record. `VERIFY_OUT` and `SHOT_OUT` point to this directory's `verify/` and `shots/`.
- `hc.sh verify shipping-matrix --pages index.html,projects/index.html,research.html,resume.html,projects/loss-ledger.html,projects/llm-island.html,about.html --widths 375,768,1280 --engines chromium,firefox,webkit --expect 'overflow max <= 0' --expect 'errors count == 0' --expect 'failed count == 0'`: [matrix.log](matrix.log).
- `hc.sh verify projects-note --pages projects/index.html --widths 375,1280 --expect 'overflow max <= 0' --expect 'errors count == 0' --shots`: [record](verify/projects-note.json).

The first comparison incorrectly required 17 px at every width; the site's intended phone body size is 15 px. It failed at 375 px. The corrected assertion checks equal body typography rather than imposing a new size. [compare.log](compare.log) retains that failed attempt; it is not reported as a product failure or passing evidence.

## Evidence and limits

Research before/after and Projects captures are in `shots/`, at 375 and 1280 px in both themes. Screenshot review and final check counts are recorded in the follow-up completion note below. Records made during edits identify the tree as dirty; they prove the measured build, not an immutable clean-commit attestation.

### Completion note

All 12 curated captures were opened and reviewed: eight `research-body-text-{before,after}-chromium-research-{375,1280}-{light,dark}-01.png` and four `projects-note-after-chromium-projects_index-{375,1280}-{light,dark}-01.png`. The desktop coursework column is now equally legible in both themes, with no adjacent card displacement. Phone Research remains unchanged and readable. Projects preserves its secondary audit note and category chips. No private data appears in these captures; contact information elsewhere on the site is already public.

| State | Phone | Desktop |
|---|---|---|
| Research after, light | [375](shots/research-body-text-after-chromium-research-375-light-01.png) | [1280](shots/research-body-text-after-chromium-research-1280-light-01.png) |
| Research after, dark | [375](shots/research-body-text-after-chromium-research-375-dark-01.png) | [1280](shots/research-body-text-after-chromium-research-1280-dark-01.png) |
| Projects, light | [375](shots/projects-note-after-chromium-projects_index-375-light-01.png) | [1280](shots/projects-note-after-chromium-projects_index-1280-light-01.png) |
| Projects, dark | [375](shots/projects-note-after-chromium-projects_index-375-dark-01.png) | [1280](shots/projects-note-after-chromium-projects_index-1280-dark-01.png) |

Final matrix: **126 cases / 378 expectations, zero failures**. Post-fix metrics: **polish 0, experience 5, excellence 7, over-budget pages 0**. Projects HTML is 26,986 gzip bytes against 28,000 (baseline 26,979); CSS is 14,654 bytes against 20,000 (baseline 14,646). The full gate ran on the final source and generated-output tree; later edits only completed audit documentation. `git diff --check` passes. Detailed review dispositions: [review-dispositions.md](review-dispositions.md).

No physical phones/tablets, native Safari/iOS, screen readers, physical international keyboards or real translation services were tested. AltGr, translation and media pauses in the gate are simulated. The all-page suite is primarily Chromium; the explicit seven-page matrix covers all three engines, not every page and interaction in each engine. External experiments were not all rerun; numerical validation here is the pinned Loss Ledger results plus existing content regressions and current release tags. LinkedIn's authenticated preview and real Clarity collection were not tested. Older roadmap issues and open PR #177 are not declared complete by this recent-batch audit. Owner-controlled title, employment and research-provenance questions remain as recorded in the handoff. Repository settings were changed during this follow-up to allow squash merges only, with branch deletion on merge.
