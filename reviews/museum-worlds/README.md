# The Museum of Emergence, second round (#231)

Recordings and screenshots of what #231 adds: the aquarium's walk, halls and skeletons, the garden, the airport at night,
the Digital Mailroom, exhibits that perform, case studies beside their exhibits, the guest book, music for every space,
and the way in from About and Research.

From the built `docs/` of `claude/nice-bell-1dynua`, served locally. The last commit that changes the site is `3f9dcacd`.
Each picture was taken on it or on an earlier commit that draws the same picture:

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

How they were made: real clicks, keys and drags on the built site in Chromium. The machine has no graphics card, so each
frame was drawn in software and played back at 24 frames a second. They show how the museum looks and behaves, not how
fast it runs on a real device. The sound is what the page generated, frame by frame, set to one volume for the whole film.
The names in the guest book are made up, and the book is switched off in the site itself.

## Screenshots

`screenshots/<what>-<width>-<theme>.webp`, at 375 and 1280 px in light and dark, 2x. The museum itself is drawn the same in
both themes; the reading panel, About and Research change. They were taken under reduced motion, so the rooms are at
rest; the recordings show them performing, and so do the stills in `reviews/museum-performs`.

## Checks on `3f9dcacd`

```text
$ bash scripts/hillclimb/hc.sh checks
884 passed, 2 skipped, 3910 subtests passed in 1057.58s
4 passed in 212.38s        (museum chaos runs)
All checks passed.
$ bash scripts/hillclimb/hc.sh findings
polish_defects=0
$ python3 scripts/hillclimb/kpi.py
experience_gaps=0  pages_over_budget=0
```

The gate ran once before on `016eac2a` and failed on `test_museum_sound_stays_gentle`: the Axon grove's and the garden's
music came out 0.80 alike, at the limit. `3f9dcacd` gives the grove and the Spiral pavilion tunings of their own, and the
test now plays the same two performances every time. It gives 0.88 on the older build and passes on this one.

## Not shown

No real phone, tablet or graphics card, no Safari on iOS, no Windows, no screen reader. The sound was measured and not
listened to.
