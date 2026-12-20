# Terminal and museum load-in animations: browser and user-flow test

Every run walks the full user flow on the built site (`docs/`, served locally at `/resume/`):

1. Type `login` on the Owlcot terminal.
2. Morningstar Unlimited unlocks.
3. Dawn pause: the meter fills and Venus rises.
4. CRT boot, then arrival in the sky.
5. Museum entry and the hall ("Drag to turn").
6. Aquarium, then garden.
7. Leave the museum, `Exit`, and shutdown.
8. Back to the locked `guest@owlcot` terminal.

Phones use 375×812 with touch and taps (Firefox has no `isMobile`). Desktop uses 1280×800. Each size runs in light and dark, and reduced-motion runs cover both sizes. Each run collects page errors, console errors, failed requests, timings and requestAnimationFrame intervals for each segment.

## Result

All 22 flow runs passed in GPU Chromium (Apple M2 over ANGLE Metal), software Chromium, Firefox and WebKit, plus 4 headed Firefox runs. Every run had 0 page errors, 0 console errors and 0 failed requests.

## Fixes covered

- **Dawn pause (`scope.js`):** the stars and pines are painted once for each canvas size and palette, then reused. Only the rising star is drawn on each frame. Before the fix, every frame repainted about 1.1 M path segments. The regression test `test_dawn_beat_reuses_the_painted_night` fails on the old code (1,916,838 vs 827,706 `lineTo` calls) and passes on the new.
- **Museum opening (`rotunda.js`):** the 4608×2304 panorama is read back and colour-remapped in a worker (`OffscreenCanvas` and `createImageBitmap`). On the main thread this took 240–295 ms. Browsers without those APIs, or where the worker cannot start, use the previous inline path. `test_museum_paints_its_panorama_off_the_main_thread[works|fails]` covers both: the worker case fails on the old inline code, and the failing-worker case hung at "Lighting the gallery…" before the error handler was added. Both paths were also checked by hand in Firefox and WebKit.
  - The hall canvas hash is identical before and after in Chromium and WebKit.
  - Firefox's hall canvas differs between two loads of the old build too, so Firefox can't be compared by hash. Decoded pixels match exactly between the two paths in all three engines.

## Clean frame measurements (no video or screenshots)

Desktop 1280×800, two repetitions each. Values are fps, the longest frame, and the number of frames over 50 ms.

| Engine | Segment | Before | After |
|---|---|---|---|
| Firefox, headed | dawn pause | 27–28 fps · 117–133 ms · 17–18 long | **58–59 fps** · 83 ms · 1 long |
| Firefox, headed | museum open | 57 fps · 183 ms · 2 long | 57 fps · 133–183 ms · 2–3 long |
| Chromium, GPU | dawn pause | 56–60 fps · 33–200 ms | **60 fps** · 17 ms · 0 long |
| Chromium, GPU | museum open | 58 fps · 167–200 ms · 2 long | **59.5 fps** · 67 ms · 1 long |
| WebKit | dawn pause | 60 fps · 28–36 ms | 60 fps · 26–41 ms |
| WebKit | museum open | 57–58 fps · 129–136 ms · 2–3 long | 58–59 fps · 104–115 ms · 1–2 long |

The Firefox museum-open long frames come from the panorama projection, which still runs on the main thread, and from layout.

## Flow runs (video recording on)

Values are fps for each segment. See `results/*.json` for p50, p95, max and timings. Recording video costs frames, especially in headless Firefox, and a screenshot taken mid-pause falls inside the dawn segment.

| Run | Page load | Dawn pause | CRT boot | Arrival | Museum open | Aquarium | Garden |
|---|---|---|---|---|---|---|---|
| Chromium GPU 375 | 59–60 | 60 | 60 | 60 | 50–53 | 60 | 60 |
| Chromium GPU 1280 | 59–60 | 60 | 60 | 60 | 50–60 | 60 | 60 |
| WebKit 375 | 60–61 | 59–60 | 59–60 | 60 | 49–65 | 60 | 59–60 |
| WebKit 1280 | 59–60 | 58 | 58 | 60 | 48–61 | 56–57 | 57 |
| Firefox, headed, 375 | 55 | 57–60 | 50–59 | 58–59 | 30–33 | 50–58 | 57–58 |
| Firefox, headed, 1280 | 54–55 | 36–37 | 46 | 49–52 | 26–29 | 48–53 | 54–58 |
| Software Chromium 1280 | 56 | 58 (35 before) | 59–60 | 60 | 43–49 | 9–10 (SwiftShader) | 60 |

Timings:

| Step | Time |
|---|---|
| Typing `login` to unlock | 0.8–1.1 s |
| Dawn pause | 1.6–2.3 s |
| CRT boot | 4.4–5.4 s |
| Typing `login` to the settled sky | 10.5–10.7 s |
| Museum entry to "Drag to turn" | 0.23–0.68 s |
| Aquarium tap to inside the room (GPU, or WebKit/Firefox) | 0.22–0.47 s (software Chromium 1.8–3.2 s) |
| Logout to locked | 5.6–6.1 s |
| Reduced motion | no dawn pause or boot: `login` to sky in 0.06–0.29 s, logout in under 20 ms, museum ready in 0.3–0.5 s |

## Files

- `results/`: one JSON file and one log for each engine.
- `screens/`: the nine flow stages for each run, named `<engine>-<width>-<theme>-<n>-<stage>.png`:
  - GPU Chromium: all four layouts.
  - Firefox and WebKit: 375 light and 1280 dark.
  - Reduced-motion GPU Chromium.
- `screens/firefox-headed/`: the headed Firefox runs.
- `video/`: recordings of the whole flow.

## Not checked

- Real phones and tablets: touch was emulated in desktop engines.
- Headed WebKit, and Safari itself.
- Chrome on Windows or Linux.
- Low-end GPUs.
- Headless Firefox frame rates at 1280 are low in both old and new code (14–22 fps) and do not match headed Firefox. They are treated as a headless artifact.
