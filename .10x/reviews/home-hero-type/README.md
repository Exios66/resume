# Home hero: the name set to the frame, 18 December 2026

Owner brief: make the UI unique, bold and fitting the site. Design notes and the rejected options are
in `.10x/specs/2026-11-29-bold-redesign.md` (section "2026-12-18").

## What changed

`styles.css`, Home section only. The name is sized with container-query units to the hero's width at
every viewport. At 960 px and up the hero is a two-column grid: the name across both columns; role,
lede and actions on the left; the contact details flush right in a 16rem column. Below 960 px the
single-column layout is unchanged apart from the larger name.

## Measurements (`docs/index.html`, after `document.fonts.ready`)

| Engine | 320 | 375 | 768 | 1280 px | Lines | Page overflow |
|---|---|---|---|---|---|---|
| Chromium | 263 / 280 | 320 / 335 | 708 / 720 | 1102 / 1120 | 1 | none |
| Firefox | 266 / 280 | 323 / 335 | 715 / 720 | 1112 / 1120 | 1 | none |
| WebKit | 254 / 280 | 304 / 335 | 654 / 720 | 1017 / 1120 | 1 | none |

Name width / hero width in CSS px. WebKit sets Newsreader's optical sizes narrower, so the name fills
about 91% of the frame there.

## Captures (Chromium, `hc.sh shot`)

`before-index-1280-light.png`, then `index-{375,768,1280}-{light,dark}.png` and `index-1024-light.png`.
All eight were opened and reviewed. They show only public site content.

## Checks

- `VERSIONS_OFFLINE=1 bash autoresearch.checks.sh`: 510 passed, 2,251 subtests passed. The version
  check was skipped because Mailroom-Corpus-EDA released 9.3.1 upstream and its pages show no version
  yet; that content update is left for the owner.
- `bash autoresearch.sh`: `polish_defects` 0, `excellence_gaps` 5, `experience_gaps` 5,
  `pages_over_budget` 0, `gz_home` 10,280 / 16,000, the same as the parent commit.
