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

`main` is `af2ab2c6` (#228), deployed by GitHub Pages from `main:/docs` to
https://exios66.github.io/resume/. Recent merges: #228 the Telematics
1.1.0 badge, #224 the Loss Ledger's Postgres run and query timings
(insurance-sql M6b and M6c, its last planned milestones), #227 the Telematics Risk Model's 1.1.0 results,
#223 the link to the Loss Ledger's SQL console, #222 Loss Ledger M5 (SQL patterns on a synthetic ledger).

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
| #225 | AI Build-out Ledger case study, pinned to bubble-tracker `4ed8a44`; 53 number checks; site-wide layout fixes (projects introduction, phone charts and tables, pager arrow) | in review |
| #206 | Staging: Studies in Emergence on Home, with #207's Owlcot terminal gateway and #226's museum renderer and koi pond merged into it | targets `main`; owner inspects before production |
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
