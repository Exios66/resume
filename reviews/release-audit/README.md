# Pre-release audit of the terminal and museum (#206, head 71e557ba)

This audit ran in real Google Chrome, Playwright Chromium, Firefox and WebKit on macOS (Apple M2). Touch and phone viewports are emulated; no physical phone was used.

## Found and fixed in 71e557ba

| Gap | Before | After | Regression test |
|---|---|---|---|
| Slow 4G with a 4× CPU slowdown, at 375 px: the museum waited on the 1 MB hall panorama | `before-slow4g-museum-at-3s.png`: an empty hall and "Lighting the gallery…" for 6.9 s | `after-slow4g-hall-at-1s.png`: the hall is lit 0.8–1.1 s after the tap. Login warms the panorama during the boot, and skips it under Save-Data | `test_login_warms_the_museum_hall[False/True]` |
| Back on a phone | Left the page; coming back showed the locked terminal | Closes the museum and returns to the sky. Leaving by ← Sky leaves no extra history entry, and a study chosen in the museum stays in view. Checked in Chromium, Firefox and WebKit | `test_back_closes_the_museum_and_keeps_the_session` |
| Lost WebGL context (a phone backgrounding the tab) | `before-context-loss-812x375.png`: "3D unavailable", with the aquarium, garden and walk off until a reload | `after-context-loss-812x375.png`: back in the hall with "The 3D view was interrupted. Choose a room to reopen it." The next room opens in a fresh view | `test_living_rooms_recover_from_a_lost_gpu_context` |
| A phone held sideways (812×375) | `before-landscape-812x375-sky.png`: the study title ended at 409 px of a 375 px screen | `after-landscape-812x375-sky.png`: the title and its controls fit at 667×375, 812×375, 926×428 and 1024×500. Portrait and desktop are unchanged | Layout measured by script. No browser test |

Each test failed on the previous code and passes on 71e557ba. The full gate passed at 71e557ba: 638 passed and 2,756 subtests passed, 64 Node tests, 19 of 19 versions current.

## Confirmed without changes (`ux.json`, `slow4g.json`)

- **Walk assets:** none load before opt-in. `walk.js`, `rotunda.bin`, `murals.webp`, `reef.js` and `render-passes.js` arrive only when a room is chosen.
- **Slow 4G timings:** the terminal is ready in 2.2 s and login reaches the sky in about 11 s. Entering the aquarium takes about 7 s, because its 854 KB of 3D assets load only on opt-in.
- **Keyboard only:**
  - 12 Tabs reach the prompt, and every stop has a visible focus ring.
  - Login moves focus to Log out.
  - The Museum button can be reached with Tab.
  - The museum is a modal `<dialog>` labelled "Museum of Emergence", and focus stays inside it.
  - The arrow keys change exhibits.
  - Escape closes the museum and returns focus to the Museum button.
- **Accessible names:** every control in the sky and the museum has one. The live regions announce the study, the prompt status and the placard.
- **Without WebGL:** the hall works. Choosing a room says "3D unavailable. Explore with the map or arrows."
- **Full flow (`flow/`):** login, dawn pause, boot, museum, aquarium, garden and logout ran in GPU Chromium, Firefox and WebKit at 375 and 1280 px in light and dark. All 12 runs passed with 0 page errors, 0 console errors and 0 failed requests. Screenshots are kept for 375 light and 1280 dark; see `results-*.json`.

## Not checked

- Physical iPhone and Android devices.
- Safari itself.
- A real screen reader.
- Sustained heat.
- Production CDN compression. The local server sends files uncompressed, and GitHub Pages gzips text, so real transfer sizes are smaller.
