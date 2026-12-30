# Museum chaos testing

The free-roaming museum has more states than hand-written tests can enumerate: a visitor can hold keys
across a room change, lose the GPU mid-walk, switch tabs with a key down, resize during a load, or leave
and reopen before the browser finishes the last Back. `tests/browser/museum_chaos.py` drives seeded random
visitors through all of it and checks, after every action, the things that must hold whatever they do.

## What a run does

It logs in, then takes random actions weighted by what is on screen:

- **Terminal:** commands (valid, invalid, blank, markup), theme, scroll, logout and login.
- **Hall:** open by button or command, drag, arrow keys, map taps (rooms, pool, gate), Approach and
  Observe, Leave, Escape, Back.
- **Walk:** Free walk, rooms, aquarium, garden; held, overlapping and tapped keys; long strides into walls;
  touch arrows; drags and taps on the 3D view; wheel; the exhibit's own button; Identify and Pause; quality changes (including UHD);
  resizes; reduced motion on and off; window blur and hidden tabs with the key-up lost; WebGL context loss.
- **Faults (`faults=True`):** every museum asset is delayed up to 300 ms and some hall pictures fail.

Every 40 actions it goes back to walking (logging in and opening the museum if needed), so each run spends
time in 3D whatever the dice chose. Every 25 it lets go of everything and checks that the museum comes to rest.

## Invariants

| Invariant | How it is read |
|---|---|
| No uncaught error, no console error | `pageerror`, `console` (aborted requests are expected under faults) |
| At most one 3D canvas; a lost GPU context never stays on screen | DOM and `isContextLost()` |
| The camera is finite, its heading a unit vector, and inside the walkable area of its space | every `eye` uniform the walk sets, tagged with the space it was drawn in; areas written out independently of `walk.js` |
| The camera moves no faster than walking pace (2.7 m/s, plus one 0.15 s catch-up step), or lands on an entry point; with less motion asked for, one tap may put the visitor at the tapped spot at once | consecutive frames, and frames up to 1 s apart |
| The 3D view never draws outside a walk | each frame's space |
| With every input released, the camera stops (where motion was allowed, once a walk to a tapped spot or in from a doorway has ended, which it must); with the museum closed, nothing draws | 0.45 s with no input |
| A closed museum is not walking, holds no focus, and plays no sound | DOM, `document.activeElement`, every `AudioContext` |
| 3D views never pile up: at most one holds graphics memory, once the last has been emptied or lost | objects made and deleted by each WebGL context |

A failure prints the seed and the last 15 actions. Runs follow the screen, so a replay takes the same
choices while the page responds the same way; rerun the seed in the same engine and size.

## In the suite and in a soak

`test_museum_survives_a_seeded_chaos_run` runs four seeds of 100 actions: Chromium at 1024 px, Chromium on
a 375 px touch phone, Chromium with faults, and WebKit (about 1–1.5 minutes each on the suite's CPU-drawn
Chromium). `autoresearch.checks.sh` runs them in a phase of their own after the rest of the suite. For longer soaks, other engines, the GPU, 1280 px, or the live site after a deploy:

```sh
.venv/bin/python tests/browser/museum_soak.py --engines chromium,firefox,webkit --seeds 10-17
.venv/bin/python tests/browser/museum_soak.py --touch --seeds 20-27
.venv/bin/python tests/browser/museum_soak.py --faults --seeds 30-37
.venv/bin/python tests/browser/museum_soak.py --base https://exios66.github.io/resume/ --seeds 1-4
```

## Final soak (200 actions per seed)

GPU Chromium at 1280 px, seeds 10–15; Firefox 10–13; WebKit 10–13; Chromium on a 375 px touch phone 20–23;
Chromium with faults 30–33; WebKit touch 24–25: 24 runs. 20 passed as they ran. Four (Chromium 15, touch
23, faults 33, WebKit 11) read a closed museum in the instant before its `close` event (see harness
lessons); after the check waited for that event, all four passed under eleven browsers at once (Chromium
15 four times, WebKit 11 three times, touch 23 and faults 33 twice each), except two Chromium 15 runs
stopped by the audio device notice noted below; with that notice ignored, Chromium 15 passed three more
times. No museum fault was found in this soak.

