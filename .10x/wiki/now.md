---
title: Now
summary: The current state of main, open pull requests, live numbers and the next steps. Rewritten, never appended.
tags: [state]
updated: 2027-01-02
---

# Now (2 January 2027)

Trust GitHub over this page for merge state: `gh pr list`, `git log origin/main`. Rewrite this page
when the state changes; move anything that shipped to one line in [History](history.md).

## Main

`main` carries the Museum of Emergence and the Owlcot terminal (#206, merged 24 December): see its line in [History](history.md).
GitHub Pages deploys `main:/docs` to https://exios66.github.io/resume/. The live museum was checked that day: its 116 changed
files match the merged ones byte for byte, it opens at 1280 and 375 px without an error, and two seeded chaos visitors
finished on it. The museum is reached from the card at the end of About and Research, or from Home →
Explore → **Open the Owlcot terminal** → log in → **Museum** (or type `museum`).

#239 to #257 merged from 25 to 28 December (the wave room, calmer sound, the second floor, the Hall of Mirrors, faster browser checks, the
corrected GPAs: 3.56 for the M.S. and 3.79 for the B.S.). Their lines are in [History](history.md).

#283 (search from its icon, calm interface motion, and the museum's gentle release of its 3D view) merged on 30 December. Its files on
the live site match, and there Chromium and WebKit empty the view about a minute after leaving with no forced context loss. The owner's
phone had restarted at that moment; whether the change cures it waits for a try on that phone. #286 then closes a view once it is empty.

#288 (smaller downloads, quiet idle pages, softer pool water) merged on 30 December as `9b513c93`. All 113 of its files on the live site
match, eight pages open there at 375 and 1280 px without an error, and the museum still empties itself in Chromium and WebKit.

#291 (the owner's photographs on Home, About and Research, and a photo viewer) merged on 30 December as `70e679f1`. All 101 of its files on
the live site match, and there Chromium, Firefox and WebKit show each photo, open it whole and put it back. Release `v3.0.1` is the site
without photographs. Minutes after the merge the Render copy gave scripts, fonts and some WebP pictures the cache time in `render.yaml`,
but AVIF, JPEG, PNG and SVG ones ten minutes instead of an hour. The cause is not known.
#293 (the project write-ups say each point once) merged on 31 December as `5f18a128`; its 29 files on the live site match. Only CodeAnt reviewed it.

#299 (the museum's project rooms and its lower level) merged on 1 January as `8d98f8a6`, after #294, #297 and #298. All 53 of its files on the live
site match. Its full browser run passed (754 tests, Chromium for the 3D rooms). What it added and how it is built: [The lower level and the
project rooms](areas/lower-level.md).
#305 (a score for the opened museum, `hc.sh museum`) merged on 1 January as `261ec360`. It changes tools only, not the site.

#304 (the hall's stonework), #309 (diagrams without the role HTML forbids) and #303 (night skies and the entrance, room 14) merged on
1 January as `efc8943e`, `19674236` and `6093c027`. The full gate passed on the tree of #303 (1,663 tests and the four seeded museum runs), all 55
of its changed files on the live site match, and Chromium opens the entrance and the hall there at 375 and 1280 px without an error.
CodeRabbit had no free review left for the last commits of #303 or for #309.

#307 (the Tide hall's doorway in ivory and bronze, step 2 of the [architecture plan](../specs/2027-01-01-museum-architecture-design.md)) merged
on 1 January as `e8541dff`. The full gate passed on its head (1,685 tests and the four seeded museum runs), and all 45 of its changed files on the live site
match.

#306 (the entrance built from the shared register of materials, with a Penrose floor, pierced bronze doors and a plaque) merged on 2 January as
`fe61e64e`. The full gate passed on its head (1,689 tests and the four seeded museum runs), and all 26 of its changed files on the live site match. Its
tests no longer hang on the machine's speed in two places: the sound test loads the pool's recordings first, and the way in first moves the mouse.
#308 (eight rooms' doorways, with the Lattice's one floor of tiles) merged on 2 January as `c6c5a0d0`, after the full gate on its head; its 57 files on
the live site match. Review found that the Lattice's floor had lost its reflections: a missing number reached a shader as NaN, which raises no error.
`test_museum_displays_every_space` now looks for that in every space.

## Numbers on main

| Metric | Value | Bar |
| --- | ---: | --- |
| `polish_defects` | 2 | gate; two tap targets, measured on the tree of #303 |
| `experience_gaps` | 0 | regression guard; since #230 it counts project cards, not projects, without a cover (three projects have no card by design) |
| `excellence_gaps` | 0 | was 3 before #230 |
| `pages_over_budget` | 0 | gate |
| `museum_gaps` | 12 | lower is better, target 0; measured at `8d98f8a6`, before #304 and #303. #303's branch read 16 before #304 was in it; not measured since |

See [Quality bars](quality-bars.md) for what each counts.

## Open pull requests

| PR | What | State |
| --- | --- | --- |
| #310 | Lower level, path and hall in the museum's stone; base is `main` now | the doorways session; full gate running |
| #300 | Room addresses, pictures without 3D, a calmer bar | source conflicts with `main`; needs the lower level (13) and the entrance (14) in Places, the addresses and the pictures, and its stills baked again |
| #301 | Browser evidence tools | standard setup and doctor pass, and since #309 the audit finds nothing with its axe 4.14.1. Playwright 1.66.1 still fails two browser tests, see below |
| #234 | The Mandalay Bay pages rewritten for the rebuilt game | conflicts with `main`; waits for the game's version 2.0 |

#301: in Chromium 161 `test_every_page_layout_and_resources` fails every time, because leaving Langton's Ant while its film downloads is
reported as a failed request (`net::ERR_ABORTED`). `test_aquarium_drag_release_keys_and_failed_target` takes three to four times as long and
ran out of time in a full gate. The cause of that is not known.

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

- After #299: the owner pastes the new `scripts/guestbook/Code.gs` into the guest book's script, or it refuses the lower level's stamp. The 3D
  rooms have not been tried in Firefox, Safari, on a real phone or with a screen reader.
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
