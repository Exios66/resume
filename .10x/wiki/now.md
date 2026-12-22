---
title: Now
summary: The current state of main, open pull requests, live numbers and the next steps. Rewritten, never appended.
tags: [state]
updated: 2026-12-22
---

# Now (22 December 2026)

Trust GitHub over this page for merge state: `gh pr list`, `git log origin/main`. Rewrite this page
when the state changes; move anything that shipped to one line in [History](history.md).

## Main

`main` carries the portfolio sweep (#230, approved by the owner on 22 December): see its line in [History](history.md). GitHub
Pages deploys `main:/docs` to https://exios66.github.io/resume/. The Owlcot terminal and the Museum of Emergence are not on `main`.

## Numbers on main

| Metric | Value | Bar |
| --- | ---: | --- |
| `polish_defects` | 0 | gate, must stay 0 |
| `experience_gaps` | 0 | regression guard; since #230 it counts project cards, not projects, without a cover (three projects have no card by design) |
| `excellence_gaps` | 0 | was 3 before #230 |
| `pages_over_budget` | 0 | gate |

See [Quality bars](quality-bars.md) for what each counts.

## Open pull requests

| PR | What | State |
| --- | --- | --- |
| (this one) | AeroGlobe after its redesign | the live demo is already the new version (gh-pages of Exios66/aeroglobe, built from `0423d1c`); the app source waits in Exios66/aeroglobe#83. Merge that first, so `main` there matches the page |
| #206 | Owlcot terminal and Museum of Emergence | in active development (owner, 22 December): better graphics, a fuller aquarium and garden, and a Digital Mailroom room |
| #229 | Twelve featured projects | superseded by #230; close |
| #219 | Card claims checked against case studies | superseded by #230; close |

Merge `main` into #206 next. The shared pages and files overlap, so take `main`'s side for the site's prose,
cards and charts, and #206's side for the terminal and museum. Nothing merges without the owner's word: [Workflow](workflow.md).

`tests/python/test_card_claims.py` checks the figures in its `FIGURES` map, with their surrounding words, against the card and the
case study. When writing a card, take numbers and model names from the case study, and say when a result is an upper bound, untested
or unpublished.

## Next steps

- Owner decisions: [Owner](owner.md) lists what is waiting (Clarity ID, #71 employment, cover signoff).
- Studies in Emergence continues on #206 ([area page](areas/emergence.md)).
- Next hill-climb segment: fix the measure bar for nested lists (MapReduce artefact) at a segment
  boundary ([Hill-climb](areas/hillclimb.md)).
- In-flight branches that still add files under `.10x/reviews/` must publish them with
  [Evidence](evidence.md) instead when they next rebase.
