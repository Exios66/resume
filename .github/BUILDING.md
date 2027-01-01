# Building the site

Notes for working on the source of this portfolio. For the human side, see the [README](../README.md).

## Agent / fresh-clone setup

`bash scripts/setup-agent.sh` synchronizes the pinned Python dependencies in `.venv`, installs the same Node Playwright version in the ignored root `node_modules/`, verifies Chromium, Firefox and WebKit launches for both clients, installs Quarto 1.10.19 in `.autoresearch-tools/` when needed, and writes `.autoresearch-tools/env.sh`. Playwright browsers use the user cache by default (`~/Library/Caches/ms-playwright` on macOS, `~/.cache/ms-playwright` on Linux), outside the worktree; set `PLAYWRIGHT_BROWSERS_PATH` before setup and validation to use another cache. Local dependencies are excluded from Quarto rendering and published resources.

### Before and after evidence

After setup, run this from the repository root with the new build in `docs/`. Fetch the base revision first if the clone is shallow.

```bash
VERIFY_DIFF=1 node scripts/hillclimb/verify.cjs --compare origin/main \
  --pages index.html --widths 375,1280 --themes light,dark --at .field-index \
  --shots --name research-links --expect 'overflow max <= 0'
```

Each pair has the same engine, browser version, page, viewport and theme. The record in `.hillclimb-evidence/verify/research-links.json` links the two screenshots to a transparent mask in `.hillclimb-shots/`. Pink pixels changed, including any added or removed area. The count includes animation and font differences. Inspect the pair and use a behavior-specific `--expect` with `--expect-fail-before` to prove a fix. Use `--steps` for interactive states. Copy reviewed evidence to `.10x/evidence/<task>/` for publication. Keep screenshots out of the deployed site.

If browser downloads are blocked, use a trusted local Chromium executable for limited Node verification of existing builds.

```bash
export VERIFY_CHROMIUM=/absolute/path/to/chromium
SETUP_EVIDENCE_ONLY=1 bash scripts/setup-agent.sh
# Run the comparison above, then clear the override.
unset VERIFY_CHROMIUM
```

The record labels this engine `chromium-custom` and includes its actual version. This mode skips Quarto setup, browser downloads and doctor. Run normal setup before full validation. The comparison uses pngjs 7.0.0 under the ignored tools directory.

### Requirements

| Need | Version | Where it comes from |
| --- | --- | --- |
| git, curl, bash | any recent | the host |
| Python | 3.10+ | the host; packages are pinned in `requirements-test.txt` (pytest, pytest-xdist, playwright, pypdf) |
| Node.js and npm | 20.19+ or 22.7+ (the museum tests import its ES modules, so Node must detect module syntax) | the host; setup installs `playwright` at the Python client's version, and setup installs `axe-core@4.14.1` into `.autoresearch-tools/` |
| Quarto | 1.10.19 | setup downloads it when no matching copy is found |
| Chromium, Firefox, WebKit | Playwright's revisions | setup downloads them into the Playwright cache |
| Browser system libraries (Linux) | distribution packages | not installed by default. If a browser downloads but fails to launch, run `npx --no-install playwright install-deps chromium firefox webkit` as root, or rerun setup with `SETUP_INSTALL_BROWSER_DEPS=1` |

In a cloud session on the owner's environment, setup has already run when the container was built, and in Claude Code the `SessionStart` hook `.claude/hooks/agent-env.sh` loads `env.sh` for you. Elsewhere, source `. .autoresearch-tools/env.sh` before rendering or auditing, then run `scripts/hillclimb/hc.sh doctor` (`All tools present.`). Setup is idempotent, probes the default locale, and sets `LC_ALL=C` for deterministic byte-based Lua pattern matching. An explicit `QUARTO` override must also be version 1.10.19.

