# Pre-deploy verification: segment 27 and the two new projects

Date: 2026-12-15. Head `00b71c0` on `claude/inspiring-newton-xjsra5`, 16 commits ahead of `main` (`8772e29`), which is
what https://exios66.github.io/resume/ serves (same `styles.css?v=3e3156c9f5`; the new project pages return 404 there).

## Integration of the new projects (Crypto Signal Research, Claims Desk MCP)

Checked in the build: a card in its group on the projects index (Quantitative finance; LLM agent design), a cover
with motif life, a social card (`assets/og/<slug>.png`), structured data, the sitemap, the search index, the
previous/next pager chain, links from neighbouring case studies, and the release-version check (17 repositories).
The home page's four featured projects, the About interests and the résumé are owner-curated and were not changed.

| Record | What it shows | Result |
| --- | --- | --- |
| `records/deploy-search-claims-desk-mcp.json` | Searching "Claims Desk MCP" lists its case study, 375/1280, light/dark | 4 cases, 12 expectations pass |
| `records/deploy-search-crypto-signal-research.json` | Searching "Crypto Signal Research" lists its case study | 4 cases, 12 expectations pass |
| `records/deploy-index-cards.json` | Both cards link from the projects index, no overflow, no errors; Chromium, Firefox, WebKit | 12 cases, 60 expectations pass |
| `records/deploy-new-projects.json` | Both case studies: one h1, a pager, no overflow, no errors or failed requests; three engines | 24 cases, 120 expectations pass |

Screenshots: `shots/` (Chromium and WebKit, 375 and 1280, light and dark, top of each case study).

## Gate on the head

`. .autoresearch-tools/env.sh && scripts/hillclimb/hc.sh doctor` → All tools present.
`scripts/hillclimb/hc.sh checks` on `00b71c0` → 472 passed, 2,141 subtests; All checks passed (includes the live
version check). `hc.sh verify-evidence N --strict` for runs 216–228 → every record consistent.

## Live verification after the merge (#184 → `main` at `b6f1a66`)

PR #184 was merged with a merge commit pinned to head `6cb6af7`. GitHub Pages ran "pages build and deployment" for
`b6f1a66` and it completed with success (2026-12-15 09:57 UTC). Every record below except `deployed-firefox-4pages.json` ran against
https://exios66.github.io/resume/, not the local build.

- **Bytes.** Every one of the 134 `docs/` files on `main` (HTML, CSS, JS, JSON, XML, fonts, images, recordings, PDF)
  was fetched from the live site and compared by SHA-256 with `git show origin/main:<file>`: **134 match, 0 differ**
  (run twice, after the deploy and again before this note).
- **Wording.** `curl` of the live pages shows the corrected RVL text ("overlap with the tuning pages was not checked")
  and the new Claims Desk MCP meta description.

| Record (`hc.sh verify … --url https://exios66.github.io/resume/`) | What it checks | Result |
| --- | --- | --- |
| `records/live-weight.json` (Chromium) | MapReduce, Neuron Atlas, Wave Laboratory and the search page at 375, light/dark: no search-index, recording or old code-font requests on load; no errors or failed requests | OK, 8 cases, 40 expectations |
| `records/live-search-claims.json` (Chromium) | Searching "Claims Desk MCP" lists its case study, 375/1280, light/dark | OK, 4 cases, 12 expectations |
| `records/live-posters-loaded.json` (Chromium) | Recordings scrolled into view get a poster and metadata (`readyState ≥ 1`, no media error); the hidden theme take gets none | OK, 8 cases, 24 expectations |
| `records/live-new-projects-cw.json` | Projects index, Claims Desk MCP, Crypto Signal Research and RVL-CDIP: one h1, no overflow, no errors or failed requests; Chromium and WebKit, 375/1280, light/dark | OK, 32 cases, 128 expectations |
| `records/live-new-projects.json` | The projects index, Claims Desk MCP and Crypto Signal Research pages, with Firefox added | **Failed, Firefox only**: 60 of 144 expectations, all in Firefox cases. Firefox does not trust this container's HTTPS proxy CA (`SEC_ERROR_UNKNOWN_ISSUER`), and TLS checks were not disabled. The Chromium and WebKit cases in this record pass. Firefox coverage comes from `records/deployed-firefox-4pages.json` instead (next row). |
| `records/deployed-firefox-4pages.json` | Firefox on the local build at `e5d776e`, whose `docs/` equals `b6f1a66`'s (`git diff --quiet b6f1a66 e5d776e -- docs`). That `docs/` matches the live files by hash (above). It covers all four pages of the live Chromium/WebKit record, at 375/1280, light/dark, with the same four expectations | OK, 16 cases, 64 expectations |
| `records/live-posters.json` | First poster check, requiring zero failed requests | **Failed**: in all 8 cases Chromium logged one `net::ERR_ABORTED`, always for the take visible in that theme (`mapreduce-status-light/-dark.mp4`, `langtons-ant-highway.mp4`): the browser cancels the media request once it has the metadata `preload="metadata"` asked for. `curl` gets 200 for each file and 206 for a byte range. `live-posters-requests.json` (next row) keeps a request check rather than dropping it. |
| `records/live-posters-requests.json` | The same pages after scrolling to the recording: visible takes have `readyState ≥ 1` and no media error; no resource came back with HTTP status ≥ 400; at most one failed request; no console errors | OK, 8 cases, 32 expectations. In every case the one failed request is that theme's own `.mp4` (`ERR_ABORTED`); nothing else failed |

Live screenshots in `shots/live-*.png` (opened and reviewed): Claims Desk MCP at 1280 light and Crypto Signal
Research at 1280 dark in Chromium, the projects index at 375 dark in WebKit, and the RVL-CDIP "At a glance" card at
375 light in Chromium, showing the qualified check-slice wording. `shots/deployed-firefox-*.png` is the same card in Firefox at 375 dark, from the local run of the deployed `docs/`.

Not checked live: Firefox (proxy CA, above; checked on the deployed `docs/` locally instead), WebKit for weight, search and recordings (Chromium only), real phones and tablets, screen readers, iOS Safari 13 and older (no WebP).
