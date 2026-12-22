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

`main` is at `a51f733e` (#225), and this branch includes it. #206 is open and waits for the owner. This page is on its branch, so once it lands
`main` carries the squash of `staging/studies-in-emergence`: the Owlcot terminal, the
Morningstar Unlimited dawn and boot, the Museum of Emergence (six galleries, aquarium, garden, free
walk), the side-by-side preview (#208), the job-search hill-climb (#177) and the portfolio copy updates.
GitHub Pages deploys `main:/docs` to https://exios66.github.io/resume/; the museum is reached from
Home → Explore → **Open the Owlcot terminal** → log in → **Museum** (or type `museum`). 
Recent merges on `main`: #225 the AI Build-out Ledger case study, #228 the Telematics version badge, #224 the Loss Ledger's Postgres run and query
timings (insurance-sql M6b and M6c, its last planned milestones), #227 the Telematics Risk Model's 1.1.0
results, #223 the link to the Loss Ledger's SQL console, #222 its SQL patterns.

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
| #206 | The release above, with #226's museum renderer, koi garden and joined boot and shutdown | open; all 51 review threads resolved; needs the owner's approval |
| #219 | What each project card's case study measured | stacked on #206; restack onto `main` after #206 lands |

#226 (the museum polish: koi garden, reflections, per-room shaders, clean release, seamless boot and shutdown) landed on
staging as `e8b2d708`. The next museum round is on `claude/nice-bell-1dynua`, not yet a pull request: the aquarium as a loop through the
tank, a replanted garden, sounds with places, landmarks, a painted ceiling, the Digital Mailroom as the seventh
exhibit, case studies read beside their exhibits, and a guest book ([spec](../specs/emergence/museum.md)). The guest
book stays closed until the owner sets up its store ([steps](../../scripts/guestbook/README.md)).

Museum expansion (new exhibits, environments and plaques) starts only after #206 is verified live, as its
own follow-up branch and PR. Nothing merges without the owner's word. Merge order
and method: [Workflow](workflow.md).

## Next steps

- Owner decisions: [Owner](owner.md) lists what is waiting (Clarity ID, #71 employment, cover signoff).
- Studies in Emergence: confirm the live Pages build (including a chaos soak against it:
  `.10x/reviews/museum/chaos.py --base https://exios66.github.io/resume/`), then the physical iPhone and
  Android checks in the [development plan](../specs/emergence/museum.md); expansion follows as separate PRs,
  each extending the chaos harness with its rooms and controls. See [Studies in Emergence](areas/emergence.md).
- After #206 lands, a pull request of its own makes the test suite faster and the same on every platform (owner's
  request, 22 December 2026). Baseline that day with four workers and software-drawn 3D: 839 passed, 2 skipped in
  17:07, then the four chaos runs. Every test stays; time per test is measured first, then waits, worker balance
  and a way to run one area alone.
- Next hill-climb segment: fix the measure bar for nested lists (MapReduce artefact) at a segment
  boundary ([Hill-climb](areas/hillclimb.md)).
- In-flight branches that still add files under `.10x/reviews/` must publish them with
  [Evidence](evidence.md) instead when they next rebase.
