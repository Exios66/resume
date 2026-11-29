# Visualization sweep, 2026-11-29

Owner brief: data visualization is a strength and the site should show it, by conveying,
displaying and putting data insights and findings in context.

## What was swept

Every chart and figure on the built site (45 elements), screenshotted at 1280 px in light mode
with reduced motion, plus a source inventory of every numeric table without a chart. The method is
the dataviz skill: form first, colour by job, a validated palette in both themes, thin marks, a
hover layer, a legend or direct labels, a table view, and a check against its anti-patterns list.
The screenshots stay outside the repository.

## Findings

The site speaks two visual languages.

**Native charts** (`scripts/filters/charts.lua`: bars, dumbbell, step, strip, interval; 11 charts
plus the unit chart of the Mailroom-ML routing gate). These use one validated palette, follow light
and dark mode, have a hover and focus layer, link each mark to its source row and keep the table as
the accessible source. They are the strongest evidence of data-visualization skill on the site.

**Static matplotlib images** (about 30: Mailroom-ML report 6, psychometric twin 7, RVL-CDIP 13,
corpus EDA 2, Mailroom-ML case study 2). Each project uses its own palette (red and green, black and
hatched, mustard, YlOrRd, matplotlib default), none follows dark mode, the type does not match the
site, and the labels are small. Some break the skill's rules:

| Figure | Problem |
| --- | --- |
| RVL-CDIP "Escalating the least confident images" | Two y-axes (accuracy and relative cost) on one plot: the skill's first anti-pattern |
| RVL-CDIP cost per image and projected cost | Bars on a log scale; bar length no longer encodes the value |
| Psychometric twin MAE by tier, SHAP bars | Red against green as the only series difference (colour-vision pair) |
| RVL-CDIP confusion matrix | YlOrRd heat ramp on a matrix that is almost all diagonal; most of the area says nothing |
| Psychometric twin CA by employment | Black and hatched bars, y-axis to zero, the four-point difference is hard to see |
| Mailroom-ML report | Two charts repeat on the case study and report at different sizes |

**Where the work does not show.** The home page and projects index show no data at all. The
psychometric twin report has seven numeric tables (161 numbers) and no native chart; its main
finding is in a table. The Mailroom-ML case study has two tables and no chart. The résumé skills
list names no visualization tools (the corpus EDA uses Plotly and matplotlib, Neuron Atlas
Three.js); adding them needs the owner's confirmation of which tools to name.

## Ranked opportunities

Ranked by how much each shows the skill, against the cost and the risk of misstating a result.
Every number must already be on the page or in the source report.

1. **Psychometric twin, per-tier MAE as a native dumbbell** (demos to transit for each run). The
   page's central finding (more information helps the classical models, the LLM personas barely
   move) sits in a table. All 14 numbers are on the page. *Done in this sweep, run 119.*
2. **Psychometric twin, classical baselines as small multiples or a dumbbell** replacing the grey
   line JPG. All 28 numbers are in the table above it.
3. **Psychometric twin, bias by group as a diverging chart** of mean signed error at demos and at
   transit (an interval or dumbbell around zero). Shows over- and under-prediction for part-time and
   other employment; 10 numbers on the page.
4. **RVL-CDIP escalation chart without the second axis.** Redraw as two aligned panels (accuracy,
   cost) or as accuracy against cost directly. Needs the simulated series from the source report.
5. **RVL-CDIP cost chart on a linear scale** with direct labels, or as a table plus one hero
   number. Needs the billing figures from the source report.
6. **One house style for the remaining matplotlib figures**: a shared matplotlibrc (site palette,
   Inter, larger labels, light and dark variants as SVG) in each source repository, then
   re-export. This touches other repositories, so it needs the owner.
7. **Mailroom-ML case study**: a dumbbell or interval for its results table so the case study shows
   one native chart.
8. **Home or projects index**: a small, captioned result chart in the featured capstone card
   (rejected for the hero by the owner; a project card is a different place, so ask first).
9. **Résumé**: name visualization tools in Technical Skills, after the owner confirms them.

Items 1 to 3 and 7 can ship in this repository from numbers already on the page. Items 4 to 6 need
data or exports from the source repositories. Items 8 and 9 need the owner.
