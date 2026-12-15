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
