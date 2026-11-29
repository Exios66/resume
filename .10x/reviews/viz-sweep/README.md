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

## Inspector notes, 2026-11-29

An observing reviewer read every project page. What shipped from those notes, and what is left.

### Shipped in this sweep

| Note | Run | Change |
| --- | --- | --- |
| Psychometric twin: main finding only in a table and a red/green chart | 119, 120 | Native dumbbell of MAE from demos to transit (its best-classical row is the per-tier minimum); signed bars of error by group around zero. The static JPGs stay: their averaged values are not on the page |
| RVL-CDIP: the two teals are too close | 121 | Confirmed with the validator (normal-vision ΔE 14.1 as a categorical pair). Every dumbbell's "from" value is now a hollow ring, so before and after differ by shape; forced colours now show both keys and both marks |
| RVL-CDIP: 476 against 480 | 122 | The text and figure alt name the 480-image slice and its 476 scored images |
| Langton's Ant: laptop against container reads oddly | 122 | The chart title leads with its point: speed depends on the machine |
| Mailroom-ML: stat tiles are long caveats | 122 | Short tile labels; every caveat moved to the paragraph below, still tested |
| Neuron Atlas: strong finding with no chart | 123 | Bars: the naive theme test fired on 75% of neurons and 78% of random directions |

### Needs data or assets from the source repositories

| Note | What it needs |
| --- | --- |
| Corpus-EDA: 18 interactive figures in the repo, none on the page | Export two or three of the Plotly figures (or their data) from the corpus EDA repository |
| Psychometric twin: ROC curves would fit | Per-respondent predictions for the random forest and DeepSeek v2 at each tier |
| NATD: paired slope chart for the five within-person pairs | The per-session CSV; the page carries only the mean (9.2) and range (5 to 15) |
| Wave Lab: simulated against theoretical spectrum | A spectrum export from the simulator and the target JONSWAP or Pierson-Moskowitz curve |
| Langton's Ant: a GIF of the highway forming | A recording from the live simulator (around step 10,000), kept small or as a video with a poster |
| MORNINGSTAR: one sample ruling as a styled card | A real ruling from the repository's recorded runs |
| Mailroom Reloaded, Mandalay Bay: stale screenshots | New captures from the current builds |
| AeroGlobe: no screenshot; tiles count tests and lines | A capture of the live globe; tile facts that describe what it does |
| RVL-CDIP: dual-axis escalation chart, log-scale cost bars | The simulated series and billing figures, to redraw as two panels and on a linear scale |

### Needs an owner decision

| Note | Question |
| --- | --- |
| Projects page: "Capstone" and "Core complete" do not match | Kickers mix affiliation, topic and status, and tests pin the status words. Choose one scheme (for example topic in the kicker, status as a tag) |
| Mandalay Bay fits a Playground section | Move side projects into a separate Playground group? |
| MapReduce: the source-row panel under every chart feels heavy | Collapse the panel until a mark is focused, or keep it open as the visible evidence link |
| Digital-Mailroom: the diagram lists parts, not the order data moves | Redraw the diagram as a flow (in-repo work, but it changes how the capstone is presented) |

### Follow-up, owner decisions and source data (runs 124–139)

The owner answered the open questions and asked for the source repositories to be used where the notes needed data. Each row is one kept hill-climb run with checks passing; evidence records are in `.autoresearch/evidence/`.

| Note | Run | What shipped |
| --- | --- | --- |
| Projects page kickers | 124 | The kicker names the topic; status is an outlined tag. Tests that pinned status words in kickers now look for the tag |
| MapReduce source-row panel | 125 | Site-wide: every chart's source-row readout stays closed until a mark or data row is selected |
| Back links (stashed run-119 change) | 126 | 44 px tap area, text position unchanged |
| Digital-Mailroom diagram | 128 | Redrawn as the order a document moves (intake to archive) with its confidence gates and exception paths, from `build_graph.py` at d3520da |
| Psychometric twin ROC curves | 129 | ROC curves need per-respondent predictions, which the repository does not keep. Substituted a dumbbell of low-versus-high AUC by tier, with a chance line at 0.5, from `band_discrimination_ml_llm.csv` at 100110f. Dumbbells gained reference lines |
| Corpus-EDA figures | 132 | Two native charts from `strata_counts.csv` at aed8481: documents per class, and the 55 strata grouped by test share. The two static JPGs are gone |
| MORNINGSTAR sample ruling | 134 | Case 2026-FEAT-001-001 quoted word for word as a card, linked to the transcript at c5e0164 |
| RVL-CDIP dual-axis and log-scale figures | 135 | Two single-axis linear charts: simulated gain by share escalated (from `routing_abstention.md`) and billed cost per image (from `cost-models.json`), both at 6e55c0d. f6 and f8 removed |
| Langton's Ant highway | 136 | The README's 3.4 MB demo GIF (726a29a) re-encoded as a 98 KB clip with a poster; plays in view, stays paused with reduced motion |
| Mandalay Bay screenshots | 137 | Four screens recaptured from the web terminal at 80399bf; captions now name the eight venues and four table games |
| AeroGlobe screenshot | 139 | A capture of the live globe; the caption says the "live" header shows a build-time OpenSky snapshot |

Not changed, with the reason:

| Note | Status |
| --- | --- |
| Mailroom Reloaded screenshots | Checked, not stale. The replay, inspector and ledger views recaptured at 8c35413 match the site's captures from 545d8b7 apart from ledger timestamps and two outbound-link rows the site's capture leaves out on purpose |
| NATD paired slope chart | Blocked: the per-session CSVs are not in the repository |
| Wave Lab spectrum chart | Deferred: needs the simulator built (pnpm) and a spectrum export, and a line chart kind the chart filter does not have |
| AeroGlobe stat tiles (tests and lines of code) | Not attempted in this pass. Swapping them for tiles about what the globe does changes what the page claims, so it is worth choosing the facts with the owner |
| Mandalay Bay in a Playground section | No answer yet; left as is |

Open question found on the way: the RVL-CDIP case study gives the v19 escalation two ways, 97.5% to 96.9% at 7.8 times the cost (table and chart) and 96.2% to 94.3% at about 7.5 times (the "Simulation needs a measurement behind it" lesson). The routed reports in the repository cover only 16 rows, so I could not reconcile them.
