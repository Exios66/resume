---
title: Agent wiki
summary: Start here. A condensed, linked map of this portfolio repository for people and agents.
tags: [start]
updated: 2026-12-18
---

# Agent wiki

The short version of everything an agent needs before touching this repository. Each page is under
120 lines, has front matter, and links to the pages it depends on. The pages and their links form a
knowledge graph: `python3 scripts/wiki/kg.py brief` prints every page in one screen, `kg.py find <term>`
searches, and `kg.py neighbors '#207'` shows what touches a pull request, issue, file or tag.

Rules still come from [AGENTS.md](../../AGENTS.md). Where this wiki and a source file disagree,
the source wins; fix the page in the same pull request.

## Read in this order

1. [Now](now.md): what is on `main`, what is open, the current numbers.
2. [Workflow](workflow.md): set up, change, render, test, prove, open and land a pull request.
3. [Evidence](evidence.md): where screenshots and records go (not `main`).
4. [Pitfalls](pitfalls.md): mistakes earlier sessions made, one line each.

## Reference

- [Quality bars](quality-bars.md): gates, metrics, budgets and levels, condensed from `.10x/metrics.md`.
- [Owner](owner.md): confirmed facts, decisions, and what only the owner may write.
- [Issues](issues.md): open tracks and what each still needs.
- [Projects](projects.md): the 19 case studies, their repositories and number checkers.
- [History](history.md): one line per shipped change, November to December 2026.
- [Reviews](reviews.md): what each evidence folder proves and where it lives now.

## Areas of the code

- [Site](areas/site.md): pages, sources, deploy and analytics.
- [Build](areas/build.md): Quarto, Lua filters, post-render, cache busting.
- [Hill-climb](areas/hillclimb.md): the measured polish loop and its tools.
- [Visuals](areas/visuals.md): covers, social cards, charts, images, recordings, fonts.
- [Accessibility and motion](areas/accessibility.md): reduced motion, forced colours, translation, AAA.
- [Studies in Emergence](areas/emergence.md): the attractor artwork and the Owlcot terminal.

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
  n5["Site"]
  n6["Visuals"]
  n7["Evidence"]
  n8["History"]
  n9["Issues"]
  n10["Now"]
  n11["Owner"]
  n12["Pitfalls"]
  n13["Projects"]
  n14["Quality bars"]
  n15["Reviews"]
  n16["Workflow"]
  n1 --> n14
  n2 --> n1
  n2 --> n3
  n2 --> n6
  n2 --> n12
  n2 --> n14
  n3 --> n7
  n3 --> n11
  n3 --> n12
  n4 --> n14
  n5 --> n2
  n5 --> n3
  n5 --> n4
  n5 --> n7
  n5 --> n13
  n5 --> n16
  n6 --> n15
  n7 --> n4
  n7 --> n13
  n7 --> n15
  n9 --> n11
  n10 --> n3
  n10 --> n4
  n10 --> n7
  n10 --> n8
  n10 --> n11
  n10 --> n13
  n10 --> n14
  n10 --> n16
  n11 --> n3
  n12 --> n2
  n12 --> n11
  n12 --> n14
  n13 --> n2
  n13 --> n6
  n13 --> n11
  n14 --> n4
  n15 --> n7
  n16 --> n2
  n16 --> n4
  n16 --> n7
  n16 --> n8
  n16 --> n9
  n16 --> n10
```
<!-- graph:end -->
