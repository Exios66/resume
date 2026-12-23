# The Museum of Emergence, second round (#231)

Recordings and screenshots of what #231 adds: the aquarium's walk, halls and skeletons, the garden, the airport at night,
the Digital Mailroom, exhibits that perform, case studies beside their exhibits, the guest book, music for every space,
and the way in from About and Research.

From the built `docs/` of `claude/nice-bell-1dynua`, served locally. The last commit that changes the site is `da33d45e`.
It changes only what happens to a press made before the museum's code has arrived (recordings 16 and 17), so every other picture,
taken on an earlier commit, still shows the site as it is:

- Screenshots: `32292e5a`; the Tide hall and the aquarium again on `2f8ff9fd`, after their last fixes.
- Recordings: between `32292e5a` and `2f8ff9fd`, each part after its last visible change; the Axon grove and the Spiral
  pavilion on `3f9dcacd`, with their new tunings. One line of the film's copy differs from the site: it always draws the 3D view at 1920 × 1080, where the site
  picks a size to suit the device.

## Recordings

`recordings/` holds one film per chapter, with sound, and a short silent GIF of each that shows inside a pull request.

| Recording | Part of the museum | Length |
| --- | --- | --- |
| [`01-into-the-museum.mp4`](recordings/01-into-the-museum.mp4) | Into the museum: Home, the terminal, the boot | 0:29 |
| [`02-the-eternal-return.mp4`](recordings/02-the-eternal-return.mp4) | Twin orbits (The Eternal Return) | 0:51 |
| [`03-aeroglobe.mp4`](recordings/03-aeroglobe.mp4) | Flight deck, an airport at night (AeroGlobe) | 1:03 |
| [`04-between-bursts.mp4`](recordings/04-between-bursts.mp4) | Axon grove (Between bursts) | 0:27 |
| [`05-wave-laboratory.mp4`](recordings/05-wave-laboratory.mp4) | Tide hall (Wave Laboratory) | 0:26 |
| [`06-a-fold-in-time.mp4`](recordings/06-a-fold-in-time.mp4) | Spiral pavilion (A fold in time) | 0:26 |
| [`07-digital-mailroom.mp4`](recordings/07-digital-mailroom.mp4) | Sorting hall (Digital Mailroom) | 0:55 |
| [`08-langton-s-ant.mp4`](recordings/08-langton-s-ant.mp4) | The lattice (Langton's Ant) | 0:24 |
| [`09-the-map.mp4`](recordings/09-the-map.mp4) | The map | 0:07 |
| [`10-the-aquarium.mp4`](recordings/10-the-aquarium.mp4) | The aquarium | 2:10 |
| [`11-the-garden.mp4`](recordings/11-the-garden.mp4) | The garden | 1:46 |
| [`12-the-hall-on-foot.mp4`](recordings/12-the-hall-on-foot.mp4) | The hall on foot, and the guest book | 0:38 |
| [`13-logging-out.mp4`](recordings/13-logging-out.mp4) | Logging out and the shutdown | 0:25 |
| [`14-from-about-and-research.mp4`](recordings/14-from-about-and-research.mp4) | The way in from About and Research | 0:24 |
| [`15-on-a-phone.mp4`](recordings/15-on-a-phone.mp4) | On a phone | 0:33 |
| [`16-early-press-desktop.mp4`](recordings/16-early-press-desktop.mp4) | A press before the museum is ready: `4653c5d9` beside `da33d45e` | 0:09 |
| [`16-early-press-phone.mp4`](recordings/16-early-press-phone.mp4) | The same at 375 px | 0:09 |
| [`17-a-slow-connection.mp4`](recordings/17-a-slow-connection.mp4) | The film's own chapter on that press, on `da33d45e`'s site | 0:12 |

Recording 17 was added to the film on 23 December, between chapters 14 and 15, which makes the film 11:34. It is silent, because the
visitor has not turned the sound on, and `rotunda.js` was held back until after the press.

Recordings 16 are silent and not part of the film. The server held `rotunda.js` back for 9 seconds, to stand in for a slow
line; the ring marks the press. The login animation normally gives that code about five seconds' start, so the press was
lost when loading took longer than that, or when reduced motion skips the animation.

How they were made: real clicks, keys and drags on the built site in Chromium. The machine has no graphics card, so each
frame was drawn in software and played back at 24 frames a second. They show how the museum looks and behaves, not how
fast it runs on a real device. The sound is what the page generated, frame by frame, set to one volume for the whole film.
The names in the guest book are made up, and the book is switched off in the site itself.

## Screenshots

`screenshots/<what>-<width>-<theme>.webp`, at 375 and 1280 px in light and dark, 2x. The museum itself is drawn the same in
both themes; the reading panel, About and Research change. They were taken under reduced motion, so the rooms are at
rest; the recordings show them performing, and so do the stills in `reviews/museum-performs`.

## Checks on `da33d45e`

```text
$ bash scripts/hillclimb/hc.sh checks
885 passed, 2 skipped, 3910 subtests passed in 1093.69s
4 passed in 213.34s        (museum chaos runs)
All checks passed.
$ bash scripts/hillclimb/hc.sh findings
polish_defects=0
$ python3 scripts/hillclimb/kpi.py
experience_gaps=0  pages_over_budget=0
```

Runs that failed on the way, and why:

- `016eac2a`: `test_museum_sound_stays_gentle`. The Axon grove's and the garden's music came out 0.80 alike, at the limit.
  `3f9dcacd` gives the grove and the Spiral pavilion tunings of their own, and the test now plays the same two performances
  every time. It gives 0.88 on the older build and passes on this one.
- `4653c5d9`, a repeat after `3f9dcacd` had passed: `test_rotunda_walk_fallback`. A press made before the museum was ready was
  lost, 4 times in 72 tries by repetition. `da33d45e` keeps it: 0 in 150, and
  `test_a_press_before_the_museum_is_ready_is_not_lost` fails before and passes after.
- `da33d45e` with the tests shared out differently (`--dist worksteal`, not how the checks run):
  `test_aquarium_tap_names_the_nearest_animal` passed its 20-second limit while other software-drawn 3D tests ran beside it.
  It passes in the standard run above.

## Not shown

No real phone, tablet or graphics card, no Safari on iOS, no Windows, no screen reader. The sound was measured and not
listened to.
