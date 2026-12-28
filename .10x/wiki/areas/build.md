---
title: Build
summary: How Quarto, three Lua filters and post-render.py turn the sources into docs/, and the rules that keep it light.
tags: [area, build]
updated: 2026-12-28
---

# Build

`"$QUARTO" render` (Quarto 1.10.19, from setup) reads [_quarto.yml](../../../_quarto.yml) and writes
`docs/`, which GitHub Pages serves. Never edit `docs/` by hand. Full pipeline:
[BUILDING.md](../../../.github/BUILDING.md), "How it fits together".

## Filters (`scripts/filters/`)

| Filter | Does |
| --- | --- |
| `charts.lua` | Draws charts from data blocks into accessible SVG; titles, labels, source decimals |
| `site.lua` | Navigation markup, JSON-LD, image sizes from file headers, eager lead image, lazy later images |
| `tables.lua` (post-render) | Sizes tables by content, keeps dates and tallies on one line |

Tests: `"$QUARTO" pandoc lua tests/lua/test_site.lua` and `tests/lua/test_charts.lua`.

## post-render (`scripts/build/post-render.py`)

Runs after every render, in this order of concern:

- Publishes the résumé PDF, dedupes titles, adds `og:url` and `og:type`.
- Strips comments from published CSS and JS, then cache-busts `CACHE_BUSTED` files with `?v=<hash>`.
  Comments must sit on their own lines; a new script that should be cache-busted is added to the tuple.
- Builds the search index (inert `<template>` bodies are left out).
- Hardens diagrams, seats footnotes, links raster figures to their full size.
- Drops what Quarto ships but the site does not use: tooltips, tabs, highlighting, annotations,
  the inert link restore, empty sprite and highlight rules.
- Prepares translation: marks code, charts and diagrams `translate="no"`, wraps `PROTECTED_NAMES`,
  moves CSS `content:` text into the page ([Accessibility and motion](accessibility.md)).

## Generators (`scripts/build/`)

`make-covers.py` (cover SVGs and their motif life), `make-og.py` (social cards, `--project`),
`make-srcset.py` (WebP variants; list them under `resources:`), `make-fonts.py` (subset fonts;
`--mono --skip-newsreader` for code), `make-resume-pdf.py`, `check_versions.py` (release tags, in
the gate). [Visuals](visuals.md) covers when to run each.

## Weight

Budgets are a gate ([Quality bars](../quality-bars.md)). Before adding CSS, JS or prose to a page in
the yellow or red band, take weight out elsewhere. Large features load on intent: the search index
when a search starts, recordings' posters near the viewport, the Owlcot workstation images on
pointer or focus ([Studies in Emergence](emergence.md)).

## After a render

Restore `docs/sitemap.xml` when only timestamps changed ([Pitfalls](../pitfalls.md)). Generated
`docs/` conflicts between branches are resolved by re-rendering, never by hand.

The [browser test runtime guide](../../../scripts/hillclimb/README.md#browser-test-runtime) covers worker counts,
software rendering and test timings. The control matrix checks input with drawing suppressed. A separate test
checks real frames of every museum space at 375 and 1280 px.
