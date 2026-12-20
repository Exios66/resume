---
title: Now
summary: The current state of main, open pull requests, live numbers and the next steps. Rewritten, never appended.
tags: [state]
updated: 2026-12-20
---

# Now (20 December 2026)

Trust GitHub over this page for merge state: `gh pr list`, `git log origin/main`. Rewrite this page
when the state changes; move anything that shipped to one line in [History](history.md).

## Main

`main` is `0d9b373` (#221), deployed by GitHub Pages from `main:/docs` to
https://exios66.github.io/resume/. Recent merges: #221 the M3b evidence README, #220 Loss Ledger M4
pricing, #218 Loss Ledger M3b, #209 Mailroom-ML 0.3.1 and Neuron Atlas 1.0.0. The Loss Ledger M5
update (SQL patterns on a synthetic ledger) is in review as #222.

## Numbers on main

| Metric | Value | Bar |
| --- | ---: | --- |
| `polish_defects` | 0 | gate, must stay 0 |
| `experience_gaps` | 0 | #205 applied the owner's titles; now a regression guard |
| `excellence_gaps` | 7 | four long titles, three line-measure findings (last measured before #202–#205) |
| `pages_over_budget` | 0 | gate |

See [Quality bars](quality-bars.md) for what each counts.

## Open pull requests

| PR | What | State |
| --- | --- | --- |
| #222 | Loss Ledger M5: SQL patterns on a synthetic ledger, pinned to insurance-sql `a2133e8`; 73 number checks | in review |
| #206 | Staging: Studies in Emergence on Home, with #207's Owlcot terminal gateway merged into it | targets `main`; owner inspects before production |
| #219 | What each project card's case study measured | targets `staging/studies-in-emergence` |

None of these is authorized to merge without the owner's word. Merge order and method: [Workflow](workflow.md).

## Next steps

- Owner decisions: [Owner](owner.md) lists what is waiting (Clarity ID, #71 employment, cover signoff).
- Studies in Emergence: owner reviews #206 and #207 on staging, then decides on production. See
  [Studies in Emergence](areas/emergence.md).
- Next hill-climb segment: fix the measure bar for nested lists (MapReduce artefact) at a segment
  boundary ([Hill-climb](areas/hillclimb.md)).
- In-flight branches that still add files under `.10x/reviews/` must publish them with
  [Evidence](evidence.md) instead when they next rebase.
