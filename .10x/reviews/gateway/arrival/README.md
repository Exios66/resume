# Owlcot arrival: from the boot to the first orbit without a pause or a cut

Review of the login sequence on `feature/emergence-gateway` (#207) at `76522719`, and the change that followed. The sequence already worked; this pass removes the moments where it stopped being one continuous move.

## What was wrong at 76522719

Measured from real-time recordings (`before-arrival-1280.mp4`, `before-arrival-390.mp4`, Chromium headless) and frame differences at 25 fps:

1. **Dead air.** At 1280 × 800 the curved glass covers the screen about 4.5 s into the boot, but the boot ran a fixed 5.3 s. For about 0.6 s the screen showed a still sky (mean frame difference near 1 of 255), with "Skip intro" still showing.
2. **A hard cut at the hand-over.** In one frame the title, the series line, both arrows, the rotation slider, the note, the "Explore" link, the two corner buttons and the dark veil under them all appeared, together with a part of the orbit already drawn (`before-handoff-cut-1280.jpg`).
3. **A stall at the hand-over.** The study was integrated and the figure below mounted and started in the same moment: a long task of 50–71 ms in every run, and frame gaps over 40 ms that add up to 117–167 ms a run at 1280 px and 50–67 ms at 390 px (`handoff.txt`). A phone is several times slower.
4. **A jump at the end of the reveal.** The single light that draws the run jumped from its last sample to the first, and three more lights appeared at once.

## Design plan

The page already has its identity: night `#050913`, phosphor `#7bffae`, lamp amber `#ffd596`, glass cyan `#66edff`, ember `#ffae70`, title paper `#fff6de`; JetBrains Mono for the machine and Newsreader for the study's name. Nothing there changes. The plan is about time:

- One orchestrated moment, and it belongs to the orbit. The camera finishes its push, a single point lights in the sky and falls into the attractor; only then do the words arrive.
- No frame where nothing changes, and no frame where everything changes.
- The chrome is quiet: opacity only, once per login, in reading order (veil, title, series, arrows, slider and links, corner buttons), all settled within 1.8 s. The generic alternative, a fade-and-slide on every block, was rejected; only the title rises, by 5 px.
- Anything that shows keyboard focus is never held back, so a keyboard login lands on a visible "Log out" at once (this keeps the earlier CodeAnt finding about an opacity-zero hold fixed).
- Reduced motion and forced colours keep the current behaviour: no boot, no arrival, everything at once.

## What changed

- `scope.js`: the boot ends as soon as the glass fills the viewport after the scanlines have gone (4.3 s at the earliest), instead of at a fixed 5.3 s. Coverage is measured on the largest rectangle inside the glass outline, so a portrait phone, whose glass fills the screen late, keeps the full push.
- The study is integrated while the log types (`setTimeout` 120 ms into the boot), and `emergence.js` now shares one integration per study between the sky and the figure below (`runs(i)`), so the figure no longer integrates again. The figure starts in an idle callback (500 ms at most) rather than in the hand-over frame.
- The reveal clock starts on its first painted frame and eases in and out, so the run falls in from its first sample.
- Lights fade at the open ends of a run, so the head that draws the run hands over to the cycling lights without a jump; the three new lights ramp in over 0.9 s. A still view (paused, rotated, reduced motion) keeps all four lights.
- `scope.css`: the veil under the controls moved to a pseudo-element so it can fade with them; the `arriving` class drives the order above and is removed after 2.2 s or on logout.

## Proof

| Claim | Proof | Before → after |
|---|---|---|
| The boot hands over when the sky fills the screen, and the title and controls arrive behind the orbit while a focused control is visible at once | `test_owlcot_arrival_hands_over_without_a_pause[1280-800, 375-812]` | fails on 76522719 (5,264 ms boot; no arrival) → passes |
| Reduced motion has no arrival | `test_emergence_gateway` (reduced motion, 320/375/1280) | new assertion, passes |
| One integration per study, shared | `node --test tests/node/emergence.test.cjs` | new test, passes |
| No stall at the hand-over | `node handoff.cjs <w> <h> <url>`, five runs each, `handoff.txt` | Frame gaps over 40 ms, added up per run. 1280: long task 57–71 ms in 5/5 runs, gaps 117–167 ms → 50 ms task in 1/5, gaps 0–50 ms; 390: long task 50–70 ms in 5/5, gaps 50–67 ms → none |
| Boot and boot-down in three engines | `node .10x/reviews/gateway/check.cjs` (now also logs out with motion) | Chromium, WebKit and Firefox at 320, 375 and 1280 px, both themes; boot-down at 375 and 1280 px |

Recordings: `arrival-1280.mp4`, `arrival-390.mp4` (after) beside `before-arrival-*.mp4`. Frame sheets: `before-sequence-1280.jpg`, `after-handoff-1280.jpg` (six frames a second from the push to the settled chrome), `before-reveal-end-1280.jpg` and `after-reveal-end-1280.jpg`. The regenerated captures one level up (`boot-`, `transfer-`, `portal-`, `trace-`, `lorenz-`) show the new timing; `trace-*` now catches the title mid-arrival.

## Not checked

Real phones and low-end devices: the stall numbers come from headless Chromium on a container CPU. The hand-over still costs one 50 ms frame at 1280 × 800, from mounting the studies section; mounting it earlier would put the studies in the page before the boot ends, which the gateway tests forbid. The boot-down timing is unchanged. Screen-reader wording during the arrival was not checked; the live region and labels are the same as before.
