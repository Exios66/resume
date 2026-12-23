# The Museum of Emergence, second round (#231)

Recordings and screenshots of what #231 adds: the aquarium's walk, halls and skeletons, the garden, the airport at night,
the Digital Mailroom, exhibits that perform, case studies beside their exhibits, the guest book, music for every space,
and the way in from About and Research.

Taken on commit `32292e5a` of `claude/nice-bell-1dynua`, from its built `docs/` served locally.

## Recordings

Being filmed on this commit; they will be added to this folder.

## Screenshots

`screenshots/<what>-<width>-<theme>.png`, at 375 and 1280 px in light and dark, 2x, as WebP at quality 90. The museum itself is drawn the same in
both themes; the reading panel, About and Research change. They were taken under reduced motion, so the rooms are at
rest; the recordings show them performing, and so do the stills in `reviews/museum-performs`.

## Checks on the same commit

The full gate ran on `2590a814`, one commit earlier: `bash scripts/hillclimb/hc.sh checks`, 882 passed, 2 skipped, 3,910
subtests; then the four seeded chaos runs, 4 passed; exit 0. `32292e5a` changes only the stylesheet's rules for the museum card's
heading, with a check added to its test; that test passes on it (2 passed) and fails without it. The gate runs again on the
final commit. No page error and no failed request came up while these pictures were taken.

## Not shown

No real phone, tablet or graphics card, no Safari on iOS, no Windows, no screen reader. The sound was measured and not
listened to.
