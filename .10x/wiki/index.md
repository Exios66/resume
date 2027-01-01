---
title: Agent wiki
summary: Start here. A condensed, linked map of this portfolio repository for people and agents.
tags: [start]
updated: 2026-12-29
---

# Agent wiki

The short version of everything an agent needs before touching this repository. Each page is under
120 lines, has front matter, and links to the pages it depends on. The pages and their links form a
knowledge graph: `python3 scripts/wiki/kg.py brief` prints every page in one screen, `kg.py find <term>`
searches, and `kg.py neighbors '#207'` shows what touches a pull request, issue, file or tag.

Rules still come from [AGENTS.md](../../AGENTS.md). Where this wiki and a source file disagree,
the source wins; fix the page and publish it ([Evidence](evidence.md)). The wiki lives on the `evidence` branch.

## Read in this order

1. [Now](now.md): what is on `main`, what is open, the current numbers.
2. [Workflow](workflow.md): set up, change, render, test, prove, open and land a pull request.
3. [Evidence](evidence.md): where screenshots, records and these notes live (not `main`), and how to publish them.
4. [Pitfalls](pitfalls.md): mistakes earlier sessions made, one line each.

## Reference

- [Quality bars](quality-bars.md): gates, metrics, budgets and levels, condensed from `.10x/metrics.md`.
- [Owner](owner.md): confirmed facts, decisions, and what only the owner may write.
- [Issues](issues.md): open tracks and what each still needs.
- [Projects](projects.md): the 20 case studies, their repositories and number checkers.
- [History](history.md): one line per shipped change, November to December 2026.
- [Reviewers](reviewers.md): what the review bots get right and wrong here, and how to teach them.
- [Reviews](reviews.md): what each evidence folder proves and where it lives now.

## Areas of the code

- [Site](areas/site.md): pages, sources, deploy and analytics.
- [Build](areas/build.md): Quarto, Lua filters, post-render, cache busting.
- [Hill-climb](areas/hillclimb.md): the measured polish loop and its tools.
- [Visuals](areas/visuals.md): covers, social cards, charts, images, recordings, fonts.
- [Accessibility and motion](areas/accessibility.md): reduced motion, forced colours, translation, AAA.
- [Studies in Emergence](areas/emergence.md): the attractor artwork and the Owlcot terminal.
- [Wave room](areas/wave-room.md): the museum's pool hall, drawn by a ray-tracing shader.
- [The second floor](areas/second-floor.md): the lift, the gallery and the planetarium of the Neuron Atlas.
- [The lower level and the project rooms](areas/lower-level.md): the four halls under construction, the review desk, the terminals, the panels and the Labels.

## Keeping it small

Update a page when durable knowledge changes; do not append session logs. [Now](now.md) is rewritten,
not extended. A shipped change adds one line to [History](history.md). Evidence never goes in this
folder. `kg.py check` (run by the test suite) fails on broken links, missing front matter, pages over
120 lines, orphans and a stale diagram.

## Overview

<!-- graph:start -->
```mermaid
graph LR
  n0["Agent wiki"]
  n1["Accessibility and motion"]
  n2["Build"]
  n3["Studies in Emergence"]
  n4["Hill-climb"]
  n5["The lower level and the project rooms"]
  n6["The second floor"]
  n7["Site"]
  n8["Visuals"]
  n9["Wave room"]
  n10["Evidence"]
  n11["History"]
  n12["Issues"]
  n13["Now"]
  n14["Owner"]
  n15["Pitfalls"]
  n16["Projects"]
  n17["Quality bars"]
  n18["Reviewers"]
  n19["Reviews"]
  n20["Workflow"]
  n1 --> n17
  n2 --> n1
  n2 --> n3
  n2 --> n8
  n2 --> n15
  n2 --> n17
  n3 --> n10
  n3 --> n14
  n3 --> n15
  n4 --> n17
  n5 --> n3
  n5 --> n6
  n6 --> n3
  n7 --> n2
  n7 --> n3
  n7 --> n4
  n7 --> n10
  n7 --> n16
  n7 --> n18
  n7 --> n20
  n8 --> n19
  n9 --> n3
  n10 --> n4
  n10 --> n16
  n10 --> n19
  n12 --> n14
  n13 --> n3
  n13 --> n4
  n13 --> n5
  n13 --> n10
  n13 --> n11
  n13 --> n14
  n13 --> n17
  n13 --> n20
  n14 --> n3
  n15 --> n2
  n15 --> n14
  n15 --> n17
  n16 --> n2
  n16 --> n8
  n16 --> n14
  n17 --> n4
  n18 --> n10
  n19 --> n10
  n20 --> n2
  n20 --> n4
  n20 --> n10
  n20 --> n11
  n20 --> n12
  n20 --> n13
```
<!-- graph:end -->
