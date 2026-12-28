---
title: Now
summary: The current state of main, open pull requests, live numbers and the next steps. Rewritten, never appended.
tags: [state]
updated: 2026-12-28
---

# Now (28 December 2026)

Trust GitHub over this page for merge state: `gh pr list`, `git log origin/main`. Rewrite this page
when the state changes; move anything that shipped to one line in [History](history.md).

## Main

`main` carries the Museum of Emergence and the Owlcot terminal (#206, merged 24 December): see its line in [History](history.md).
GitHub Pages deploys `main:/docs` to https://exios66.github.io/resume/. The live museum was checked that day: its 116 changed
files match the merged ones byte for byte, it opens at 1280 and 375 px without an error, and two seeded chaos visitors
finished on it. The museum is reached from the card at the end of About and Research, or from Home →
Explore → **Open the Owlcot terminal** → log in → **Museum** (or type `museum`).

#239 (keyboard focus, terminal, search and small polish) merged on 25 December; the 66 files that it
and #240 changed on the live site match `main`. #241 (sitting in the aquarium, hiding the controls, the garden's bridge and
shore, the guest book's stamp and ink) merged the same day, and GitHub Pages reported its deployment as done. #243 (the wave room, with the Morningstar terminal on its old
computer) merged on 25 December; its files on the live site match `main`, and the room, the terminal and the hours were tried there at
390 and 1280 px. #244 (calmer sound, and the Tide hall's computer that runs the Wave Laboratory) merged on 26 December; its 38 files on
the live site match `main`. #245 (a quieter garden, much less hiss, lapping waves in the wave room) merged the same day after the owner
heard it; its files match too, and the sound test passes on the live site. #246 (the aquarium's chandelier and dark frame, and the Tide hall's
computer always on the published laboratory) merged that day as well; its 26 files on the live site match, and its tests pass there.
#247 (three small faults a review found in #246) merged the same day. #248 (the second floor) merged on 27 December;
its 91 files on the live site match. #249 keeps the wave room sharp on a phone. #250 improved museum image loading and landscape
controls. #251 increased mobile navigation spacing. In #253 the planetarium gained a [Neuron Atlas comparison](areas/second-floor.md)
with recorded continuations for the selected neuron, a random control and a baseline. The Hall of Mirrors
([plan](../specs/2026-12-27-hall-of-mirrors-design.md)) is built on `claude/ecstatic-ride-w665ju`, in pull request #252: its look,
which the owner likes, its steps, crowd and sound. The owner has said yes to merging it once every check passes.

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
| #252 | [Hall of Mirrors](../specs/2026-12-27-hall-of-mirrors-design.md) | Separate second-floor draft |
| #234 | The Mandalay Bay pages rewritten for the rebuilt game | another session's, base `main`; leave `projects/degen-llms*` to it |
| #252 | The Hall of Mirrors, the second floor's next room | finished on `claude/ecstatic-ride-w665ju`; the owner has said yes, once every check passes |
| #238 | GPAs corrected on the résumé, About and Research | an older draft of the same change, replaced from `claude/ecstatic-ride-w665ju` |

The guest book stays closed until the owner sends the address of its store ([steps](../../scripts/guestbook/README.md)); it goes in
`data-guest-book` in `emergence.qmd`. Nothing merges
without the owner's word: [Workflow](workflow.md).

`tests/python/test_card_claims.py` checks the figures in its `FIGURES` map, with their surrounding words, against the card and the
case study. When writing a card, take numbers and model names from the case study, and say when a result is an upper bound, untested
or unpublished.

## Next steps

- AeroGlobe's pages describe its full recorded day (22 December 2026), pinned to `0b6318d`. The live demo shows that day. If the
  demo gets another recording, its numbers, captures and pin here must follow.
- Studies in Emergence: the physical iPhone and Android checks in the [development plan](../specs/emergence/museum.md),
  one of them with Reduce Motion on. New rooms and controls extend the chaos harness. See
  [Studies in Emergence](areas/emergence.md).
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
