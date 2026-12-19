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

`main` is `5f8640e8` (#209), deployed by GitHub Pages from `main:/docs` to
https://exios66.github.io/resume/. Recent merges, all on 19 December: #209 Mailroom-ML 0.3.1 and
Neuron Atlas 1.0.0, #210 this wiki, #205 professional project titles.

## Staging

`staging/studies-in-emergence` (#206, targets `main`) holds every other open line of work:
the Owlcot terminal and Museum of Emergence (#207, #211–#215), the side-by-side preview (#208)
and the owner job-search hill-climb (#177). The museum review fixes (#216) are proposed for staging
and join it when #216 merges. The Owlcot terminal
entry point is being restyled in the real Owlcot TUI design, and logging in now unlocks the Morningstar
Unlimited TUI (dawn palette, its own boot and shutdown) before the museum (#217, stacked on #216). The public site
has no museum entrance until #206 merges: on staging it is Home → Explore → **Open the Owlcot
terminal** → log in → **Museum** (or type `museum`).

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
| #206 | Staging: Studies in Emergence, the Owlcot terminal and museum, preview tool, #177's hill-climb | targets `main`; owner inspects before production |
| #216 | Museum review fixes for #206/#215 | targets staging; two review rounds answered |
| #217 | Owlcot TUI entry point; login unlocks the Morningstar Unlimited TUI and its themed boot | targets #216's branch, then staging |

#206 is not authorized to merge without the owner's word. Merge order and method: [Workflow](workflow.md).

## Next steps

- Owner decisions: [Owner](owner.md) lists what is waiting (Clarity ID, #71 employment, cover signoff).
- Studies in Emergence: owner reviews #206 on staging, then decides on production. See
  [Studies in Emergence](areas/emergence.md).
- Loss Ledger M3b: when insurance-sql lands reported-incurred chain-ladder, BF and Cape Cod, re-pin the
  page and extend `scripts/content/loss_ledger_numbers.py` ([Projects](projects.md)).
- Next hill-climb segment: fix the measure bar for nested lists (MapReduce artefact) at a segment
  boundary ([Hill-climb](areas/hillclimb.md)).
- In-flight branches that still add files under `.10x/reviews/` must publish them with
  [Evidence](evidence.md) instead when they next rebase.
