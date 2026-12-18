---
title: Now
summary: The current state of main, open pull requests, live numbers and the next steps. Rewritten, never appended.
tags: [state]
updated: 2026-12-18
---

# Now (18 December 2026)

Trust GitHub over this page for merge state: `gh pr list`, `git log origin/main`. Rewrite this page
when the state changes; move anything that shipped to one line in [History](history.md).

## Main

`main` is `e6ffb77d` (#198), deployed by GitHub Pages from `main:/docs` to
https://exios66.github.io/resume/. Recent merges: #201 phone first screen, #200 project card copy,
#199 Studies in Emergence proposal (a spec only, nothing published), #198 forecast accuracy and five
research questions on Home.

## Numbers on main

| Metric | Value | Bar |
| --- | ---: | --- |
| `polish_defects` | 0 | gate, must stay 0 |
| `experience_gaps` | 5 | the five repository-style titles; #205 takes it to 0 |
| `excellence_gaps` | 7 | four long titles, three line-measure findings |
| `pages_over_budget` | 0 | gate |

See [Quality bars](quality-bars.md) for what each counts.

## Open pull requests

| PR | What | State |
| --- | --- | --- |
| #205 | Professional titles for the five repository-named projects | ready; needs owner approval to merge |
| #206 | Staging: Studies in Emergence on Home | targets `main`; owner inspects before production |
| #207 | Owlcot terminal gateway into the studies, with an in-place boot-down logout | targets #206's branch |
| #202, #203 | Phone card jump fix; tablet cover beside text (stacked) | #202 conflicts in generated `docs/` |
| #204 | MORNINGSTAR refresh and vote ledger | open |
| #208 | Side-by-side preview of branches and pull requests | open |
| #209 | Mailroom-ML 0.3.1 and Neuron Atlas 1.0.0 | open |
| #177 | Hill-climb owner job-search list | long-running, conflicts |

None of these is authorized to merge without the owner's word. Merge order and method: [Workflow](workflow.md).

## Next steps

- Owner decisions: [Owner](owner.md) lists what is waiting (Clarity ID, #71 employment, cover signoff).
- Studies in Emergence: owner reviews #206 and #207 on staging, then decides on production. See
  [Studies in Emergence](areas/emergence.md).
- Loss Ledger M3b: when insurance-sql lands reported-incurred chain-ladder, BF and Cape Cod, re-pin the
  page and extend `scripts/content/loss_ledger_numbers.py` ([Projects](projects.md)).
- Next hill-climb segment: fix the measure bar for nested lists (MapReduce artefact) at a segment
  boundary ([Hill-climb](areas/hillclimb.md)).
- In-flight branches that still add files under `.10x/reviews/` must publish them with
  [Evidence](evidence.md) instead when they next rebase.
