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

`main` was at `a51f733e` (#225) when the portfolio sweep branched from it. This page is on the sweep's branch, so once that
lands `main` carries the sweep too: see its line in [History](history.md). GitHub Pages deploys `main:/docs` to
https://exios66.github.io/resume/. The Owlcot terminal and the Museum of Emergence are not on `main`.

## Numbers on main

| Metric | Value | Bar |
| --- | ---: | --- |
| `polish_defects` | 0 | gate, must stay 0 |
| `experience_gaps` | 0 | #205 applied the owner's titles; now a regression guard |
| `excellence_gaps` | 3 | line averages of 42–44 characters on Loss Ledger, Mailroom ML and MapReduce, pulled down by short last lines and code chips (measured at `a51f733e`) |
| `pages_over_budget` | 0 | gate |

See [Quality bars](quality-bars.md) for what each counts.

## Open pull requests

| PR | What | State |
| --- | --- | --- |
| #230 (the sweep) | Site-wide polish, built on `main` alone | needs the owner's approval |
| #206 | Owlcot terminal and Museum of Emergence | in active development (owner, 22 December): better graphics, a fuller aquarium and garden, and a Digital Mailroom room |
| #229 | Twelve featured projects | included in the sweep; close once it lands |
| #219 | Card claims checked against case studies | included in the sweep; close once it lands |

After the sweep lands, merge `main` into #206. The shared pages and files overlap, so take the sweep's side for the site's prose,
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
