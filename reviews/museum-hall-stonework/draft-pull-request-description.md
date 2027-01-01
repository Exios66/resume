## Summary

The museum's hall now looks built rather than blocked out. The floor has a Penrose tiling with the museum's thesis cut round it, the six exhibits stand on turned plinths of green marble, ivory stone and bronze, and pierced bronze grilles run under the murals. It is the first package of the plan in #302.

Two faults in the drawing came to light on the pale stone, and both are mended. The finishing pass works at half size and read its depth exactly between two rows, so rounding chose the wrong one now and then: dark bands lay across every floor in the museum. And the sides of the old tiles under the medallion showed through it as hairlines.

Refs #302 (the rest of the plan is listed under "Not checked, and known limits").

## What ships, and the proof

| # | Claim: what a reader sees or can do | Proof: test, record or measure | Parent → this PR | Evidence |
|---|---|---|---|---|
| 1 | The hall's floor has a true Penrose tiling: two rhombs, no gap and no overlap, and five-fold order | `tests/node/architecture.test.cjs`, "a true Penrose tiling" | new behaviour; fails when the cut's ratio is changed | floor, below |
| 2 | The thesis and a line about the tiling are cut round it in clean letters. The thesis is also the hall's caption, so it does not depend on seeing the floor | same file, "the words in the floor" | new behaviour; fails without the fix for repeated points | floor, below |
| 3 | Turned plinths cover the old twelve-sided blocks completely, and a visitor cannot walk into them or trip on the floor | same file, "the plinths cover the blocks": checked against the hall's own mesh and walking rules | new behaviour; fails on the first outline, whose corners showed | plinth, below |
| 4 | Every material has one fixed number, clear of the numbers the lift uses for its moving parts | same file, "a material keeps its number" | new behaviour | swatches, below |
| 5 | No dark bands lie across the floor, and nothing shows through the medallion | `tests/browser/test_browser.py::test_the_hall_medallion_is_drawn_without_lines`, in levels of 255, limit 4 | band 20.7 → 1.0 without and with the first fix; hairline 23.6 → 2.2 without and with the second | bands, below |
| 6 | The other rooms lose the same bands and change in no other way: the finishing pass is shared | nine rooms drawn from both trees at 640 by 400 with `museum-views.cjs`; the difference is the bands, and the average light moves by 0.3 to 1.6 levels | bands on `main` → none | rooms, below |
| 7 | `museum-views.cjs` photographs the walk from fixed places, counts draw calls and corners, and shows the materials side by side: the baseline tool #302 asks for first | same file, "the museum's camera" (2 tests) | new behaviour | below |

## Visual and interaction evidence

Main on the left, this pull request on the right.

| View | 375 px | 1280 px |
|---|---|---|
| The hall, in the free walk | @@hall-375@@ | @@hall-1280@@ |
| The floor | @@floor-375@@ | @@floor-1280@@ |
| The hall from the gallery upstairs | @@gallery-375@@ | @@gallery-1280@@ |
| Bands on the floor, at full size | | @@bands@@ |
| Three other rooms: main, this PR, and the difference made eight times stronger | | @@rooms@@ |
| A plinth | | @@plinth-1280@@ |
| The guided hall (this pull request only) | @@guided-375@@ | @@guided-1280@@ |
| The materials: old stone, green marble, ivory, bronze, grille, old brass | | @@swatches@@ |

- [x] Every changed page at 375 and 1280 px. The museum has one night palette, so light and dark look the same inside it
- [x] The changed state is shown: both the guided hall and the free walk
- [x] Before and after side by side

## Verification

Head commit: `@@HEAD@@`

```text
$ . .autoresearch-tools/env.sh && "$QUARTO" render
$ bash autoresearch.checks.sh
@@GATE@@
$ .venv/bin/python scripts/hillclimb/kpi.py
@@KPI@@
```

- [x] `docs/` was regenerated from source with the pinned Quarto; nothing under `docs/` is edited by hand
- [x] The full gate passes on the head commit
- [x] Each new or changed behaviour has a test that fails without the change
- [x] No page is over its weight budget. The guided hall's eight pictures grow from @@OLDKB@@ KB to @@NEWKB@@ KB together
- [x] Nothing new moves
- [x] No new controls
- [ ] Hill-climb keeps: not applicable

Engines actually exercised: Chromium for the gate, with the Firefox and WebKit cases it contains. The hall's first version also drew without errors in Firefox and WebKit through `museum-views.cjs`.

| Metric | main | this PR |
|---|---|---|
| `polish_defects` | not measured | not measured |
| `experience_gaps` | not measured | @@GAPS@@ |
| `excellence_gaps` | not measured | not measured |
| Hall, draw calls and corners in one view | 39 and 136,162 | 39 and 187,378 |
| Hall, milliseconds a frame on a CPU-only renderer, two runs | 224, 215 | 246, 249 |
| Corners in the hall's mesh, of 65,536 | 37,198 | 49,144 |

## Tests changed on purpose

None changed; one browser test is added. `autoresearch.checks.sh` now also runs the new test file.

## Not checked, and known limits

- The bands and hairlines were measured on a software renderer. A real card may have drawn them fainter or not at all.
- Real phones and tablets, Safari, screen readers, and the frame rate on a real graphics card.
- **Merging with #303:** both bake the hall's eight pictures again, so those files conflict. Whichever lands second runs `node scripts/build/make-hall.cjs` and renders. The sources merge without conflicts, and the two look right together.
- **Merging with #299 and #300:** only files under `docs/` conflict; a render settles them. #300's still of the gallery was taken before this floor and may need taking again.
- The guided hall stands in the middle of the medallion and cannot look down at it; it is seen in the free walk and from upstairs.
- Still to come from #302: terrazzo, ceramic, glass, walnut and iron; the Voronoi and branching ornament; and the other rooms, where #299 already fits out the Tide hall.
- Left out on purpose: the frieze of words on the cornice, which the arches would hide, and a second system of contact shadows, because `render-passes.js` already has one.
- Wiki notes wait for the merge.

## Reviewer guide

- Start with: `texelAt` in `assets/emergence/render-passes.js`, which every room uses; then the blocks marked `#if hall<0 && PLAIN` in `assets/emergence/walk.js`, and the numbering in `assets/emergence/materials.js`.
- Generated, no line-by-line review needed: `docs/`, `assets/emergence/atrium.webp` and `plinth*.webp`.
- Hand-off docs: [ ] wiki edits after the merge  [x] `.github/BUILDING.md` and `scripts/hillclimb/README.md` updated
