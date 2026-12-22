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

`main` is `40e3134` (#227), deployed by GitHub Pages from `main:/docs` to
https://exios66.github.io/resume/. Recent merges: #227 the Telematics
Risk Model's 1.1.0 results, #223 the Loss Ledger's SQL console link (insurance-sql M6a), #222 Loss Ledger M5 (SQL patterns on a synthetic
ledger), #221 the M3b evidence README, #220 Loss Ledger M4 pricing, #218 Loss Ledger M3b.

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
| #228 | Telematics Risk Model: version badge to 1.1.0, links pinned to `1a2c129` on telematics-risk's main | in review; merge after release `v1.1.0` is published |
| #225 | AI Build-out Ledger case study and layout fixes | in review |
| #224 | Loss Ledger: Postgres run and query timings | in review |
| #206 | Staging: Studies in Emergence on Home, with #207's Owlcot terminal gateway merged into it | targets `main`; owner inspects before production |
| #226 | Museum renderer, koi pond garden, joined boot and shutdown scenes | targets `staging/studies-in-emergence` |
| #219 | What each project card's case study measured | targets `staging/studies-in-emergence` |

None of these is authorized to merge without the owner's word. Merge order and method: [Workflow](workflow.md).

## Next steps

- Telematics: the owner publishes telematics-risk release `v1.1.0` (an agent session may not), then merges #228.
  Between the two, `check_versions.py` fails on `main`.
- Owner decisions: [Owner](owner.md) lists what is waiting (Clarity ID, #71 employment, cover signoff).
- Studies in Emergence: owner reviews #206 and #207 on staging, then decides on production. See
  [Studies in Emergence](areas/emergence.md).
- Next hill-climb segment: fix the measure bar for nested lists (MapReduce artefact) at a segment
  boundary ([Hill-climb](areas/hillclimb.md)).
- In-flight branches that still add files under `.10x/reviews/` must publish them with
  [Evidence](evidence.md) instead when they next rebase.
