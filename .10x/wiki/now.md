---
title: Now
summary: The current state of main, open pull requests, live numbers and the next steps. Rewritten, never appended.
tags: [state]
updated: 2026-12-24
---

# Now (24 December 2026)

Trust GitHub over this page for merge state: `gh pr list`, `git log origin/main`. Rewrite this page
when the state changes; move anything that shipped to one line in [History](history.md).

## Main

`main` carries the portfolio sweep (#230) and the AeroGlobe pages at version 2.0.0 (#232, #236): see their lines in [History](history.md).
GitHub Pages deploys `main:/docs` to https://exios66.github.io/resume/. #206 brings the Owlcot terminal and the Museum of
Emergence. If this page is on `main`, it has merged; the check of its live build is the first of the next steps until that
line goes. The museum is reached from the card at the end of About and Research, or from Home →
Explore → **Open the Owlcot terminal** → log in → **Museum** (or type `museum`).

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
| #234 | The Mandalay Bay pages rewritten for the rebuilt game | another session's, base `main`; leave `projects/degen-llms*` to it |

#206 holds #226, #231, #233 and #235. #235 deals with CodeFactor's 40 source findings and an independent sweep.
Before the merge, every finding in its review bodies was answered and an independent adversarial review went over the change and its
fixes; what it did and did not read is in the pull request.
The guest book stays closed until the owner sets up its store ([steps](../../scripts/guestbook/README.md)). Nothing merges
without the owner's word: [Workflow](workflow.md).

`tests/python/test_card_claims.py` checks the figures in its `FIGURES` map, with their surrounding words, against the card and the
case study. When writing a card, take numbers and model names from the case study, and say when a result is an upper bound, untested
or unpublished.

## Next steps

- AeroGlobe's pages describe its full recorded day (22 December 2026), pinned to `0b6318d`. The live demo shows that day. If the
  demo gets another recording, its numbers, captures and pin here must follow.
- Studies in Emergence: confirm the live Pages build (including a chaos soak against it:
  `.10x/reviews/museum/chaos.py --base https://exios66.github.io/resume/`), then the physical iPhone and
  Android checks in the [development plan](../specs/emergence/museum.md). New rooms and controls extend the chaos
  harness. See [Studies in Emergence](areas/emergence.md).
- `scripts/evidence/publish.py` and `scripts/wiki/kg.py`: split their long `main` functions, in a pull request of their own to
  `main` (owner's review of #206).
- Owner decisions: [Owner](owner.md) lists what is waiting (Clarity ID, #71 employment, cover signoff).
- A pull request of its own makes the test suite faster and the same on every platform (owner's
  request, 22 December 2026). Baseline that day with four workers and software-drawn 3D: 839 passed, 2 skipped in
  17:07, then the four chaos runs. Every test stays; time per test is measured first, then waits, worker balance
  and a way to run one area alone. Measured 23 December on four processors: 886 tests hold 2,409 s of work, 98% of it in
  `test_browser.py`, and take 1,061 s; perfectly shared they would take about 600 s, so slow tests are bunching at the end.
  `test_every_control_answers_in_every_space` alone is 587 s, and the first five museum tests are 43% of the total.
  `--dist worksteal` by itself is not safe: it put software-drawn 3D tests side by side and one missed its 20 s limit. Make
  the 3D tests cheaper first (few of them need the picture), then share them out.
- Next hill-climb segment: fix the measure bar for nested lists (MapReduce artefact) at a segment
  boundary ([Hill-climb](areas/hillclimb.md)).
- In-flight branches that still add files under `.10x/reviews/` must publish them with
  [Evidence](evidence.md) instead when they next rebase.