An interim portfolio site built with [Quarto](https://quarto.org/). GitHub Pages serves it straight from `docs/`, with no GitHub Actions. Live at <https://exios66.github.io/resume/>.

## Repository layout

Pages keep the paths that become their public URLs. Support files are grouped by function:

```text
_quarto.yml, styles.css, *.qmd     project settings, stylesheet and site pages
assets/                            fonts, site script, résumé PDF, social image
partials/layout/                   head metadata, skip link, theme and print script
partials/covers/, partials/diagrams/  project motifs and inline architecture diagrams
projects/                          index, case studies, and <slug>/{report,appendix,figures}
scripts/setup-agent.sh             one-time environment setup
scripts/filters/                   Pandoc/Quarto Lua filters
scripts/build/                     post-render, motif, social-image and PDF generators
scripts/guestbook/                 the script that keeps the museum guest book, and how to set it up
scripts/hillclimb/                 audit, KPI and screenshot tooling
tests/{lua,node,python,browser}/   unit, script, content and browser suites
tests/fixtures/                    small test inputs
docs/                              generated by Quarto; never edit by hand
.github/                           build notes, templates and historical specs
scripts/evidence/, scripts/wiki/   evidence and notes publishers (`evidence` branch), wiki graph tool
.10x/, .autoresearch/              gitignored copies of the agent wiki, metrics, specs and decisions, and of the
                                   hill-climb snapshot; both live on `evidence` (scripts/evidence/notes.py)
```

## Pages

| Source | Page |
| --- | --- |
| `index.qmd` | Home: intro, current work, featured projects |
| `about.qmd` | Background, skills, education, research training |
| `projects/index.qmd` | Project list, grouped by theme, with a diagram showing how the projects connect |
| `projects/<slug>.qmd` | One case study per project |
| `projects/<slug>/report.qmd` | Technical report: iteration history, metrics tables, figures, reproduction steps |
| `projects/<slug>/figures/` | Figures copied from each project repo; `MANIFEST.txt` records where each one came from |
| `research.qmd` | Cognitive neuroscience and graduate research |
| `writing/index.qmd` | Writing by the Hermes agent (Owlcot entries) |
| `resume.qmd` | Web résumé and print view; the downloadable PDF is a separately maintained owner export |

## How it fits together

- `_quarto.yml` holds site settings: URL, descriptions, Open Graph/Twitter cards, canonical links, sitemap.
- `scripts/filters/site.lua` adds the header, `<main>` landmark, and footer to every page, with links that work from any folder depth. Each case study also gets schema.org `CreativeWork` data built from its own title, description and social image, so the markup cannot drift from the page. It also adds icons from an inline SVG sprite (shapes follow [Lucide](https://lucide.dev/), ISC license); every icon carries `width`/`height="1em"` so it stays small even if `styles.css` fails to load. (Quarto's own navbar needs a Bootstrap theme, which this site doesn't use.)
- `styles.css` holds the whole design: light/dark themes, mobile layout, print layout. The design layer at its end adds the background glow and dot grid, gradient accents (`--accent` with `--accent-2`) and card hover effects. Forced-colors mode hides the glow, grid and gradient marks and draws card covers in system colours; print hides the glow, grid and covers. A hovered card keeps its 3px lift in every mode, and its cover zooms only when reduced motion is off. Fonts (Newsreader for the display headings, Inter for text and UI, JetBrains Mono for code) are self-hosted in `assets/fonts/`. `assets/fonts/newsreader-latin-opsz-normal.woff2` has its weight axis cut to 400–600, the range the site sets (`fonttools varLib.instancer <font> wght=400:600`, saved as WOFF2); the social-card renderer uses it whole. The site loads two files cut from it by `scripts/build/make-fonts.py` (needs `fonttools` and `brotli`): optical size limited to 20–72, the sizes the site sets Newsreader at, and split into `newsreader-core.woff2` (ASCII and the marks headings use, preloaded on every page) and `newsreader-ext.woff2` (every other character, downloaded only when a heading needs one). Inter is one variable file, `inter-latin-wght.woff2`, cut by the same script with `--inter <inter-latin-wght-normal.woff2 from npm pack @fontsource-variable/inter@5.3.2>`: weight 400–700 and only the OpenType features the site uses (the social-card renderer keeps the static `inter-latin-600-normal.woff2`). JetBrains Mono is cut with `--mono --skip-newsreader` from the kept `jetbrains-mono-latin-400-normal.woff2` into `jetbrains-mono-core.woff2` and `jetbrains-mono-ext.woff2`, without the programming ligatures, so code shows `!=`, `->` and `>=` as typed. Lead screenshots that a phone loads first get WebP `srcset` variants from `scripts/build/make-srcset.py` (needs Pillow); the `src` and the full-size link keep the original file. Redo the cuts when replacing a file, paste the printed `unicode-range` values into `styles.css`, and widen a range if a rule needs a weight or size outside it.
- `partials/layout/` holds the head metadata (JSON-LD `Person` schema, theme bootstrapping), skip link, and the small theme-toggle script.
- `assets/js/site.js` is the main enhancement script file (theme/print bootstrapping also lives in `partials/layout/scripts.html`): a hairline under the sticky header (wide screens only), the header's search field, a reading-progress bar on technical reports, and a fade-in for project cards below the fold. The fade is skipped on deep links, reloads and back/forward navigation, and decorative effects respect reduced motion and print. Search supports URL state, a page-type filter and `/` keyboard focus; shortcut metadata is installed only with its handler. Recorded videos autoplay only when at least half visible, pause on live reduced-motion changes, and retain a reader's manual pause. This is not coverage of every future motion feature in #122. It also runs the photo viewer (see "Photographs").
- `scripts/build/post-render.py` runs after every render. It recreates `docs/.nojekyll`, removes the repeated site name from page titles, minifies the published stylesheets (spaces and comments only) and scripts, the museum's and the Projects scene's included, with the esbuild that Quarto ships, adds a `?v=<hash>` to their links, removes the copy-to-clipboard library from pages with no code to copy and defers it on the rest, prepares every page for browser translation (below), and copies `assets/Jack_Burleson_Resume.pdf` to `docs/assets/` unchanged. That PDF is generated from `resume.html` by `scripts/build/make-resume-pdf.py` (Chromium print, two pages), so the web résumé and the download stay in step.
- `scripts/build/og-image.html` + `scripts/build/make-og.py` regenerate the site card `assets/og-image.png` and, with `--project` or `--all-projects`, each `assets/og/<slug>.png` from that project's title, kicker and cover motif.
- `scripts/filters/charts.lua` turns a table wrapped in a `::: {.chart}` block into an inline SVG chart at render time, and keeps the table directly below it as the accessible source of every value. Kinds: `bars` (negative values and an optional `ref` line), `dumbbell` (`from` to `to`), `step` (log2 x-axis), `strip` (one panel per row) and `interval` (estimate and bounds around a zero line; `signed="false"` plots plain values with no zero line). A faulty chart stops the render: use `assert`, never `error`, in a filter, because Quarto replaces `error()` with a version that only logs. Colors come from the `--chart-1`, `--chart-2` and `--chart-1-soft` tokens in `styles.css`, validated for colour-blind separation and contrast in both themes; `site.js` adds one hover and keyboard tooltip. Write units without a leading space (`unit="pts"`): Pandoc stops parsing a fenced div whose attribute starts with a space. Design and plan: `.github/specs/2026-11-07-interactive-charts-*.md`.
- `partials/diagrams/_*.qmd` are inline SVG architecture diagrams. Pages pull them in with `{{< include >}}`. They draw with `currentColor` and CSS classes, so they follow the light/dark theme. The leading underscore stops Quarto from rendering them as pages.
- `docs/` holds the built site. Do not edit it by hand.

## Translation

The site has one English source (`lang="en"`) and no translated copies. Readers translate it in their browser (Chrome, Edge, Safari, Google Translate), which replaces text in place. `prepare_translation` in `scripts/build/post-render.py` makes that come out clean:

- Code (`code`, `pre`, `kbd`, `samp`) and the drawings in charts and diagrams get `translate="no"`. A translator replaces SVG text line by line, so a label split over two lines would come back as two fragments that overflow their box. Each chart's data table and each diagram's caption say the same thing as prose, and those translate.
- Project names and the author's name in prose are wrapped in `<span translate="no">`. The list is `PROTECTED_NAMES`; text in attributes (`alt`, `aria-label`) cannot be protected this way.
- Interface hints that the stylesheet used to write with `content:` (Copy, Tap to open full size, Scroll sideways …) are real text, because translators never see CSS-generated text. Stacked phone tables still label cells with `attr(data-label)`; `site.js` copies each translated column header into those attributes.
- `styles.css` takes each text block's direction from its own text (`unicode-bidi: plaintext`), sets prose right to left when Chrome marks the page as translated into Arabic, Persian, Hebrew or Urdu, drops letter-spacing for those scripts, wraps long words (German compounds) and lets the phone header wrap longer labels.

`tests/browser/pseudo_translate.js` simulates in-place translation with language-shaped pseudo-text (German, French, Spanish, Chinese, Arabic); it is not a real translator. `scripts/hillclimb/translation-sweep.cjs` runs it on every page in Chromium, Firefox and WebKit at 320, 375 and 1280 px and checks each page with `scripts/hillclimb/translation-checks.js`, and `test_translated_pages_keep_layout_names_and_code` runs it on four representative pages in the browser suite.

## Adding a project

1. Write `projects/<slug>.qmd` (case study) and, if there is enough material, `projects/<slug>/report.qmd`. Copy the structure of an existing project: back link, `.project-nav`, `.stats` tiles, figures with `fig-alt`.
2. Copy figures into `projects/<slug>/figures/` and add a line to its `MANIFEST.txt` naming the source file.
3. Check every number against the source repo before publishing. HTML comments are removed from the rendered pages, but they stay visible in this public source, so don't use them for private notes.
4. Add a card to `projects/index.qmd`, and to `index.qmd` if the project should be featured.
5. If the repository has a release (a tag shaped `vX.Y.Z`), show its newest one as `[Version X.Y.Z]{.tag .status}` under the case study's kicker and among the card's tags; with no release, show a version only if it matches the repository's `package.json` or `pyproject.toml`. `python3 scripts/build/check_versions.py` compares both places with GitHub (it reads the repository from the case study's Code tab) and runs in `autoresearch.checks.sh`, so a newer release elsewhere fails the checks until the tag here is updated. `VERSIONS_OFFLINE=1` skips it explicitly, printing SKIPPED.
6. Add the project's name to `PROTECTED_NAMES` in `scripts/build/post-render.py`, so browser translators leave it as written (see Translation).
7. To chart a table, wrap it: `::: {.chart kind="bars" title="…" label="<category column>" value="<number column>"}` … `:::`. Column names match the header text exactly; a missing column, a cell without a number or a one-row table stops the render with an error naming the page. `"$QUARTO" pandoc lua tests/lua/test_charts.lua` and `tests/python/test_charts.py` cover the renderer and the published charts.

## Photographs

Photographs live in `assets/media/`: the original JPEG, plus AVIF copies made from it. To add one:

1. Remove the file's metadata without re-encoding it (for example `jpegtran -copy icc`), so no camera or location details are published, and save it as `assets/media/<name>.jpg`.
2. Make the copies: `python3 scripts/build/make-srcset.py assets/media/<name>.jpg <widths> --format avif --quality 80`. Do not go below quality 80. Include the original's own width, which the photo viewer uses, and the widths the page shows at screen densities of 1, 2 and 3.
3. Copy an existing `<a class="fig-zoom photo">` block into the page, and set `srcset`, `sizes`, `width`, `height` and `alt`. `sizes` must be the width the photo is drawn at, counting what its frame trims. Only a photo near the top of a page is `loading="eager"`.
4. Add it to `test_photographs_are_sharp_and_no_larger_than_the_screen_needs`, render, and run `tests/python/test_photographs.py` and the browser tests named `photograph` and `photo_viewer`.

`assets/js/site.js` opens any `a.photo` in the photo viewer; without scripts the link opens the original. A page's `<template class="photo-set">` holds photos that only the viewer shows, and adds a "See all" button to the caption of the page's first photo. Nothing in the template loads until the viewer reaches it. The movement follows the rules in the "Interface motion" section of `styles.css`.

## Museum of Emergence

On the homepage, open Owlcot, log in, then choose **Museum** or enter `museum`. Left and right turn one bay. Up approaches the display and down steps back. **Map** shows the same position from above. Escape returns to the sky.

The seven entries in `assets/emergence/rotunda.js` match the places in `assets/emergence/bays.js`: six bays 60 degrees apart, and the Digital Mailroom on the west pier between the last two. `bays.js` holds where each dial hangs, how big it is, where a visitor stands before it, which room it opens and the order they are met in. To change a display, replace its entry, its line in `captions` (`exhibits.js`) and its drawing in `tile()`. A project slug points to `projects/<slug>.html`. Study entries use the same model indices and normalized trajectories as the sky. The globe and wave tiles are illustrations. The ant tile plots the cells after 11,000 steps. The mesh has six arches and six piers, so a further exhibit needs a pier or a new hall.

**Enter room** opens the selected project environment. **Aquarium** and **Garden** open the living collections, and **Wave room** a pool hall to rest in. **Upstairs** takes the lift to the second floor. These actions and **Free walk** load the indexed Blender mesh and WebGL 2 renderer on demand. Hold W/S to walk, A/D to strafe, or the arrows to walk and turn. Drag to look around. Approach a medallion to open it. **End walk** returns to the guide. See the [museum development plan](https://github.com/Exios66/resume/blob/evidence/.10x/specs/emergence/museum.md) for geometry, collision limits, proof and remaining work.

Only a change to the architecture needs Blender. The normal site build uses the checked-in atrium panorama, seven exhibit views, mural atlas (`murals.webp`, with `moonless.webp` laying the same nights bare of their moon for the walls that do not face it) and `assets/emergence/rotunda.bin`. The dedicated rooms are procedural meshes, except the wave room, which a shader works out along each line of sight. The planetarium's data comes from the Neuron Atlas: `python3 scripts/build/make-atlas.py <checkout of Exios66/LLM_Viz>` writes `assets/emergence/atlas/`, and needs `numpy`:

| Module | Holds |
| --- | --- |
| `rooms.js` | the study rooms, their texts and the tools every room is built with |
| `exhibits.js`, `landmarks.js` | the line under each exhibit in the hall, and what the exhibit does when set going; the door and the landmark of each room |
| `reader.js` | the reading panel: a project's own page, or a study's notes, beside its exhibit |
| `lectern.js`, `guestbook.js`, `guestbook-rules.js`, `room-marks.js` | the lectern in the hall, the guest book on it, the mark each room adds to a signature, and what may be written there (kept by `scripts/guestbook/`, see its README) |
| `mailroom.js` | the sorting hall: its letters, pigeonholes, tree and desk, and the chute in the hall |
| `undercroft.js`, `worksites.js`, `siteboards.js` | the lower level under the hall: its plan, its words and the Loss Ledger's worked example; the four halls being built there, one to a project (the ledger's columns, the car under its sheet, the island's model, the casino's sign and slot machine); what is printed on their boards |
| `cellar.js`, `lowerroom.js` | how the lower level is drawn (brick vaults, lamps and the shadows they cast, the lift's own shaft), and what a visitor does there. Both load the first time somebody takes the lift down |
| `mailpieces.js`, `cases.js`, `review.js` | what the sorting hall shows of its project: the wall plates, the reading case, the safe and the lens; the six made-up papers on the review desk; the dialog in which a visitor decides them |
| `mailscreen.js`, `mailshell.js` | the monitor on the review desk and what it shows while nobody uses it; the terminal it runs, which is Mailroom Reloaded's look and boot, with commands about the mailroom, round the guide in `terminal.js` |
| `panels.js` | the panel in each of the Flight deck, the Tide hall and the lattice, which draws one result of its project |
| `prints.js`, `lettering.js`, `casework.js` | the pass that lays drawn pictures and papers in a room; the typefaces, inks and ruled lines they are drawn with; frames, cases and stands with bevelled edges |
| `airport.js`, `lights.js` | the Flight deck's airfield, its airliners and their timetable; the soft points of light over it |
| `ambience.js`, `scores.js`, `instruments.js` | the sound: every space's bed and its places; the music of the study rooms; the instruments it is played on |
| `aquarium.js`, `bones.js`, `glass.js`, `chandelier.js`, `places.js` | the aquarium's plan, walls, seats and signs; the skeletons that hang in it; its glass; the crystal chandelier under its dome; where its sounds come from |
| `compass.js`, `floor-plan.js` | the small map of the space a visitor is in, and the plan of the whole museum |
| `materials.js` | every material a mesh can name, by number: the first 37, and the library of cut stone and bronze (from 256), with its colours, finish and shader. A number never changes its meaning; a new material goes at the end |
| `hallwork.js`, `joinery.js`, `penrose.js`, `inscription.js` | the hall's stonework over its Blender mesh: the plinths, the medallion and words in the floor, the bronze grilles; the tools it is made with: turned mouldings and inlays, the Penrose tiling, letters cut for a floor |
| `reef.js`, `jellies.js`, `skins.js`, `field-guide.js` | the animals, their skins and their cards |
| `garden.js`, `flora.js`, `pond.js`, `fauna.js` | the garden's plan, planting, koi and other animals |
| `poolroom.js`, `ripples.js`, `waveroom.js` | the wave room: its plan, seats, bells and four hours; the water, simulated; the shader that draws it and the screen saver on its old computer |
| `lift.js`, `upper.js`, `drawings.js` | the lift by the northeast pier; the gallery it leads to, round the hall's vault; the line drawings in its arches |
| `planetarium.js`, `dome.js`, `starroom.js` | the planetarium: its plan, sky and words; the shaders that draw it; what its console does and the recordings it fetches (`atlas/`) |
| `mirrors.js`, `mirror-data.js`, `glasshouse.js`, `mirrorroom.js` | the hall of mirrors: its plan and words; the published numbers (made by `scripts/build/make-mirrors.py`); the shaders that draw it; what a visitor can do in it |
| `terminal.js` | the terminal on the museum's computers: the guide, its commands and how it finds a place. It is Morningstar's in the wave room, the Tide hall and the lattice, and wears the mailroom's skin on the review desk |
| `tube.js` | the glass of the computers in the project rooms: a picture drawn on a canvas, lit as a curved screen, and its glow on what stands round it |
| `helm.js`, `anthill.js`, `wavelab.js` | the computers on the Tide hall's pier and beside the lattice's door, and their screens; the live simulators they run (the Wave Laboratory and Langton's ant), in a frame made when it is used and removed afterwards |
| `blockletters.js` | the block letters of the MAILROOM and MORNINGSTAR banners. After changing them, run `node scripts/build/make-morningstar.cjs`, which draws the title card in `partials/emergence/_morningstar.html` |
| `water.js`, `surfaces.js`, `motes.js`, `ceiling.js` | light in water, reflections, drifting motes and the hall's painted vault |
| `mesh.js`, `render-passes.js`, `walk.js` | shared mesh tools, the shadow, reef and finishing passes, and the walk itself |

 The guided hall is baked from the walk's own renderer, so both show the same hall: run `node scripts/build/make-hall.cjs` after any change to the hall's mesh, murals, materials, lights or finishing pass (it takes view names, so separate runs can share the work: `make-hall.cjs <folder> atrium`). Without it the 2D hall and the 3D walk drift apart. The aquarium's signs are one picture, `signs.webp`: after changing their words, run `node scripts/build/make-signs.cjs <Shippori Mincho font file>`, whose first lines say where the font comes from. To rebuild them with Blender's Python module in a separate environment, install [`uv`](https://docs.astral.sh/uv/) (needed only for this rebuild, not for routine site builds) and run from the repository root with the agent environment loaded.

```sh
uv venv .autoresearch-tools/blender --python 3.11
uv pip install --python .autoresearch-tools/blender/bin/python bpy==4.3.0 numpy==1.26.4 pillow==13.0.0
node scripts/build/make-murals.cjs
.autoresearch-tools/blender/bin/python scripts/build/make-rotunda.py
node scripts/build/make-hall.cjs
"$QUARTO" render emergence.qmd
RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/browser/test_browser.py -k 'rotunda or museum_rooms or walk_reopen'
```

The camera faces positive Y at a height of 1.8 units. If you move a plinth or camera, update the projection distances in `rotunda.js` and check both views at phone and desktop widths.

Seeded chaos runs (`tests/browser/museum_chaos.py`) send random visitors through the museum and check after every action that the camera stays walkable and finite, input never sticks, a closed museum stops drawing and falls silent, and GPU contexts never pile up. Four seeds run in the gate, in a phase of their own after the rest of the suite (`-k seeded_chaos_run`). `tests/browser/museum_soak.py` soaks any engine, phone size, fault mode or site, including the live one after a deploy. When you add a room, control or collision rule, add it to the harness (`LIMITS`, `walkable()` and the action list) as well; [chaos.md](https://github.com/Exios66/resume/blob/evidence/.10x/reviews/museum/chaos.md) explains the invariants.

The render stamps every import and data file inside the museum's modules with its content hash (`stamp_museum_modules()` in `scripts/build/post-render.py`), so a deploy never pairs a new module with a cached old one. Name new modules and data files by a literal `"./name.js"` or `"name.bin"` so the stamp finds them, and match them in tests as `**/name*`.

## Update the site

Use the pinned bootstrap rather than maintaining a second manual installation recipe:

```sh
bash scripts/setup-agent.sh
. .autoresearch-tools/env.sh
scripts/hillclimb/hc.sh doctor
"$QUARTO" render --quiet
bash autoresearch.checks.sh
.venv/bin/python scripts/hillclimb/kpi.py
```

Doctor must end with `All tools present.` Setup verifies Chromium, Firefox and WebKit for both clients. Set `PLAYWRIGHT_BROWSERS_PATH` before setup and keep the same value for every render, audit and check; otherwise leave it unset for Playwright's user cache. The helpers do not select `/opt/pw-browsers` implicitly.

Edit source, render, review the generated diff, and commit source plus `docs/`. To update the downloadable résumé, render `resume.qmd`, run `.venv/bin/python scripts/build/make-resume-pdf.py`, then render again to publish the resulting PDF. Use `"$QUARTO" preview` while writing.

For focused checks and screenshot commands, use [the tooling command map](../scripts/hillclimb/README.md). The full gate runs both Lua filter suites through Quarto's bundled Lua when needed, Node tests, Python content/script tests, and opt-in browser tests. Its browser suite serves the site under `/resume/`, visits every built page in both themes at 320, 375, 768 and 1280 px, and exercises keyboard navigation, search, diagram label clearances, charts, no-script fallbacks and résumé printing. Firefox and WebKit run targeted mobile-chart cases and video cases at 375/1280 px; most page and interaction assertions run in Chromium. Report this scope rather than claiming a complete three-engine matrix.

`tests/python/test_links.py` validates internal links and publication hygiene; `tests/python/test_structured_data.py` parses project JSON-LD; `tests/python/test_page_budget.py` enforces every page-type and shared-asset transfer budget in `.10x/metrics.md` (on the `evidence` branch). Browser tests are explicitly skipped without `RUN_BROWSER_TESTS=1`; `autoresearch.checks.sh` sets it and includes secondary-engine checks.

Search is enabled at `search.html`. The post-render step builds `docs/search-index.json` from rendered page bodies, and pages retain a browse fallback without JavaScript. Report/appendix section lists and case-study previous/next links are also implemented. The single-row phone header, full section rail with active tracking, motif-bearing previous/next links and other unchecked #123 tasks remain separate work. Project navigation includes only real case-study/report pages and verified public resources.

To refresh the site social image, run `.venv/bin/python scripts/build/make-og.py`. Per-project cards are `python scripts/build/make-og.py --all-projects` (or `--project <slug>`). Those cards are on main; #120 stays open for the owner contact sheet, and a motif change should regenerate the matching card.

Review and merge procedure, partial-issue reporting and evidence requirements are in [AGENTS.md](../AGENTS.md). Current shipped state is in the [agent wiki](https://github.com/Exios66/resume/blob/evidence/.10x/wiki/now.md). Review evidence lives on the `evidence` branch ([how](https://github.com/Exios66/resume/blob/evidence/.10x/wiki/evidence.md)); so do the agent wiki, metrics, specs, decisions and the old status and handoff logs, under `.10x/`. `python3 scripts/evidence/notes.py pull` fetches them; [AGENTS.md](../AGENTS.md) lists how to read and update each.

## Preview a branch before it reaches main

Pages publishes `main:/docs` the moment a pull request lands, so review each build before it gets there. Larger work moves through three tiers:

1. **Feature branch.** A pull request into a `staging/<topic>` branch, or straight into `main` for routine fixes. Its own review and checks apply.
2. **Staging branch.** A pull request into `main`, collecting the feature work for one change to the site (for example `staging/studies-in-emergence`, #206). Do not merge it until the owner has seen the staged build.
3. **Main.** Live on GitHub Pages after the squash merge.

`scripts/hillclimb/hc.sh preview` serves any of those builds the way Pages serves `main`, at `/resume/` and with the real 404 page, from a read-only snapshot of the commit's `docs/`:

```sh
. .autoresearch-tools/env.sh
scripts/hillclimb/hc.sh preview                                  # this checkout's docs/, reloading after each render
scripts/hillclimb/hc.sh preview main staging/studies-in-emergence feature/emergence-gateway
scripts/hillclimb/hc.sh preview --prs                            # main and every open pull request (needs gh)
scripts/hillclimb/hc.sh preview '#207' --host 0.0.0.0             # one pull request, open on a phone on this network
```

The first line printed is a dashboard (default `http://127.0.0.1:4300/`) that lists each build with its branch, base (as it was when the preview started) and commit, and shows any page of every build side by side at a chosen width. Each build has its own port after the dashboard's, so a page's absolute `/resume/` links work as on Pages. **Refresh** fetches the branches again and swaps a new commit in on the same port; open tabs reload. Branches are fetched from `origin` before they are served, and a pull request is fetched by number, so a branch on a fork works too. `--no-fetch` skips those Git fetches, but numbered pull requests and `--prs` still need the network; to preview offline, name a cached local branch or a commit SHA. Snapshots live in `.previews/<commit>/` (gitignored); delete the folder to reclaim the space. Responses are never cached and honour Range requests, so Safari and iOS play the recordings. HTML gets a one-line reload script; `--exact` leaves that out and serves the files as `git archive` writes them (this repository sets no export attributes, so they match the commit). Nothing is rendered: render the working tree first, and render and commit `docs/` on a branch before previewing it.

`--host 0.0.0.0` exposes the builds to everyone on the local network for as long as the preview runs. Only the machine running the preview can use **Refresh**; other devices get a 403. Open the preview by address, as `localhost` or by the computer's name; a request under any other name is refused. A cloud session's ports are not reachable from your devices; there, run the preview from a local clone, or ask the session for screenshots and recordings (`hc.sh shot`, `hc.sh verify`).

## Visitor analytics

The published site loads [Microsoft Clarity](https://clarity.microsoft.com) (free) for page views, time on page, scroll depth, heatmaps and recordings. To turn it on or change project, put the project ID (the code after `/tag/` in Clarity's setup snippet) in `<meta name="clarity-project" content="…">` in `partials/layout/head.html` and render. An empty value turns analytics off.

`assets/js/site.js` loads the tag only when the ID matches `^[a-z0-9]{6,20}$`, the host is `exios66.github.io`, and the visitor sends neither Global Privacy Control nor Do Not Track (checked in every place a browser reports it), so local previews, tests and audits are never counted. `scripts/hillclimb/verify.cjs` sends Global Privacy Control and drops any request to Clarity, so a `--url` run against the live site is not counted either. No consent signal is sent: Clarity keeps visits from the EEA, UK and Switzerland cookieless by default, so recordings there may be limited. The footer note says what Clarity records (clicks, scrolling, sessions; may set cookies) and links to the Microsoft Privacy Statement, as Clarity's terms ask. It ships `hidden` and `site.js` shows it only once Clarity's tag has loaded, so a blocked or failed download leaves no claim of tracking that is not happening. Clicks and middle-clicks send the events `resume_pdf_download` (the résumé only, not cited papers), `outbound_github`, `outbound_linkedin` and `outbound_email`; opening a link from the context menu is not counted. Browser tests serve the build as the published host with a test ID; they never contact Clarity.

For the LinkedIn Featured section use `https://exios66.github.io/resume/?utm_source=linkedin&utm_medium=social&utm_campaign=featured`, so those visits can be filtered in Clarity. If the site moves to a custom domain, update the host check in `site.js` as well.

## Open content gaps

Public `.qmd` sources no longer carry invisible HTML TODO comments. Remaining content gaps are tracked as GitHub issues (for example résumé employment in #71, Mailroom Reloaded verification in #84, and Hermes attribution wording in #76). Prefer those issues over searching the tree for `TODO`.

## Publish

Do this once: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/docs`**.

If you move to a custom domain, change `site-url` in `_quarto.yml`, the URL in `partials/layout/head.html`, and the text in `scripts/build/og-image.html`.
