---
title: Now
summary: The current state of main, open pull requests, live numbers and the next steps. Rewritten, never appended.
tags: [state]
updated: 2026-12-19
---

# Now (19 December 2026)

Trust GitHub over this page for merge state: `gh pr list`, `git log origin/main`. Rewrite this page
when the state changes; move anything that shipped to one line in [History](history.md).

## Main

`main` is `5162e370` (#205), deployed by GitHub Pages from `main:/docs` to
https://exios66.github.io/resume/. Recent merges, all on 19 December: #205 professional project
titles, #204 MORNINGSTAR refresh and vote ledger, #203 tablet covers beside the text, #202 phone
card jump fix. This wiki (#210) lands after them.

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
| #206 | Staging: Studies in Emergence on Home, with #207's Owlcot terminal gateway merged into it | targets `main`; owner inspects before production |
| #208 | Side-by-side preview of branches and pull requests | open |
| #209 | Mailroom-ML 0.3.1 and Neuron Atlas 1.0.0 | open; until it lands the online version check fails on every branch (use `VERSIONS_OFFLINE=1`) |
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
