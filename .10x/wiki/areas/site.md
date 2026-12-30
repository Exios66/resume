---
title: Site
summary: What pages exist, where their sources live, how the site deploys, and the analytics switch.
tags: [area, site]
updated: 2026-12-28
---

# Site

A Quarto portfolio for Jack J. Burleson at https://exios66.github.io/resume/ (repository
Exios66/resume). Layout in full: [README.md](../../../README.md) and
[BUILDING.md](../../../.github/BUILDING.md).

## Pages and sources

| Page | Source |
| --- | --- |
| Home | `index.qmd`: hero, seven featured projects, Explore, forecast accuracy, research questions |
| About, Research, Résumé, Search, 404 | `about.qmd`, `research.qmd`, `resume.qmd`, `search.qmd`, `404.qmd` |
| Projects | `projects/index.qmd` (13 full cards by group, 4 compact ones under More work) and 20 case studies ([Projects](../projects.md)) |
| Writing | `writing/` |
| Owlcot terminal (on #207 only) | `emergence.qmd` ([Studies in Emergence](emergence.md)) |

Shared parts: `partials/layout/` (head, scripts, skip link), `partials/covers/` (generated cover
SVGs), `partials/diagrams/` (per-project diagrams), `partials/emergence/` (on #206). Styles are one
`styles.css`; behaviour is `assets/js/site.js` plus page scripts.

About closes with the GitHub profile sign-off after the museum card. The words and email link live
in `about.qmd`, and the profile signature paths in `partials/layout/_about-signature.qmd` follow the
site theme through `currentColor`.

## Tooling folders

`scripts/filters/` and `scripts/build/` ([Build](build.md)), `scripts/hillclimb/`
([Hill-climb](hillclimb.md)), `scripts/content/` (number checkers), `scripts/evidence/`
([Evidence](../evidence.md)), `scripts/wiki/` (this wiki's graph), `tests/{lua,node,python,browser}/`.
Agent configuration: `.claude/` (hook, skill, hill-climb agent), reviewer bots in `.coderabbit.yaml`
and `.codeant/`, which skip `docs/` and generated files ([Reviewers](../reviewers.md)).

## Deploy

GitHub Pages builds from `main:/docs` (legacy build). A squash merge to `main` deploys. Confirm by
comparing file hashes with what is served ([Workflow](../workflow.md), step 8).

## Analytics

Microsoft Clarity is wired in but off until the owner sets
`<meta name="clarity-project" content="…">` in `partials/layout/head.html`. It loads only on
`exios66.github.io`, never under Global Privacy Control or Do Not Track, and sends four click
events (résumé PDF, GitHub, LinkedIn, email). The footer note shows only when it loads. The LinkedIn
Featured UTM link is in BUILDING.md, "Visitor analytics".

## Openings and small drawings

The Projects and résumé footer scene (`assets/projects/`) is a 27-second film of Hermes's coffee break on a wall of dots, in a
loft over a future city, part Madison and part Las Vegas. `owlcot-scene.js` paints any moment of it small, as a pure function of time (`paint`), at
night in the dark theme and by day in the light one; camera shots, cues and drawing all live there. Pure pink is kept
for the coffee's hearts; the city's signs stay a shade under it. `owlcot.js` turns that brightness into dots, adds the
glow, and plays it in view with a pause button, a still for reduced motion and system colours when they are forced. It
loads the scene as the reader comes near. `tests/node/owlcot-*.test.cjs` (seven files, by what each protects) check the loop, the still and the dot grid
without a browser. The two pages share the player and film. Edit the local figcaption and optional `data-start-ms` on either figure to customize its opening. The monitor carries the Morningstar title above a chart that climbs to a star (`climb`) as he types. Both are off the screen from `T.dark` until the loop restarts. `sharp` sets words on whole dots at any zoom, and frames under 219 dots take the narrow face. All three sips use the same rim pivot in `drink`. Each beat of a flight (`crossing`) starts from the pose the last one ends in. The plaque carries the About page's signature (`signature`), which the player cuts in finer dots (`engrave`). `city` draws the skyline from `LANDMARKS`, `sphere`, `lake` and `spectacle`. The window turn leaves the cup on the sill until Hermes faces it again.

- A case study without an opening screenshot starts with `::: {.page-cover cover="<slug>"}`: its card's drawing as a 3:1 band, which the
  card grows into on browsers with cross-page view transitions. Then one primary button.
- `figure.diagram.diagram-compact` (Research) is a 340-unit drawing that fits a phone and never scrolls. `.with-figure` puts it beside
  its text from 1140 px.
- `kind="interval"` charts take the full column, with each bound beside its cap and the mean above its dot.
- Prose is in American English. Quoted titles keep their own spelling.
