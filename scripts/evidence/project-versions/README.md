# Project versions: Mailroom-ML 0.3.1 and Neuron Atlas 1.0.0 (2026-12-18)

`python3 scripts/build/check_versions.py` failed on main `e6ffb77` after two linked repositories published releases:
LLM-Mailroom-Services/mailroom-ml v0.3.1 and Exios66/LLM_Viz v1.0.0. This branch shows both versions on the case
study, the projects card and the home card, and brings the Neuron Atlas wording in line with what LLM_Viz 1.0.0 validated.

## Captures

[Original review set](https://github.com/Exios66/resume/tree/36c6380426e9897183dee69d295f002c3484d244/.10x/reviews/project-versions-2026-12-18)

Chromium (Playwright), deviceScaleFactor 2, 900 px tall viewport, theme set through `localStorage.theme` and the
matching `prefers-color-scheme`. Each card waits until its scroll-reveal fade has finished and every stat value has stopped
counting up, so the captures show the settled state.

- `after/` (this branch's render), at 375 and 1280 px in light and dark:
  - `after-home-{mailroom-ml,neuron-atlas}-*`: the home page's featured cards
  - `after-projects-{mailroom-ml,neuron-atlas}-*`: the projects index cards
  - `after-case-{mailroom-ml,neuron-atlas}-*`: each case study's title block with the version tag
  - `after-neuron-atlas-at-a-glance-*`: the changed stat label (41 is close to the 32 that chance would give)
  - `after-home-featured-grid-*`: the whole featured grid, to check row heights
- `before/` (main's committed `docs/`): the same cards and grids, with no version tag

Card heights in the featured grid (px), main and then this branch: at 1280 px, 290, 388, 388, 388 on both, so the desktop row
does not change. At 375 px, the Mailroom-ML and Neuron Atlas cards go from 316 and 292 to 355 and 332, one tag line each,
the same as Telematics (355).

`shoot.cjs` and `grid.cjs` reproduce the captures: serve `docs/` (for example `python3 -m http.server 8765 --directory docs`),
then run `node scripts/evidence/project-versions/shoot.cjs http://127.0.0.1:8765 <outdir> <label>` and `node scripts/evidence/project-versions/grid.cjs http://127.0.0.1:8765 <outdir> <label>`.
