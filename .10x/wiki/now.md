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

`main` carries the portfolio sweep (#230) and the rebuilt AeroGlobe pages (#232): see their lines in [History](history.md).
GitHub Pages deploys `main:/docs` to https://exios66.github.io/resume/. The Owlcot terminal and the Museum of Emergence are not on
`main` yet. They wait on `staging/studies-in-emergence` (#206), which holds all of `main` up to #232, #231 and #233.
Once live, the museum is reached from the card at the end of About and Research, or from Home → Explore →
**Open the Owlcot terminal** → log in → **Museum** (or type `museum`).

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
| #206 | Owlcot terminal and Museum of Emergence, staging → `main` | open. The owner approved the merge on 23 December, once every requested review is answered and the branch holds all of the museum's work |

#233, merged into staging on 23 December, puts Claims Desk MCP and Loss Ledger on the résumé page and its PDF. #219 and #229 are superseded by #230. #226 (koi garden, reflections, per-room shaders, clean release, joined boot and shutdown)
landed on staging as `e8b2d708`. #231, merged into staging on 23 December, adds the aquarium as a loop through the tank, a replanted garden, sounds with places,
landmarks, a painted ceiling, an airport at night, skeletons over the aquarium's halls, music for every space, the Digital Mailroom as the seventh exhibit, case studies read beside their exhibits, and a guest
book ([spec](../specs/emergence/museum.md)). The guest book stays closed until the owner sets up its store
([steps](../../scripts/guestbook/README.md)).

`main` was merged into staging with #231 on 23 December: `main`'s side for the site's prose, cards and charts, this side for the terminal and
museum. Outside the museum's own files, its card on About and Research, and the résumé (#233), staging matches `main`. Nothing merges without the owner's word: [Workflow](workflow.md).

The CodeFactor review of #206 is answered in source: the museum's long functions are split by what they build (`garden`, `interior`, the
renderer's `draw`, the maps, the boot and shutdown), with the seeded `random` calls in their old order, so every mesh, map and dial hashes as
before. A few functions sit just over the limit on purpose; the reasons are on #206. The two findings from #210 (`main` in
`scripts/evidence/publish.py` and in `scripts/wiki/kg.py`) are fixed in the test-suite pull request below.

36 older threads on #206 and the pull requests merged into it had been resolved without a reply. Each was checked against the source on
24 December. All but two findings already held; those two are fixed: shader maths that GLSL ES 3.00 leaves undefined (102 `smoothstep`
calls with reversed edges, and `pow` on numbers that can be negative), and a browser test that could skip its own check.

`tests/python/test_card_claims.py` checks the figures in its `FIGURES` map, with their surrounding words, against the card and the
case study. When writing a card, take numbers and model names from the case study, and say when a result is an upper bound, untested
or unpublished.

## Standing goal (owner, 23 December 2026)

Complete every piece of assigned museum work, in this order, without stalling. A daily check-in returns to this list.
A step is ticked when it is finished and checked, not when it is started.

- [x] Film the full walkthrough and deliver it: first cut, garden, aquarium and the whole film (10:07) sent.
- [x] Review all of the museum's sound: ambient, never harsh or dramatic. Measured, softened and held by a test. The film's sound
      is redone with the changed chapters, below.
- [x] The flaws seen while filming: the guide card outstaying what it names, links inside the reading panel, controls that
      never faded for keyboard walkers, a focus ring while walking, a moon on every wall, lanterns, wisteria and posts in
      the way in the garden, and the phone map's names running into the edge and the placard.
- [x] Run the full gate on the head commit; publish recordings and screenshots to `evidence` and link them from #231
      (`reviews/museum-worlds`).
- [x] Aquarium: audit and rebuild the hanging skeletons and the visitor halls in the spirit of the great Japanese aquariums,
      keeping the walk, the species, the water and the sound.
- [x] AeroGlobe room as an airport at night, with airliners landing and taking off and their lights in the sky; the globe and
      its aircraft stay. The updated case study came in with `main` (#232) and opens beside the exhibit.
- [x] Sound of its own for every exhibit and place (owner, 23 December): the hall, each of the seven exhibits' rooms, the
      aquarium and the garden each have ambience and music made for that place, inside the limits of the sound review.
- [x] A more prominent, tasteful button to the museum near the foot of About and on Research.
- [x] Gate again, film the changed chapters again with the new sound, refresh the evidence, and report. Filming found three
      more flaws, now fixed and tested: skeletons glowing across the tank, a boat taking on water, and two rooms' music tuned
      like their neighbours'. A repeat of the gate found a fourth: a press made before the museum was ready was lost. The gate
      passed on `da33d45e` (885 passed, 2 skipped, 4 chaos runs); the film, with a chapter on that fix added, is 11:34.
- [x] Keep #231 reviewed, green and free of conflicts throughout. Merged into staging on the owner's word.
- [ ] After #206 lands: the test-suite pull request below.

## Next steps

- Owner decisions: [Owner](owner.md) lists what is waiting (Clarity ID, #71 employment, cover signoff).
- Studies in Emergence: confirm the live Pages build (including a chaos soak against it:
  `.10x/reviews/museum/chaos.py --base https://exios66.github.io/resume/`), then the physical iPhone and
  Android checks in the [development plan](../specs/emergence/museum.md). New rooms and controls extend the chaos
  harness. See [Studies in Emergence](areas/emergence.md).
- After #206 lands, a pull request of its own makes the test suite faster and the same on every platform (owner's
  request, 22 December 2026). Baseline that day with four workers and software-drawn 3D: 839 passed, 2 skipped in
  17:07, then the four chaos runs. Every test stays; time per test is measured first, then waits, worker balance
  and a way to run one area alone. Measured 23 December on four processors: 886 tests hold 2,409 s of work, 98% of it in
  `test_browser.py`, and take 1,061 s; perfectly shared they would take about 600 s, so slow tests are bunching at the end.
  `test_every_control_answers_in_every_space` alone is 587 s, and the first five museum tests are 43% of the total.
  Built and measured on `claude/nice-bell-1dynua`, waiting for #206: tests go into the museum without the nine-second arrival, the
  17 that never look at the 3D picture skip its draw calls, tests are shared out as workers finish, and the ambient-sound test no
  longer depends on which birds sing. The whole gate takes 12:13 instead of about 22 minutes, with the same 891 tests and 11 new.
  `python scripts/checks.py [area]` runs it, or one part, without bash. Not yet run on macOS or Windows; the tests of the bash
  setup scripts still need bash there.
- Next hill-climb segment: fix the measure bar for nested lists (MapReduce artefact) at a segment
  boundary ([Hill-climb](areas/hillclimb.md)).
- In-flight branches that still add files under `.10x/reviews/` must publish them with
  [Evidence](evidence.md) instead when they next rebase.
