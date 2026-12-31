---
title: Now
summary: The current state of main, open pull requests, live numbers and the next steps. Rewritten, never appended.
tags: [state]
updated: 2026-12-31
---

# Now (31 December 2026)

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
with recorded continuations for the selected neuron, a random control and a baseline. #254 shortened the homepage and improved museum
touch navigation. #252, the Hall of Mirrors ([plan](../specs/2026-12-27-hall-of-mirrors-design.md)), merged on 28 December, and its files
on the live site match. #255 sped up browser checks and fixed Wave Lab and Flight Deck visibility. #257 corrected the GPAs: 3.56 for the
M.S. and 3.79 for the B.S. #256 brings the museum's music back promptly on a return visit.

#283 (search from its icon, calm interface motion, and the museum's gentle release of its 3D view) merged on 30 December. Its files on
the live site match, and there Chromium and WebKit empty the view about a minute after leaving with no forced context loss. The owner's
phone had restarted at that moment; whether the change cures it waits for a try on that phone. #286 then closes a view once it is empty.

#288 (smaller downloads, quiet idle pages, softer pool water) merged on 30 December as `9b513c93`. All 113 of its files on the live site
match, eight pages open there at 375 and 1280 px without an error, and the museum still empties itself in Chromium and WebKit.

#284 (a project's title and drawing carry over to its live site), #290 (a readable moment in the LLM Island picture) and #292 (a shorter
RVL-CDIP report, and Mailroom-ML spelled so on the résumé and its PDF) merged the same day. The five files checked for #292 match on
the live site.

#291 (the owner's photographs on Home, About and Research, and a photo viewer) merged on 30 December as `70e679f1`. All 101 of its files on
the live site match, and there Chromium, Firefox and WebKit show each photo, open it whole and put it back. Release `v3.0.1` is the site
without photographs. Minutes after the merge the Render copy gave scripts, fonts and some WebP pictures the cache time in `render.yaml`,
but AVIF, JPEG, PNG and SVG ones ten minutes instead of an hour. The cause is not known.

#293 (the project write-ups say each point once) merged on 31 December as `5f18a128`; its 29 files on the live site match. CodeRabbit had
no free review left, so only CodeAnt reviewed it.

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
| #234 | The Mandalay Bay pages rewritten for the rebuilt game | conflicts with `main`; waits for the game's version 2.0 |

`main` carries the finished Hermes film (#276, #277), merged on 30 December and live. Its flicker in the light theme measures 45.2%
by a strict per-dot method, over the 25% limit; the pull request says how it was measured. #280, #275, #279, #281 and #282 merged the same day,
and their live pages match `main`; the cache rules of #280 have not been seen on Render itself. The branch `film/hermes-boot` holds another dancing owl, never opened as a pull request.

The guest book stays closed until the owner sends the address of its store ([steps](../../scripts/guestbook/README.md)); it goes in
`data-guest-book` in `emergence.qmd`. Nothing merges
without the owner's word: [Workflow](workflow.md).

`tests/python/test_card_claims.py` checks the figures in its `FIGURES` map, with their surrounding words, against the card and the
case study. When writing a card, take numbers and model names from the case study, and say when a result is an upper bound, untested
or unpublished.

## Next steps

- CodeAnt rejects the file filters in `.codeant/configuration.json`: it wants `include_files` and `exclude_files` as strings, not lists
  (its note on #293). `tests/python/test_review_bots.py` reads the lists, so change both together.
- The five points under "Document intelligence" on the Projects page repeat the cards below them. Cutting some leaves a hole in the
  two-column grid, so the layout has to change with them.
- After #291: a try of the photo viewer on a real phone (swipe, pinch, close). The photo files are 2048 px on the long side; larger
  originals from the photographer would show more in the viewer.
- After #288: a try of the museum on the owner's phone (walk the hall, leave, stay two minutes), and the owner's ear on the softened
  pool water. Entering the aquarium stalls for seconds without a graphics card; nobody has measured it with one.
- AeroGlobe's pages describe its full recorded day (22 December 2026), pinned to `0b6318d`. The live demo shows that day. If the
  demo gets another recording, its numbers, captures and pin here must follow.
- Studies in Emergence: the physical iPhone and Android checks in the [development plan](../specs/emergence/museum.md),
  one of them with Reduce Motion on. New rooms and controls extend the chaos harness. See
  [Studies in Emergence](areas/emergence.md).
- `scripts/evidence/publish.py` and `scripts/wiki/kg.py`: split their long `main` functions, in a pull request of their own to
  `main` (owner's review of #206).
- Owner decisions: [Owner](owner.md) lists what is waiting (Clarity ID, #71 employment, cover signoff).
- Measure the slowest browser tests again on hardware and software rendering. Since #255 the parallel gate uses
  `--dist=worksteal` for its main phase and reports the ten slowest phases in each run. Selected control tests use
  `_UNDRAWN` to skip triangle drawing. Separate tests render all 14 spaces at phone and desktop widths.
  Use the [focused museum command](../../scripts/hillclimb/README.md) for a single-area run and compare timings
  with the full gate before changing worker counts.
- Next hill-climb segment: fix the measure bar for nested lists (MapReduce artefact) at a segment
  boundary ([Hill-climb](areas/hillclimb.md)).
- Open branches from before #270 still track `.10x/`: when they merge `main`, accept the deletion, then publish their
  edits to these notes with `notes.py push` once they land ([Evidence](evidence.md)).