## Planted bugs

Each bug below was planted in the built `docs/` copy and the museum's browser tests were run against it
(`-k "chaos or hands_focus or abandoned or versioned or rotunda or walk or museum or aquarium or back_closes
or login or logout"`). A bug counts as caught when a test that passes on the clean build fails.

| Planted bug | Caught by |
|---|---|
| No collision (`inside()` always true) | all four chaos seeds ("outside the walkable area"); `test_rotunda_walk`; `test_museum_rooms_and_living_collections` |
| Walking three times too fast | all four chaos seeds ("camera moved 0.86–1.2 m"); `test_rotunda_walk[375]`; `test_walk_short_steps_and_independent_controls` |
| A blur keeps held keys | `test_a_key_let_go_elsewhere_does_not_keep_walking[blur]`; `test_aquarium_idle_fade_resumes_after_blur_drops_a_held_key` |
| A hidden tab keeps held keys | `test_a_key_let_go_elsewhere_does_not_keep_walking[hidden]` (the stuck key shows on the next input) |
| Entering a room keeps the old position | all four chaos seeds; four aquarium tests; `test_museum_rooms_and_living_collections` |
| Closing the museum leaves the walk running | all four chaos seeds ("still walking"); `test_rotunda_walk`; `test_museum_rooms_and_living_collections` |
| Closing the museum leaves its sound playing | chaos `chromium-1`, `chromium-3-faults` and `webkit-4` ("audio still running"); `test_museum_ambient_sound_is_opt_in_and_follows_the_space`, since it leaves with the sound on |
| A lost GPU context stays on screen | all four chaos seeds ("frozen 3D view"); `test_museum_rooms_and_living_collections` |
| A pending Back closes a reopened museum | `test_leaving_and_reopening_at_once_keeps_the_museum_open` (both orders) |
| Focus stays in the closed museum (Safari) | `test_closing_the_museum_hands_focus_back[Leave-webkit]` and `[Escape-webkit]` |
| A failed or abandoned 3D start keeps its GPU context | both `test_an_abandoned_or_failed_3d_start_gives_back_its_gpu_context` cases; chaos `webkit-4` before #283; `chromium-3-faults` since ("2 3D views hold graphics memory at once") |

Three existing tests (`test_aquarium_kelp_sways_with_the_water`, `test_museum_ambient_sound_is_opt_in_and_follows_the_space[1280]`,
`test_aquarium_species_guide_and_observing[1280]`) also failed on the clean build while the chaos runs shared the
machine, and pass without them; they are not counted above. That is why the gate runs the chaos seeds in a
phase of their own.

## Found by these runs, and fixed in #206

- **Leave and reopen closed the museum.** Closing pushes an asynchronous Back; reopening before it landed let
  its `popstate` close the new visit. Both orders are handled now (`returning` in `scope.js`).
- **An abandoned 3D start kept its GPU context.** Closing the museum during the mesh download, or a failed
  download, left the context alive until garbage collection; `renderer()` releases it at once (since #283 by deleting what it made, not by a forced loss).
- **Safari left focus in the closed museum.** Focus now returns to the opener, else the museum entry.
- **Deploy skew.** Modules imported each other by bare name, so for up to ten minutes after a deploy a
  returning visitor could pair new and cached modules. The build now stamps each import with its hash.
- **An unhandled `AudioContext.resume()` rejection** when leaving the page; now caught.

Harness lessons: movement is timed by animation frames, not the paint clock; the walk catches up by up to
0.15 s after a stall; a Back can replace the document, so totals accumulate per page; Playwright globs
like `**/rotunda.bin` do not match a stamped `rotunda.bin?v=…`; a dialog is closed before its `close`
event runs the museum's clean-up, so a read can land in between. The final soak caught that four times
(Chromium seeds 15, 23 and 33, WebKit seed 11): by the next read the walk had ended and focus was on the
museum entry. The check now waits 250 ms for that event before judging a closed museum, and a museum that
never cleans up still fails (planted bugs below, rerun after the change). Under 11 browsers at once, Chromium twice
reported that its audio device failed (a console message from the browser; the page raised nothing). The
harness ignores that one message, so recovering from a real audio device failure is not tested.
