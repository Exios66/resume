---
title: Visuals
summary: Covers and motif life, social cards, charts, lead images, recordings and fonts, with the generator for each.
tags: [area, design]
updated: 2026-12-18
---

# Visuals

## Covers

One SVG per project in `partials/covers/`, made by `scripts/build/make-covers.py`; never hand-edit
them (a test compares them to the generator). Motif life: `life(kind, body)` wraps one focal element
in `<g class="cv-life cv-<kind>">` and `styles.css` ("Motif life") animates nine kinds (pulse, bob,
nudge, wobble, ride, flare, tilt, tip, grow) twice on card hover or focus. Off under reduced motion
and forced colours. Owner signoff on motifs is #118.

## Social cards

`assets/og/<project>.png`, 1200×630, from `scripts/build/make-og.py --project`. Regenerate when a
title or motif changes; set matching image alt. Owner contact sheet is #120.

## Charts

Written as data blocks and drawn by `scripts/filters/charts.lua`. Rules: sentence-case titles that
state the finding when the data supports it, units on axes, readable categories, source decimals
(or an explicit `decimals` attribute). Focused marks read apart from their linked row (solid vs
dashed). Static SVG charts were relabelled by a script whose replacements are exact
([Reviews](../reviews.md), `chart-labels`). Data visualisation is a strength the owner wants shown.

## Images

- Lead screenshots are real captures with provenance; never mock one up.
- `site.lua` reads intrinsic sizes; the lead image above the first heading loads eagerly, others lazily.
- Phone weight: `scripts/build/make-srcset.py` makes WebP variants; list them under `resources:`.

## Recordings

`<video>` with `data-poster` and `preload="none"`; posters and metadata load near the viewport, the
hidden theme take never. Playback follows reduced motion, visibility and a manual pause.

## Fonts

Newsreader (split core and extended, core preloaded), one variable Inter, a code font without
ligature tables. Re-cut with `scripts/build/make-fonts.py`. Type scale is 11 sizes at 1280 px; the
small step is 14 px, code 13 px.

## Colour

AAA tokens for text. Brand teal `--brand` (`#0e6f7a` light, `#5cc6d0` dark) on rules, borders, icons
and figures; fuchsia `#fe01b1` on bullets, timeline nodes and hovered underlines.
`tests/python/test_brand_colours.py` guards the palette. Design direction:
[bold redesign](../../specs/2026-11-29-bold-redesign.md).
