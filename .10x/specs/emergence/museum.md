# Museum of Emergence development plan

[Progress and review in #211](https://github.com/Exios66/resume/pull/211) · [Build instructions](../../../.github/BUILDING.md#museum-of-emergence) · [Capture set](../../reviews/museum/)

A visitor starts at the old monitor, opens a local Owlcot session, and explores a museum of experiments and project case studies. The seven exhibits share a central hall. Each opens a dedicated 3D space. The map center opens the grand aquarium and a separate path leads to the glass garden. A visitor who cannot use 3D can still reach every study and case study through the guide; the aquarium and garden need WebGL 2.

## Checkpoint ledger

A check means implemented and exercised on the branch. Only the release section records merge and deployment. For each follow-up, add the commit or PR, command, outcome, evidence and any remaining limits before checking its box. Keep the PR checklist synchronized with this ledger.

| Checkpoint | Source and dependency | Acceptance and proof |
|---|---|---|
| A · Entrance | [#206](https://github.com/Exios66/resume/pull/206) → [#207](https://github.com/Exios66/resume/pull/207) at ab692873 | Existing Home link, CRT boot, local login, study picker and shutdown. Inherited from the parent. See test_emergence_gateway. |
| B · Guided museum | 19b9cd6b | Login unlocks Museum and the museum command. Drag, arrow controls, floor plan and six destinations work. See test_rotunda at 375 and 1280. |
| C · Continuous walk | fd872362 | The camera translates between arbitrary positions on a bounded floor. Test actual shader coordinates, forward clearance, strafing, turning and exit in test_rotunda_walk. |
| D · Recovery | fd872362 | Block the mesh request and open AeroGlobe from the map with test_rotunda_walk_fallback. |
| F · Fidelity and frame rate | This checkpoint | Shadow-mapped lighting, a cached reef pass, three instanced animal batches, sharper Blender panoramas and an Auto/UHD quality control. See test_rotunda_walk (UHD buffer 3840×2160) and the [frame-time script](../../reviews/museum/fps.cjs). |
| G · Living aquarium and shadows | feature/museum-lifelike-aquarium | Smooth-shaded, skinned creature models with deformation and soft shadows; species guide; observing mode; softer filtered shadows in every room. See test_aquarium_species_guide_and_observing at 375 and 1280, the aquarium tests in tests/node/emergence.test.cjs and the [aquarium capture script](../../reviews/museum/aquarium-life.cjs). |
| H · Kelp, sound and tour | feature/museum-kelp-sound-tour | 172 kelp plants sway on the aquarium clock and keep clear of the large animals; opt-in generated ambience for the halls, aquarium and garden; a recorded tour from the Owlcot login through every kind of space. See test_aquarium_kelp_sways_with_the_water, test_museum_ambient_sound_is_opt_in_and_follows_the_space at 375 and 1280, the kelp tests in tests/node/emergence.test.cjs and the [tour recorder](../../reviews/museum/tour.cjs). |
| E · Review | [Walkthrough](../../reviews/museum/walk.cjs) and PR checks | Record head-specific results on #211. Local verification and hosted checks are separate. |

## Completed work

- [x] Inspect the current parent and use its login, pause, selection and logout behavior. Keep the public entry on Home and the gallery inside the authenticated local view. Login is an interaction, not access control.
- [x] Build a Roman rotunda in Blender with fluted columns, radial brass inlays, six Art Deco bays and a central lantern. Bake an atrium and plinth panorama. Quantize the images and use nearest-neighbor pixel scaling.
- [x] Derive study medallions from the actual normalized trajectories. Give project exhibits distinct motifs and direct links to full case studies. Keep the guide usable by keyboard, pointer and touch.
- [x] Add a top-down plan, visitor sprite and selectable plinths. Match the guided camera and floor plan by bay and distance.
- [x] Export indexed geometry from the same Blender mesh. Load the 408,348-byte mesh and WebGL 2 renderer only when a 3D view is requested.
- [x] Add continuous forward, backward, lateral and turning inputs, pointer drag, on-screen hold controls, time-based speed, collision limits, and automatic proximity prompts. Clear held input on blur, visibility changes and exit.
- [x] Return to the guided tour with End walk, to the sky with Escape, and to a live study or full case study from the relevant display. Retain the guided route on a failed mesh request.
- [x] Capture the tour, map, walk and nearby exhibit at 375 and 1280 pixels under both system themes. Exercise the approach, study and exit in Chromium, Firefox and WebKit. These are desktop browsers with emulated viewports.

## Exhibit inventory

| Clockwise stop | Display | Action |
|---|---|---|
| 1 | The Eternal Return | Lorenz, study index 1 |
| 2 | AeroGlobe | projects/aeroglobe.html |
| 3 | Between bursts | Hindmarsh–Rose, index 0 |
| 4 | Wave Laboratory | projects/wave-laboratory.html |
| 5 | A fold in time | Rössler, index 2 |
| 6 (west pier) | Digital Mailroom | projects/digital-mailroom.html |
| 7 | Langton’s Ant | projects/langtons-ant.html |

In the guide, select a medallion or step closer. In Free walk, use W/S or up/down to walk, A/D to strafe, left/right to turn, or drag to look. Hold the on-screen arrows on touch devices. Approach and face the object to reveal the action. The sky retains rotation, time controls, equations and study details. The map represents the guided stops and the central tank. End walk returns to the last selected display, without saving an exact camera pose.

## Environment checkpoint

- [x] Replace the checker floor and plain colonnade with a Blender compass floor, recessed murals, lamps, marble, patterned brass and inset light. Use the portfolio’s Newsreader, Inter and JetBrains Mono typography for the collection labels and controls.
- [x] Give each project a walkable room. Choose **Enter room** from a selected exhibit. Use the project or study action inside it. **Hall** returns to the guided exhibit and Escape returns to the sky.
- [x] Open **Aquarium** from the header or the pool at the center of the map. **Garden** changes to the conservatory. Hold arrows to move or turn, use WASD to move and strafe, or drag to look around.
- [x] Keep the guide functional if the mesh fails. Cancel a load when the dialog closes. Ignore a second pointer while a drag is active. See test_walk_reopen_and_second_pointer and test_rotunda_walk_fallback.
- [x] Test room identity, project routes, aquarium play and pause, and the central map route with test_museum_rooms_and_living_collections. Check the visible states with the [capture script](../../reviews/museum/spaces.cjs).

| Destination | Spatial design and connection to the work |
|---|---|
| Twin orbits | Paired brass vaults frame a luminous section of the Lorenz trajectory. A star field replaces the masonry backdrop. |
| Flight deck | An airport's roof terrace at night. A wire globe with geographic and orbital lines stands at the end of a painted runway, and a small aircraft circles it. Beyond the rail airliners wait at their gates, take off, land and cross the moon. The routes and the traffic are illustrative; the recorded flights are in the case study. |
| Axon grove | Forked fibers surround a three-dimensional section of the Hindmarsh–Rose trajectory. |
| Tide hall | A wooden pier runs out between two illustrative wave fields under ribs and deck lights, and stops short of a lapstrake sailing boat lying in the water off its end. The boat floats: its height, pitch and roll come from the water under it (`sea` in render-passes.js), and the pier shelters its berth. This scene is separate from the validated project simulator. |
| Spiral pavilion | A rising helix surrounds the Rössler trace. The steps are architectural, with walking confined to the ground floor. |
| The lattice | A black and white path winds visually through a stepped grid to a mosaic of cells after 11,000 ant steps, its highway climbing toward the roof. |
| Sorting hall | A round wall of 3,302 pigeonholes, one for each document in the Mailroom Dataset and in blocks as large as its five kinds are, stands behind a brass sorting tree. A letter drops to a rose gate, is read, and leaves by the tube of its kind; a doubtful one goes round a ring for a second reading, and the last of the doubt goes to a desk with a green lamp, for a person. |
| Grand aquarium | One loop through the water: a south hall under a diving whale's skeleton, a glass tunnel that widens to a dome, a gallery of jellies, a long east gallery and two passages with small tanks. Dark timber, paper lanterns and indigo tile leave the water as the main light. |
| Glass garden | A promenade and two outer walks pass lily pools, palms, blossom and a rose bower to the koi pond, its bridge, a terrace and a tea pavilion. |

### Living collections and limits

The aquarium takes inspiration from the wide viewing panel and open swimming space of [Okinawa Churaumi Aquarium’s Kuroshio Sea](https://churaumi.okinawa/en/area/the-kuroshio/kuroshio/). The geometry, markings, reef and motion are original. This is an animated habitat with scripted swimming, not a biological simulation.

The aquarium starts still under reduced motion or forced colors. Play and Pause control its clock. Other rooms redraw on input. The walkable areas have individual ground-level boundaries. The new interiors need WebGL 2. The guided map, panoramas, study controls and case studies remain available without it.

## Fidelity and frame-rate checkpoint

- [x] Light every walkable space with a shared shadow map, reused while the camera holds still. Shadows use depth comparison in the same pass as the materials.
- [x] Cache the aquarium's reef color and depth while the camera is still, then draw only the animals. Two whale sharks, three rays and 94 fish draw in three instanced batches, each facing along its path (tests/node/emergence.test.cjs).
- [x] Re-render the Blender panoramas and plinth views at higher resolution. Fix the guided view so the panorama is read before the canvas clears (test_rotunda_walk checks the rendered wall).
- [x] **Auto** lowers resolution only while moving and returns to full device density when still. **UHD** raises the long side to at most 3840 pixels (3840×2160 at 16:9 where the device allows it) and does not adapt during a turn; the browser's pixel and device limits still apply. [UHD check](../../reviews/museum/uhd.cjs) and screenshots `uhd-walk.png`, `uhd-aquarium.png`, `uhd-garden.png`.

Frame timing in headless Chromium on SwiftShader (software rendering, 1280×800, Auto quality, holding a turn; the aquarium playing with the camera still). Software rendering is a relative comparison only; it is not a device measurement.

| Space | Before FPS / p95 ms / pixels | After FPS / p95 ms / pixels |
|---|---|---|
| Rotunda | 28.1 / 50 / 420×263 | 55.7 / 33.3 / 409×256 |
| Twin orbits | 60 / 16.7 / 420×263 | 52.9 / 33.3 / 741×463 |
| Flight deck | 60 / 16.7 / 420×263 | 51.0 / 33.4 / 622×389 |
| Axon grove | 60 / 16.8 / 420×263 | 55.7 / 33.3 / 550×344 |
| Tide hall | 57.6 / 16.8 / 420×263 | 58.6 / 16.8 / 353×221 |
| Spiral pavilion | 60 / 16.7 / 420×263 | 60 / 16.7 / 353×221 |
| The lattice | 49.6 / 33.4 / 420×263 | 53.9 / 33.3 / 352×220 |
| Grand aquarium (playing) | 12.9 / 83.4 / 760×475 | 59.1 / 16.8 / 1280×800 |
| Glass garden | 51.5 / 33.4 / 420×263 | 54.3 / 33.3 / 352×220 |

Three project rooms trade some frame rate for up to 3× the pixels while turning. Real GPU timing on phones is still open below.

## Living aquarium and shadow checkpoint

- [x] Model every animal as a smooth-shaded mesh with per-vertex normals. The whale shark uses 46 lofted body stations with ridges, keels, paired fins, eyes and a crescent tail. The mantas, turtles, remoras, sardines and fusiliers each have their own profile. Tests check that the normals are unit length and agree with the faces they bound.
- [x] Deform the models in the vertex shader. Fish bodies move in a travelling wave and the normals turn with it. Manta wings ripple from root to tip. Turtle flippers hinge in a slow power stroke. Each animal banks into its turns and pitches with its depth.
- [x] Shade the animals with procedural skins attached to their own coordinates. The whale sharks have checkerboard stripes and spots, the mantas shoulder marks and belly spots, and the hawksbills tortoiseshell scutes. The sardines are mirror-silver and the fusiliers blue and yellow. Caustics, wrap lighting, wet highlights, backscatter, absorption and distance fog all follow the path through the water. A 4×4 ordered dither keeps the pixel-art tone.
- [x] Keep the motion calm and plausible. Paths are resampled by arc length, so each animal swims at a steady speed. Heading follows the path, and bank stays within 0.6 rad. Large animals never meet or cross the reef over 20 minutes of simulated time. Remoras ride their host's path. The bait ball mills, and both shoals part around passing sharks. The first view on arrival shows a whale shark passing the glass.
- [x] Cache the reef once per camera pose, then redraw the water over it each frame: light shafts, marine snow on a 3D grid and floor caustics. Large animals cast soft analytic shadows on the reef and floor; their penumbra widens with depth. These replaced a second depth pass that stalled software renderers for 44 s on entry.
- [x] Filter every room's sun shadow with a rotated four-tap kernel and a normal offset. Fit the aquarium's light frame to the tank, not the gallery.
- [x] Weld each animal mesh into indexed geometry with one vertex array per species. The GPU shades 45,988 vertices a frame instead of 245,328, with identical triangles (tests/node/emergence.test.cjs).
- [x] Under **Auto**, a playing aquarium seen from a still camera starts at full density. It steps down only when the median of 12 frames exceeds 21 ms, and the lower setting becomes a ceiling. A paused view always draws at full density.
- [x] **Identify** cycles through the six species and highlights the nearest visible animal. Tapping an animal names it. After five seconds without input the controls fade so visitors can watch the tank. Pointer, key, wheel or keyboard focus brings them back; reduced motion turns off the fade transition.

Frame timing with the [frame-time script](../../reviews/museum/fps.cjs), 1280×800, Auto quality, holding a turn (the aquarium playing with the camera still). Before is staging at 1320063f, which had 99 simpler animals and no water redraw.

| Space | Apple M2 (Metal), before → after | SwiftShader, before → after |
|---|---|---|
| Rotunda | 60 → 60 FPS at 1280×800 | 50.6 → 48.7–56.7 |
| Project rooms 0–5 | 60 → 60 FPS at 1280×800 | 53.4–60 → 47.8–60 |
| Grand aquarium (playing) | 60 → 60 FPS at 1280×800; 60 FPS under UHD at 3643×2277 | 60 at 1280×800 → 34.5 at 759×474 (adaptive) |
| Glass garden | 60 → 60 FPS at 1280×800; 60 FPS under UHD at 3643×2277 | 56.7 → 45.9–53.9 |

The M2 numbers come from headed Chromium with ANGLE Metal; the frame rate is capped by the 60 Hz display. Software rendering is a lower bound, not a device measurement. Phones are still unmeasured.

## Kelp and ambient sound checkpoint

- [x] Draw the aquarium's kelp with the animals instead of baking it into the cached reef. Each plant is one instance of a giant-kelp model: a tapering stipe and twelve corrugated golden blades on a golden-angle spiral, each with a gas bladder at its base. The stipe stretches to the plant's height in the vertex shader while each blade keeps its size and rides its anchor.
- [x] Sway the kelp with two slow swells (about 11 and 20 seconds) that bend each plant from its holdfast, more toward the crown. The swell's phase runs across the bed, so neighbours move together. Blades flutter a little about their bladders. The normals follow the shear, and sunlight glows through a blade lit from behind. The kelp runs on the aquarium clock: Pause and reduced motion hold it still.
- [x] Keep the kelp's sun shadow. The plants' rest pose joins the room mesh as a shadow-only material, which the shadow pass draws and the camera pass discards.
- [x] Compress the plants' heights so no whale shark, manta or turtle passes through a crown, however the swell bends it. tests/node/emergence.test.cjs checks every large animal against each plant's full sway envelope over 20 minutes of simulated time.
- [x] Under **Auto**, a device that is still slower than 21 ms a frame at the lowest resolution, or slower than 50 ms at any, draws a lighter bed: every other plant, half the blades and no bladders. The kelp costs vertices, not pixels, so a lower resolution alone does not help. Resolution now steps down in proportion to the shortfall, between 0.5 and 0.84 of the long side.
- [x] Add **Sound**, off by default. The ambience is synthesized in the browser with Web Audio; nothing is downloaded. The halls have soft room tone, an open fifth on A and a rare distant chime in a long reverb. The aquarium has deep, surging water, the pumps' low hum and clusters of rising bubbles. The garden has air under the glass roof, water trickling into the pools and occasional birdsong. Moving between spaces crossfades over about two seconds. Pressing Sound again fades out and suspends the audio, as do closing the museum and hiding the tab. On phones the button sits under the top row, opposite the quality menu.

Aquarium frame rate at head, Auto quality, the camera still and the tank playing ([frame-time probe](../../reviews/museum/fps.cjs) method). Before is staging at a1b4544b. This machine was under heavy unrelated load (load average 14–28), so the software-rendering numbers vary by run.

| Renderer | Before | After |
|---|---|---|
| Apple M2 (Metal), 1280×800 | 60.5–60.8 FPS | 60.2 FPS, all 172 plants |
| Apple M2 (Metal), UHD 3643×2277 | 60.5 FPS | 59.9 FPS, all 172 plants |
| SwiftShader | 27.7–50.2 FPS at 352–378 px | 32.5–33.6 FPS at 352 px, light bed (86 plants) |

### Tour recording

[tour.cjs](../../reviews/museum/tour.cjs) records Chromium with ANGLE Metal at 1440×900: the Owlcot terminal, login, the sky, the rotunda with sound on, the floor plan, a free walk, four project rooms, the aquarium (species guide, kelp, observing), the garden and the way back. Frames come from the compositor through the DevTools screencast, and the sound from a MediaRecorder on the page's own audio graph. [tour-encode.py](../../reviews/museum/tour-encode.py) holds each frame for as long as it was shown, adds chapter titles from [tour-labels.cjs](../../reviews/museum/tour-labels.cjs) and writes H.264 at 60 fps with AAC sound. The video is not committed.

## How the 3D walk works

1. The generator writes a little-endian vertex count, four signed 16-bit values per vertex (millimeter XYZ and palette index), then 16-bit triangle indices. Regenerate with the pinned Blender environment when changing architecture. Update all three assets together for a geometry change.
2. The walk module draws depth-tested triangles and the same exhibit tiles as the guide. The camera starts facing its selected bay at eye height 1.8. Walking speed is 2.7 units per second, turn speed 1.85 radians per second. Diagonal input is normalized. Limit catch-up to 150 ms and collision substeps to 40 ms. During movement, lower the drawing resolution to limit GPU work.
3. Keep the camera within 5.65 units of the center and at least 1.82 units from every plinth center. Axis-by-axis movement allows sliding. Display an action within 3.2 units when the facing dot product exceeds 0.92. The visitor walks on a level floor, turns, and looks up and down (Page Up, Page Down or a drag); there is no flight or jumping.
4. The default guided view avoids WebGL. The walk requests frames during input, redraws on resize and returns to the guide if setup fails or the context is lost. No server, account, location data or external 3D service is required.

## Repeatable review

From the repository root, source the agent environment. Run the commands below after rendering. Point `SHOTS` at a folder under the gitignored `.10x/evidence/` so captures leave `git status` unchanged, then publish them with `scripts/evidence/publish.py` ([evidence](../../wiki/evidence.md)).

```sh
. .autoresearch-tools/env.sh
scripts/hillclimb/hc.sh doctor
"$QUARTO" render emergence.qmd
RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/browser -k 'rotunda or museum_rooms or walk_reopen'
RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/browser -n 4
node --test tests/node/emergence.test.cjs
.venv/bin/python -m http.server 8729 --bind 127.0.0.1 -d docs
# In a second shell with the same environment
SHOTS=.10x/evidence/museum-spaces node .10x/reviews/museum/spaces.cjs   # gitignored; publish per .10x/wiki/evidence.md
# Optional: record and encode the tour (needs ffmpeg)
node .10x/reviews/museum/tour.cjs /tmp/tour && python3 .10x/reviews/museum/tour-encode.py /tmp/tour /tmp/tour.mp4
git diff --check
```

## Remaining work and acceptance

### Release of the first gallery

- [x] Consolidate #207, #211–#217, #177 and #208 on staging. #216 fixes the map and walk findings. #217 adds the Morningstar transition and keeps the collection views clear. See [release evidence](https://github.com/Exios66/resume/tree/29b7e3fd207c99436e330d8c460215510715913b/reviews/emergence-release) and [the release PR](https://github.com/Exios66/resume/pull/206).
- [x] Exercise Home → Explore → Open the Owlcot terminal → Log in → Museum → Aquarium at 375 and 1280 px in light and dark. No password is required.
- [x] Pre-release audit in desktop engines (December 20). Real Chrome under Slow 4G with a 4× CPU slowdown at 375 px: the terminal is ready in 2.6 s and no walk assets load before opt-in (walk.js, rotunda.bin and murals.webp arrive only when a room is chosen). Login now warms the hall's panorama, so the hall opens in 0.8 s rather than 6.9 s (test_login_warms_the_museum_hall). Back closes the museum instead of leaving the page (test_back_closes_the_museum_and_keeps_the_session). A lost WebGL context returns to the hall and the next room opens in a fresh view (test_living_rooms_recover_from_a_lost_gpu_context). A phone held sideways keeps the study title and controls on screen. Keyboard-only use reaches the museum with visible focus, and every control in the sky and museum has a name. Without WebGL the hall still works and the rooms explain why they are off. Desktop browsers with emulated touch only; the physical checks below remain.
- [ ] Check a physical iPhone and Android device for held input, drag, orientation changes, low-power behavior and context loss. Check keyboard focus, screen-reader announcements, forced colors and reduced motion. Record device and browser versions, failures and screenshots.
- [ ] Profile frame timing and transfer sizes on those devices. Confirm no walk assets load before opt-in. Record median and slow-frame timing during a full lap before deciding whether to simplify geometry.
- [x] (Merged December 24 as `9753ce72`.) Obtain approval for #206. Recheck its exact head, review threads, mergeability and checks. Squash into main with the PR title ending in (#206). GitHub Pages publishes main:/docs automatically.
- [x] Confirm the Pages build reports the squash SHA. Check /resume/, /resume/emergence.html, the mesh response, gallery and study links, the aquarium, garden and logout before marking live. Block release for lost navigation, a blank walk without fallback or a wrong destination. (December 24, in Chromium on the live site: 116 changed files match `main` byte for byte, and GitHub's deployment 8826887404 to `github-pages` names the squash commit `9753ce72` with the state success; both pages, the mesh, the four exhibits that link to a case study, the aquarium, the garden and logging out work with no page error or failed request.)
- [ ] If the walk fails in production, disable its entry and lazy import in source, render, test the guided route and ship a reviewed rollback. Preserve the gallery and terminal.

### Later expansion, separate from the first release

- [ ] Give the floor plan a live position and heading. Preserve the exact camera coordinates across guide and map changes. Verify return within one movement step and reject stale poses outside the floor.
- [ ] Extend the walk through a dial (December 22) into continuous doorway crossings on foot. `bays.js` now holds every exhibit's place, stand and room, and each room has a door back to the hall; what remains is one shared space on both sides of a door, and static room previews for visitors without WebGL.
- [ ] Add new exhibits only with a verified destination, a source for each result, a distinct tile, an accessible caption and a route back. Keep quantitative results on the source case study unless an automated comparison checks the gallery copy.
- [ ] Compare the new room against the first on low-power hardware. Attach fresh screenshots, measurements and regression results to its own PR before enabling the doorway.

## December 19 · Exhibit clearance, water and return to Owlcot

[Review frames](https://github.com/Exios66/resume/tree/9c0cc2bc41cfdec387f0de1bfc517fd5f0688d3a/reviews/museum-water) cover each room, the guided route and the return to the workstation.

- [x] Carry the version tags, findings and checks from #209 into staging. The online check covers 19 repositories.
- [x] Keep the three mathematical sculptures within ±1.85 m across, 1.70–3.15 m deep and 0.80–3.65 m high. Move the clock rings outward and behind the display, and constrain the branch tips. The Node test checks every architecture triangle against this space.
- [x] Double sampling along both wave axes. Use the height gradient to shade the crests, with fine ripples, foam, grazing reflections and sunlight. The aquarium uses moving interference patterns at the surface. Tide hall remains a still model of the wave field.
- [x] Retrace the recorded camera handover and deterministic particle paths on logout. Preserve the selected sky, shutdown text and CRT collapse. The [warp probe](../../reviews/museum/warp.cjs) checks the start and end scales and monotonic pullback at 375 and 1280 px.
- [ ] Before production, check actual phone GPUs, sustained frame times, orientation changes mid-warp and screen readers. Keep the museum on staging until approved.

## Living collections · Cherry grove and reef

[Recording and 48 review frames](https://github.com/Exios66/resume/tree/ca85005491bccd6883991a179424085a32e0223f/reviews/cherry-garden) · [Route and playback assertions](../../reviews/museum/living.cjs) · [Recorder](../../reviews/museum/swim.cjs)

- [x] Keep all 194 swimmers in their six existing instanced batches. Refine the whale shark's head, fins and markings, the manta's eyes and trailing edges, the hawksbill's shell and beak, and the three fish profiles. Bind patterns to rest coordinates. Check normals, welding, paths and spacing.
- [x] Use the selected individual's stroke phase for its illustrated Identify card. Play and Pause share the same time source as the water and animals. Check that the portrait changes during playback and stays still on pause. Only species in view participate in the cycle.
- [x] Replace the single aisle with a central promenade and two outer walks linked by three crossings. Frame four lily pools with bamboo, arching palms, flowering borders and weeping cherries. Check both banks, crossings, pond exclusion and the north lookout.
- [x] Label the museum plan and add a direct garden gate. Give the walk an expandable local chart with position and facing. Reuse camera coordinates and collision limits. Refresh the overhead aquarium positions at eight samples per second using the rendered poses. Expanding the chart preserves the walk. Returning to the guided panorama still changes camera mode.
- [ ] Check mobile GPU heat, screen readers and physical touch input before a production release. Keep the route tests and images current if the paths or species order change.

Run the scripts from the repository root with the agent environment loaded, the rendered site served on port 8729 and SHOTS pointing to an existing directory outside docs. The recording is silent. Use a machine with Metal for the illustrated walkthrough.

## Free walk and frame timing · staging #206

- [x] Tap a direction for a short step or hold it to keep moving. Drag to look. On desktop Left and Right turn, Up and Down walk, W and S walk, and A and D strafe. Releasing one key leaves another held key active. The browser regression reads the WebGL camera after short taps in the hall, aquarium and garden.
- [x] Keep the Auto drawing buffer steady during turns and reduce resolution under sustained load. UHD remains fixed. The camera skips whole groups of triangles outside the horizontal view. The shadow pass keeps the full scene.
- [x] Check the actual room meshes in the Node suite. Reproduce the browser measurement with `SHOTS=.10x/evidence/walk-pacing node .10x/reviews/museum/walk-pacing.cjs` while serving docs on port 8729. [Frames and controls](https://github.com/Exios66/resume/tree/81cf01662209afe7f1cd75bc40e87be477b9b03c/reviews/walk-pacing)
- [ ] Repeat on physical phones before making mobile performance claims. Chromium on Apple M2 Metal measured 60 animation frames per second in each room at 375×812 with emulated touch and 1280×812 with the keyboard. The 95th percentile was 16.8 ms and 16.7 ms respectively. Each turn ran for six seconds after 1.5 seconds of warmup. These samples do not measure sustained heat, initial loading or actual display presentation.

## December 22 · Koi garden, one renderer and a clean exit

Work on `claude/nice-bell-1dynua`, based on staging at `98274108`.

- [x] Expand the garden north from the last crossing: a koi pond with a vermilion bridge and viewing deck, a rock cascade, giant water lilies, lotus, two wisteria tunnels, a terrace and a tea pavilion. New planting: strelitzia, heliconia, monstera, orchids, tree ferns, traveller's palms and maples. `gardenPath()` and `gardenChart()` stay one definition; a Node test walks the grid to y = 22.7.
- [x] Give the pond 26 koi in six pattern groups with 18 butterflies, 7 dragonflies, 3 hummingbirds and 46 fireflies (`pond.js`). **Feed the koi**, or a tap on the water, drops pellets and the koi gather. A Node test keeps every koi inside the pond, clear of jumps, and close to the food.
- [x] **Identify** works in the garden as it does in the aquarium: it names the nearest animal or plant in view and pins it. Every room now has Play and Pause.
- [x] Compile the main shader per room and per part of a room, with the room's number as a constant, and draw depth before colour. Meshes share their corners through an index buffer. The reef's positions cost a quarter of the time they did.
- [x] Bake the guided hall from the walk's renderer (`scripts/build/make-hall.cjs`), so the guide and the walk match. `atrium.webp` went from 1,070 KB to 495 KB.
- [x] Release what the visitor no longer sees. A lost context used to leave its compass, card and listeners behind; closing the museum kept about 111 MB of textures. Closing now drops screen-sized buffers at once, and a minute later the context, canvas, panoramas and worker (`test_museum_gives_everything_back`).
- [x] Join the workstation scenes: the page docks into the monitor's glass when the boot starts and comes back out of it after the shutdown. The CRT closes to a line and opens again from the same line.
- [x] One toolbar for the museum's tools, two even rows on a phone, no backdrop blur over the 3D view. `test_museum_controls_fit_every_screen` checks four sizes for overlap, clipping and 44 px targets.
- [x] Mirror each room in its floor, and shade the corners where things meet. Both are worked out from the finished picture and its depth (`mirror` and `contact` in `render-passes.js`). The walk's lens never tilts, so what a level floor reflects at a point always stands in the same column of the picture, and one vertical search finds it. Pale stone reflects less than dark. The garden's pools reflect with a ripple. What the picture does not show, such as a ceiling out of view, cannot be reflected (`test_museum_floors_reflect_the_room_and_nothing_else_changes`).
- [x] Cover the blossom and maple crowns with small clusters, each tilted its own way, and break up their outline. Shrink the falling petals and the fireflies. Draw the wings of dragonflies and hummingbirds as clear film over the water instead of a hatch.
- [x] Let the garden's shadows sway with its leaves, fifteen times a second (`test_garden_crowns_carry_clusters_and_their_shadows_sway`).
- [x] Fail the suite when the renderer changes and the guided hall is not baked again with `make-hall.cjs` (`test_the_guided_hall_is_a_picture_of_the_live_one_without_a_seam`).
- [x] Under **Auto**, sharpen a picture that keeps up: from 1920 pixels on the long side in steps of a quarter, to the screen's own density or five million pixels. A step that proves too slow is undone and not tried again. Extra sharpness goes first when a device struggles, then reflections, corner shade and moving shadows, then glow and smooth edges, then resolution.
- [x] Do not keep a close-up that arrives after the museum closes, and ask again for a hall whose decoder was stopped while it was loading; reopening used to wait for it without end (`test_museum_lets_go_of_pictures_that_arrive_after_it_closes`).

Median milliseconds to finish one frame at 640×400 in headless Chromium on SwiftShader (software rendering, 4 CPUs, five frames at each room's entrance). Read it across a row only: it compares versions on one machine and is not a device measurement. Auto gives up everything in the last column after two frames slower than 150 ms in one movement, three in a row across short taps, or a 12-frame median over 50 ms. Between 21 and 50 ms it gives them up one at a time, in the order above. UHD, chosen by hand, skips this budget: on a CPU each frame takes seconds.

| Space | Staging | Now, glow and smooth edges off | Now, everything on |
|---|---:|---:|---:|
| Rotunda | 114 | 100 | 165 |
| Twin orbits | 81 | 78 | 126 |
| Flight deck | 84 | 63 | 110 |
| Axon grove | 78 | 83 | 154 |
| Tide hall | 102 | 75 | 140 |
| Spiral pavilion | 92 | 58 | 106 |
| The lattice | 246 | 187 | 252 |
| Grand aquarium | 128 | 133 | 602 |
| Glass garden | 243 | 256 | 569 |

The garden's mesh grew from 56,236 to 129,120 triangles. Real GPU timing, phones and Windows (D3D) are not measured for this change.

## December 22 · Exhibits that perform, and no more cuts

Work on `claude/nice-bell-1dynua`, based on staging at `e8b2d708` (after #226).

- [x] Let every study room's exhibit answer a visitor (`exhibits.js`). One button, or a tap on the exhibit, sets it going from its first moment, and the caption says what it shows. The performance runs on the room's clock, so Pause holds it, and the camera, depth and shadow passes share one movement (`begun`). Afterwards the room is pixel for pixel what it was (`test_each_exhibit_performs_and_comes_back_to_rest`).

| Room | Button | What happens, and what it is true to |
|---|---|---|
| Twin orbits | Release two paths | Both recorded Lorenz runs are drawn from the start, each led by a bead. They share one line until the gap between them passes 5% of the figure; the caption turns at that moment, worked out from the runs. |
| Flight deck | Send a flight | An aircraft leaves its stand, takes off in front of the visitor, laps the globe twice and lands where it began. Illustrative, like the globe's routes. |
| Axon grove | Fire the neuron | Four spikes climb the fibers, a silence, then four more: two neighbouring bursts of the Hindmarsh–Rose study's own run, at their own times (`spikes` in `exhibits.js`; a Node test finds them in the run). |
| Tide hall | Send a wave | The swell settles and a wave group crosses the hall, lifting the boat. Its crests run at twice the speed of the group, as deep-water waves do. |
| Spiral pavilion | Trace the fold | The Rössler run is drawn again; it glows gold where it leaves its disc and folds back. |
| The lattice | Start the ant | The tiles return in the order the ant last turned them, highway last. |

- [x] Turn the lattice's mosaic the right way up. It was laid upside down, so the highway ran down through the floor (z from −1.2 to 0.3 m) and could not be seen; it now climbs, as it does on the hall's dial. A Node test keeps the lowest tile above the floor and the highway above 5 m.
- [x] Move instead of cutting. Stepping closer carries the hall toward the dial until the close-up is ready, stepping back opens the hall out from it, a room is entered through its dial and walked into, and leaving steps back out. The compositor moves a picture of the view being left (`carry` and `reveal` in `rotunda.js`), which exists only while it moves. Less motion asked for means the plain change of view as before.
- [x] Tap the floor to walk there, or an exhibit in the rotunda to walk up to it. A brass ring marks the spot. A tap past the edge goes as far as the floor does; any walking key takes over. Under reduced motion the visitor arrives at once.
- [x] Ease walking and turning in and out, and let a drag coast to a stop. Reduced motion keeps the immediate start and stop.
- [x] Draw the map as the building: each room a wing in the color it is lit in, the glasshouse garden with its pond, bridge and pavilion to the east (its full length where the screen is wide enough), and a whale shark under the central pool. It moved to `floor-plan.js`.
- [x] Lead each view with one solid brass button. Tools that are on are marked with brass text and a line instead of a fill. Captions are plain sentences.
- [x] Give each exhibit a short sound of its own as it sets off, only when Sound is on.
- [x] Leave out of the depth and shadow passes whatever a trace has yet to draw, so it neither shows nor hides anything (`test_a_trace_shows_nothing_of_what_it_has_yet_to_draw`). A room at rest keeps the plain depth program.
- [ ] Listen to those sounds on real speakers, and feel the walk's easing on a real GPU and a phone. Neither is possible in the build environment.

Median milliseconds to finish one frame at 640×400 in headless Chromium on SwiftShader (4 CPUs, nine frames, everything on). Read it across a row only; it is not a device measurement.

| Room | Staging `e8b2d708` | At rest | Performing |
|---|---:|---:|---:|
| Twin orbits | 136 | 170 | 172 |
| Flight deck | 110 | 115 | 116 |
| Axon grove | 164 | 165 | 170 |
| Tide hall | 142 | 144 | 134 |
| Spiral pavilion | 119 | 122 | 136 |
| The lattice | 243 | 245 | 256 |

Twin orbits costs more because it now holds both Lorenz runs, and its shadow moves with its clocks.

## December 22 · A larger building: the tank from inside, landmarks and the mailroom

Work on `claude/nice-bell-1dynua`, after the section above. The owner pointed to [Slopwater](https://games.tslop.org/slopwater-opus/) for the quality of its water and materials. It was studied for technique only: no code, texture or model was copied, and the plan, palette and dithered finish are ours.

- [x] Rebuild the aquarium as a walk through the tank. `aquarium.js` is the single source of its plan: where a visitor can stand, which walls hide what, what the chart draws, how much water a sight line crosses and where an animal may swim. A Node test walks the loop from the south hall back to itself, and others keep every animal clear of the glass, the reef, the walls and the other large ones.
- [x] Light the water as water. It absorbs red first and scatters blue along each sight line, sunbeams stand in it, a net of caustics traced from real wave normals falls on the reef, the sand and the animals, and the tunnel's glass bends and reflects what is behind it (`water.js`, `glass.js`, `surfaces.js`, `motes.js`).
- [x] Add ten species with skins grown by a reaction-diffusion pass (`skins.js`), a gallery of jellies and two small tanks. **Identify** and a tap name every one of the sixteen. Only animals in view are drawn, with coarser models at a distance.
- [x] Replant the garden: blossom crowns, a pebbled pool floor seen through moving water, a peacock, frogs whose throats fill as they call, moths, and fireflies that fall into step and out again (`flora.js`, `fauna.js`).
- [x] Give sounds places. A fall, an air stone, a frog or a passing whale shark is heard from where it is as the visitor walks and turns, footsteps follow the floor, and the dome is quieter and deeper than the hall (`places.js`, `ambience.js`). A Node test checks distances, sides and floors.
- [x] Sound review (December 23): ambient, never harsh or dramatic. Every sound was rendered offline on its own and beside its bed, and every bed over the whole floor. Before, a third of the garden's energy lay between 2 and 5 kHz, its falls were 13 LU over its quietest place, a whale shark raised the room by 8 LU, two exhibits rose 5 LU over the hall, and the spout, wooden steps and frogs began within a few milliseconds. Now the median place is -27.5 LUFS in the hall, -26.4 in the aquarium and -28.6 in the garden, a whale adds under 2 LU, no exhibit rises over the hall's bed by more than 1 LU, under a tenth of any bed is in that band, and every note takes at least a hundredth of a second to arrive. One soft edge on the way out trims rumble and brightness (`floor` and `lid` in `ambience.js`). `test_museum_sound_stays_gentle` holds the limits. Measured, not listened to: no ear or speaker is available in the build environment.
- [x] Rebuild the aquarium's halls and skeletons in the spirit of Japan's great aquariums: dark rooms, quiet timber, and the water as the main light. Over the great window dives a life-size Bryde's whale, bone for bone where a visitor could count them: 54 vertebrae, 13 pairs of ribs, chevrons, baleen, the arm in each flipper and the two loose hip bones (`bones.js`). A finless porpoise and her calf hang in the north gallery and an oarfish along the east one. A tap or **Identify** names them after the animals. Charred cedar slats stand over indigo scale tiles; paper lanterns, hemp-leaf screens lit from behind, split indigo curtains, two flights of cedar seats and a stream of brass sardines replace the orange lamps, the compass, the benches and the cartoon fish. Seven signs in Japanese and English are drawn once by `scripts/build/make-signs.cjs`. A visitor now stops nearer the door, where the whale is in the picture. Node tests count the bones and keep them clear of heads, walls and ceilings, keep a reader's place before every sign, and room to walk round the seats.
- [x] Give every space music of its own. The hall and the seven study rooms once shared one bed. Now each has its own notes, instruments and pace, made from what the room shows: paired strings that drift apart for the Lorenz runs, a night airfield's hum with a far-off aircraft, a neuron's bursts, water under a pier, a spiral of bells, an ant's steps on tuned wood, letters through brass tubes. The aquarium has glass and long low calls, and the garden a koto and a bamboo flute (`scores.js`, `instruments.js`, `ambience.js`). Nothing is recorded. `test_museum_sound_stays_gentle` renders each space, holds it to the limits above and compares the notes of all ten in pairs, so that no two share their music. Measured, not listened to.
- [x] Turn the Flight deck into an airport at night. `airport.js` is the single source of its plan and timetable: two runways, a taxiway, gates, hangars, a glass terminal with people in it, and three airliners on a clock of 68 seconds. One takes off on the west runway and climbs away, its red tail light in sight until it is small; one comes in from the north-east and lands on the east runway; one crosses the moon far off. Runway, taxiway and aircraft lights are drawn as soft points (`lights.js`), and none swells faster than once a second. The globe, its aircraft and the control tower stay. A take-off and a landing are heard, low and from their side, when they are seen. Node tests follow every aircraft for jumps, clear ground and light rates; `test_airliners_come_and_go_over_the_flight_deck` finds a tail light in the picture and follows it.
- [x] Lead visitors in from About and Research. Both pages end with a card of three arched windows, onto the aquarium, the Flight deck and the garden, and **Enter the museum** (`partials/emergence/_door.qmd`). Its address, `emergence.html#museum`, logs the terminal in by itself, plays the boot (which can be skipped, and is left out under reduced motion) and opens the museum. Back returns to the sky, then to the page. It happens once; a later login behaves as before.
- [x] Look up and down: drag, Page Up and Page Down, or **Look up**. The hall's ceiling is now a painted night (`ceiling.js`): a constellation over the way to each exhibit, a koi over the garden, the moon's phases between them, and an eclipse over the pool. Its flat lid is seen through to a dome, so it deepens as a visitor walks under it.
- [x] Give every study room the hall's lit door behind the visitor, which a tap opens, and one landmark: an orrery, a control tower with a turning radar, a great neuron, a lighthouse, a turning helix, a brass ant (`landmarks.js`).
- [x] Bring in the Digital Mailroom, the portfolio's centrepiece, as the seventh exhibit. In the hall it is a brass and glass letter chute on the west pier, across from the garden gate, as the lobbies of the 1930s had. `mailroom.js` holds the room; its counts come from the case study's appendix, and a Node test compares the two. **Sort the mail** sends two dozen letters through in the dataset's proportions, three of them for a second reading and one to the desk.

- [x] Read about an exhibit without leaving it. **Case study** and **Study notes** open beside the exhibit, from the hall, on foot or in its room (`reader.js`). A case study is the project's own page, fetched whole, so nothing is written twice; its appendix opens in the same panel, other addresses in a tab of their own. The room and the visitor stand still meanwhile. Escape, Close, the browser's Back or a press beside the panel return to the exhibit.
- [x] Prove the way round. One browser test presses every button, key and drag in all ten spaces at 375 and 1280 px, and lists every button each space may show. Another walks each space from end to end by drag and key and checks that every deck, path and exhibit was reached.
- [x] Put a guest book on a lectern by the first exhibit (`lectern.js`, `guestbook.js`). A tap on it, **Guest book** or **Open the book** opens it over the hall. Names are written in ink, a signature is dated with the museum's postmark, and its writer sees it at once. Everyone else sees it after the owner has read it.
- [ ] Give the guest book somewhere to keep its signatures. The site is static pages, so `scripts/guestbook/Code.gs` keeps them in a Google Sheet the owner makes and approves in; `scripts/guestbook/README.md` has the steps. Until its address is in `data-guest-book` in `emergence.qmd`, the museum shows no guest book button and the lectern is only furniture. The script is tested against stand-ins for Google's services, not yet against Google.

| What the room shows | What the case study says |
|---|---|
| 127 × 26 = 3,302 holes in five blocks | contracts 600, correspondence 1,000, merger agreements 152, insurance claims 1,100, corporate records 450 |
| Each letter is read once at a gate | the classify gate: at least 95% sure |
| Three go round a ring and through again | one more classification for a document below the gate |
| One is laid on the desk under a lamp | what is still unsure goes to a person |

Median milliseconds to finish one frame at 640×400 in headless Chromium on SwiftShader (4 CPUs, nine frames at each space's entrance, everything on). Read it across a row only; it is not a device measurement.

| Space | Staging `e8b2d708` | Now |
|---|---:|---:|
| Rotunda | 165 | 164 |
| Twin orbits | 139 | 207 |
| Flight deck | 112 | 137 |
| Axon grove | 170 | 206 |
| Tide hall | 142 | 143 |
| Spiral pavilion | 121 | 147 |
| The lattice | 242 | 297 |
| Grand aquarium | 564 | 512 |
| Glass garden | 600 | 1,017 |
| Sorting hall | none | 153 |

The airport was measured on its own, before and after, with the same browser at 960×600 (two rounds): the Flight deck went from 170–177 to 190–193 ms at its door and from 110–112 to 146–166 ms facing either side, which is about what its neighbours cost (172–193). No other space changed.

The study rooms pay for their landmarks and for stone, brass and wood that catch the light; grain finer than a pixel is skipped. The garden pays for its new planting. The hall's painted ceiling has a program of its own: a software renderer runs both sides of every branch, so inside the hall's program it cost every pixel, 305 ms a frame.

First entry to the aquarium from the guided hall, cold, median of six: 1.0 s on staging, 3.6 s now, in the same software
renderer. Almost all of it is the renderer translating the new materials' programs before the first frame. A room's
programs are begun together (`begin` in `render-passes.js`), which cut the time the page waits on them from 361 to
280 ms. A real graphics card has not been measured.

The number of doubtful letters in a round is chosen so that a visitor sees each path. It is not the project's rate, and the room does not state one.
- [x] Flaws found while filming the walkthrough (December 23), each with a test that fails on the old code: a name leaves the placard once the visitor has walked on and cannot see what it names; the controls fade for visitors who walk with the keys, and no focus ring marks a button they never went to (`by-foot`, `walk.js`); a painted night has its moon in the north alone; nothing solid hangs or stands at head height on a garden path, and the pavilion's front posts are walked round; the map keeps between the toolbar and the placard on a phone, with every name on the screen; a link to a place on the page being read in the panel goes there.
