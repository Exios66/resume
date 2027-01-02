# Portfolio tooling command map

Start in the repository root. Read `AGENTS.md`, the agent wiki (fetch it with `python3 scripts/evidence/notes.py pull`, then `.10x/wiki/index.md`, `.10x/wiki/now.md`; `python3 scripts/wiki/kg.py brief`), and the live issue before choosing work. `.github/BUILDING.md` explains the render pipeline; `.claude/skills/portfolio-hillclimb/SKILL.md` owns measured polish experiments.

## Prepare once per worktree

```sh
bash scripts/setup-agent.sh
. .autoresearch-tools/env.sh
scripts/hillclimb/hc.sh doctor
```

Setup synchronizes pinned Python and Node dependencies, verifies all three browser engines for each client, selects Quarto 1.10.19, and writes the shell environment. Source it in every new shell that renders, tests Lua, or audits. Doctor must finish with `All tools present.` Do not rely on an older worktree's environment file: its Quarto path may point into that other checkout. Standalone Lua is optional.

Leave `PLAYWRIGHT_BROWSERS_PATH` unset for Playwright's standard user cache, or set it consistently before setup and all verification. No helper silently switches to an /opt cache. Setup may download browser revisions but does not install OS packages; report a missing host prerequisite rather than declaring success.

## Choose the smallest useful check

Run these after sourcing the environment. Add narrowly required regressions when fixing behavior; do not create tests that merely mirror implementation or repeat the full gate for comment-only changes.

| Changed behavior | Focused command |
| --- | --- |
| Site filter, navigation markup, JSON-LD | `"$QUARTO" pandoc lua tests/lua/test_site.lua` |
| Chart renderer | `"$QUARTO" pandoc lua tests/lua/test_charts.lua` |
| The film at the foot of Projects and the résumé (`assets/projects/owlcot*.js`) | `node --test tests/node/owlcot-*.test.cjs`, or one of its seven groups, listed in `tests/node/owlcot-film.cjs`; its player in real browsers: `RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/browser/test_browser.py -k 'projects_owlcot or resume_owlcot'` |
| Theme bootstrapping and built icons | `node --test tests/node/theme.test.cjs tests/node/icons.test.cjs` |
| The museum hall's stonework, its materials and their numbers (`hallwork.js`, `materials.js`) | `node --test tests/node/architecture.test.cjs`, then photograph it with `node scripts/hillclimb/museum-views.cjs` (`--swatches` for the materials side by side, `--root <other checkout>` for a before) |
| The doorway between the hall and a world, its columns and the pattern in the room's floor (`threshold.js`, `columns.js`, `patterns.js`, `masonry.js`) | `node --test tests/node/threshold.test.cjs`, then `RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q -n 4 tests/browser/test_browser.py -k "doorway or passage or small_plan"` after a render; photograph `tide-arrival`, `tide-apron` and `tide-door` with `museum-views.cjs` |
| The lower level's stone, portals and floors, and the sixteen round stones in the path to the museum (`foundations.js`, `inlays.js`, `cellar.js`, `stonework.js`) | `node --test tests/node/foundations.test.cjs tests/node/inlays.test.cjs tests/node/undercroft.test.cjs`, then `RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q -n 2 tests/browser/test_browser.py -k "lower_level or take_the_lift or a_visit_begins_before"` after a render; photograph `lower`, `lower-floor`, `lower-lift` and `entrance-path` with `museum-views.cjs` |
| Bootstrap, engine readiness, cache selection | `.venv/bin/python -m pytest -q tests/python/test_agent_setup.py` |
| Rendered structured data or page budgets | `.venv/bin/python -m pytest -q tests/python/test_structured_data.py tests/python/test_page_budget.py` |
| Search, typing, no-script shortcut semantics | `RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/browser/test_browser.py -k 'slash or no_script or unavailable_script'` |
| Diagram labels against arrows and borders | `RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/browser/test_browser.py -k diagram_text` |
| Recorded video motion, visibility, manual pause | `RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/browser/test_browser.py -k recording` |
| Browser translation (layout, names, code) on four pages, three engines | `RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/browser/test_browser.py -k translated_pages` |
| Browser translation on every page (about 1,900 page views, several minutes) | `node scripts/hillclimb/translation-sweep.cjs` (`--engines`, `--widths`, `--langs`, `--pages` narrow it) |
| Verification runner and evidence checker | `RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/python/test_verify_tooling.py` |
| Fast inner loop: Lua, Node and every Python suite except the browser suite and the opt-in browser checks, on one worker per CPU (about 15 s; not the gate, never stamps `checks.ok`) | `scripts/hillclimb/hc.sh quick` |
| Chosen tests in parallel, browser tests included | `RUN_BROWSER_TESTS=1 scripts/hillclimb/hc.sh quick tests/browser -k chart` (any pytest arguments) |
| Complete correctness gate after a source render (three workers on macOS, auto elsewhere, then four separate chaos seeds) | `bash autoresearch.checks.sh` |
| Documentation only | Inspect links/commands against current source, then `git diff --check` |

Render source changes with `"$QUARTO" render --quiet` before checks that read `docs/`. Never hand-edit generated HTML, cache keys or the search index. Inspect sitemap changes: restore timestamp-only churn only when the URL set is unchanged. Keep genuine URL additions/removals.

The complete gate runs Lua and Node tests plus Python/browser tests. Most browser assertions use Chromium. Firefox/WebKit have targeted mobile-chart cases and the recording matrix at 375 and 1280 px. Inspect current parametrization before claiming coverage; do not equate successful installation with a full browser matrix. Native Safari/iOS, Android, screen-reader sessions and physical international keyboards need their own evidence. The translation checks simulate a translator (`tests/browser/pseudo_translate.js`); they do not run Chrome's or Safari's own translation.

### Browser test runtime

The full gate reports the ten slowest phases in each pytest invocation. Idle workers take pending tests from busy ones. This keeps a long sequence of 3D rooms from holding up the entire suite on one worker. Set `CHECKS_WORKERS=2` on memory-constrained machines or `CHECKS_WORKERS=0` to run serially. A numeric override applies to both phases. The default on macOS limits the main phase to three workers and uses Playwright's bundled full Chromium to allow Metal rendering. Run setup again if only the headless shell was installed. Set `PORTFOLIO_HEADLESS_SHELL=1` to reproduce software rendering.

To check the museum first, run `RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q -n 3 --dist=worksteal --durations=10 tests/browser -k 'museum_displays_every_space or every_control_answers or controls_fade'`. The control matrix speeds up the simulation clock and suppresses triangle drawing. Separate real-render tests inspect the central pixels of all 14 spaces at phone and desktop widths. They catch blank and repeated frames. Inspect screenshots for artistic or layout errors.

## Preview builds by hand

`hc.sh preview` serves the working tree, branches, commits or pull requests side by side, each at `/resume/` on its own port, with a dashboard to compare a page across them (`hc.sh preview --prs` for main plus every open pull request). See "Preview a branch before it reaches main" in `.github/BUILDING.md` for the staging tiers it supports. It is for looking, not proof: claims still need `hc.sh verify` or `hc.sh compare` records and tests.

## Evidence for an interaction or visual change

```sh
. .autoresearch-tools/env.sh
scripts/hillclimb/hc.sh shot search.html 375 light review-search-375-light --height 812
scripts/hillclimb/hc.sh shot search.html 1280 dark review-search-1280-dark --height 900
scripts/hillclimb/hc.sh shot projects/psychometric-digital-twin.html 375 light review-diagram --at .diagram --height 900
```

These commands serve `docs/` under `/resume/` and write PNGs to `.hillclimb-shots/` by default. `SHOT_OUT` selects another evidence directory. `hc.sh shot` only captures pages; it does not press keys, hover or play media. Use `hc.sh verify` with `--steps` (next section), the shared browser when one is available, or the relevant browser test to exercise those controls, then capture the actual state. Open every evidence image and check for private data before sharing it. Add 768 px and both themes when the task's acceptance criteria require them. Screenshots supplement behavior assertions.

For ordinary reviews, capture curated evidence into the gitignored `.10x/evidence/<task>/` and publish it with `python3 scripts/evidence/publish.py .10x/evidence/<task> --push` (it goes to the `evidence` branch, never the source branch). `python3 scripts/evidence/notes.py list reviews` and `python3 scripts/evidence/notes.py get reviews/<task>` read what is already there. For hill-climb keeps, use `run-N-*` names plus `hc.sh evidence` and the exact-commit check stamp. Preserve logs and explicitly report skipped cases, simulated inputs and untested devices.

## Proving a change in real browsers

`hc.sh shot` shows a state; `hc.sh verify` and `hc.sh compare` prove a claim. Both run `scripts/hillclimb/verify.cjs`, whose header lists every option and measure.

```sh
# Measure and assert on the current build, in three engines and two phone profiles, with screenshots.
scripts/hillclimb/hc.sh verify run-N-notes --pages projects/natd/report.html --widths 375,1280 \
  --engines chromium,firefox,webkit --expect "cpl:.footnotes li p max <= 75" --expect "errors count == 0" --shots --at .footnotes
scripts/hillclimb/hc.sh verify run-N-phones --devices "iPhone 15,Pixel 8" --pages index.html --expect "overflow max <= 0"
# Prove the change: the same expectations on the docs/ committed before it (default HEAD~1) must fail, and pass now.
scripts/hillclimb/hc.sh compare run-N-font --pages index.html --widths 1280 --expect "requests:jetbrains-mono count == 0"
# Interactions, forced colours and arbitrary page state.
scripts/hillclimb/hc.sh verify run-N-search --steps steps.json --measure active --expect "active all ~= input"
scripts/hillclimb/hc.sh verify run-N-hc --forced-colors --pages projects/natd.html --expect "count:.chart svg .bar.c2 min >= 1"
```

Expectations read `<measure> <max|min|sum|count|all|any> <op> <value>`. Measures include `lines:`, `cpl:`, `width:`/`height:`/`top:`/`left:`, `count:`, `text:`, `style:<css>@<property>`, `requests:<substring>`, `active`, `js:<expression>`, and per-case `errors`, `failed`, `overflow` and `fonts`. Steps are a JSON list of `click`, `hover`, `focus`, `fill`, `press`, `scroll`, `wait` and `shot` actions.

Each run writes `.hillclimb-evidence/verify/<name>.json`: the commit and whether the tree was dirty, host and Playwright versions, every case's engine and browser version, viewport, device pixel ratio and user agent, all measures, each expectation's actual value and verdict, the SHA-256 of every screenshot, and the SHA-256 of every document, stylesheet and script the browser received. Name records and screenshots `run-<N>-...` and `hc.sh evidence` lists them with their hashes, the summary and the installed engine versions. `--expect-fail-before` (on by default in `hc.sh compare`) refuses a check that also passes on the old build, because such a check proves nothing about the change, and a check that crashed on the old build, because a crash is not a measured failure. Measures keep every matching element's value; the element names in `items` stop at 400, and `items_truncated` counts the rest. Screenshots carry a per-case sequence number, so two shots in one case never overwrite each other. `--rev R` serves any committed build and `--url` any running site, including the live deployment.

`hc.sh log keep` now also runs `hc.sh verify-evidence N --strict`: a failed verification record, a check stamp on another commit, or a screenshot, record or capture that is missing or whose hash changed since the record was written refuses the keep. So does a verify record that was taken on a dirty tree, measured another revision's build, or received a page, stylesheet or script whose hash differs from the committed `docs/` (the working tree's docs/ is bound to the record's commit, a compared build to the revision it was built from; test fixtures and live URLs are not bound). `hc.sh verify-evidence all` re-checks every record; in a shallow clone, commits older than the clone are reported as unavailable (`git fetch --unshallow` to check them), and screenshots exist only on the machine that took them (`--strict` makes either a failure).

### Real browsers and devices

`hc.sh doctor` reports which of these routes are available on the machine it runs on.

- **Branded browsers on this computer:** `--channel chrome` or `--channel msedge` launches the installed Google Chrome or Microsoft Edge instead of Playwright's Chromium build.
- **The owner's own computer:** a cloud session can ask to attach a folder the owner shares through Remote Control (Claude desktop app: Settings, Claude Code, Remote Control). Then run `bash scripts/setup-agent.sh` there and the same `hc.sh verify` commands. The record's `host` block shows where it ran. On macOS, `--engines webkit` is Playwright's WebKit build, not Safari.
- **An Android phone over USB:** turn on USB debugging, open Chrome on the phone, then:

  ```sh
  scripts/hillclimb/hc.sh serve --port 8765            # in one terminal
  adb reverse tcp:8765 tcp:8765                        # the phone's localhost:8765 reaches this build
  adb forward tcp:9222 localabstract:chrome_devtools_remote
  scripts/hillclimb/hc.sh verify run-N-android --cdp http://127.0.0.1:9222 --url http://127.0.0.1:8765/resume/ --pages index.html --expect "overflow max <= 0" --shots
  ```

  The case is labelled `chromium-cdp`, and the record holds the phone's own user agent, viewport and pixel ratio.
- **iPhone, iPad, or anything Playwright cannot drive:** `hc.sh serve --host 0.0.0.0` prints addresses on the local network. Open one on the device, capture a screenshot or screen recording, then run `hc.sh attest <file> "<device, OS, browser>" "<what you saw>"`. That copies the capture to `.hillclimb-shots/run-<N>-attest-*` and records its hash, size, commit and description for the evidence record.

What these do not prove: an emulated device profile (`--devices`) is not the device, and an attested capture is only as trustworthy as the person or agent who took it. Hashes prove that an artefact is unchanged since its record was written, not that the record's description is true. Screen readers and physical keyboards still need their own sessions. Report each route you did not use.

## Measured polish versus experience work

- `hc.sh baseline` / `hc.sh experiment` render and run the polish audit; `hc.sh findings` audits the existing build without rendering.
- `hc.sh checks` runs the correctness gate and stamps HEAD. `hc.sh evidence`, `hc.sh log`, `hc.sh snapshot` and `hc.sh restore` manage the measured experiment record; follow the skill's ordering.
- `.venv/bin/python scripts/hillclimb/kpi.py` reads the rendered site and reports `experience_gaps`, its components, heaviest-page transfer sizes per type, chart-title and figure-alt guards, and page-budget violations for every built page (budgets shared with `test_page_budget.py` via `page_budgets.py`). It does not render or change the site. To pick the next change, read "How to raise each metric" in `.10x/metrics.md`. It lists where each gap comes from, the lever that closes it, and the budgets to protect.
- `node scripts/hillclimb/excellence.cjs [--pages a.html,b.html] [--skip speed,engines]` measures the **excellence bar** (from 1 December 2026): AAA contrast in both themes, 44 px phone targets, 14 px phone text, a 45–80 character measure, sentences of at most 35 words, first load at most 150 KB and LCP at most 2.5 s on a throttled phone (gzip served as on GitHub Pages), search-snippet lengths, and axe plus sideways scroll in Firefox and WebKit. It prints `excellence_gaps` (pages missing each bar, summed) with `*_items` counts, and appends failing pages to `AUDIT_LIST`. `autoresearch.sh` runs it after `kpi.py` (about 2.5 minutes). Start such a segment with `hc.sh segment "<name>" --metric excellence_gaps --gate polish_defects=0 --gate experience_gaps=5`. Bars, baseline and milestones: "Standards remeasured" in `.10x/metrics.md`. Unit tests: `tests/python/test_excellence.py`.
- `hc.sh museum [--root <checkout>] [--spaces tide,hall] [--shots <folder>] [--json <file>]` measures the **museum bar**. The other scores load `emergence.html` with the museum closed, so none of them sees a room. This one opens it as a visitor does and reads every space at 375 and 1280 px: axe, 44 px targets, 14 px text, AAA contrast against the picture behind the words, black and burnt-out areas, downloads, geometry, the cost of a frame and errors. It prints `museum_gaps` (spaces missing each bar, summed over ten parts) and the parts as `museum_*_spaces` and `museum_*_items`. It takes two to three minutes and does not render. The bars and their reasons, the baselines and the indicators a person judges are in `.10x/metrics.md` ("The museum"). Scoring rules are tested in `tests/python/test_museum_measures.py`.
- **Museum segments:** `hc.sh segment "<name>" --metric museum_gaps --gate polish_defects=2 --gate experience_gaps=0 --gate excellence_gaps=8`, with each gate at its value on `main` that day. `autoresearch.sh` runs the museum bar only when the segment scores or gates a `museum_` metric. To compare two builds, run `hc.sh museum` and `hc.sh museum --root <other checkout>` one after the other on the same idle machine: downloads, geometry, text and contrast repeat exactly, but the cost of a frame is a timing.
- **Experience-scored segments:** `autoresearch.sh` runs `kpi.py` after the polish audit, so one benchmark prints both metric sets. Start an experience segment with `hc.sh segment "<name>" --metric experience_gaps --gate polish_defects=0`, run `hc.sh baseline`, and the ledger scores `experience_gaps` while refusing to keep a run whose `polish_defects` gate fails (gate breaches can still be logged as `checks_failed`). Regression tests: `tests/python/test_ledger.py`.
- **Adaptive priorities:** `hc.sh probe [--pages a.html,b.html]` runs `probes.cjs`, unscored discovery probes (focus, touch, layout shift, reduced motion, measure, centred prose, card-row alignment, cover fill, SVG contrast, type and colour sprawl) at 1280 light and dark and 375 px, and appends a record to `autoresearch.probes.jsonl`. `hc.sh next [--json] [--seed N]` runs `priorities.py`, a Thompson-sampled Beta posterior per improvement area that combines ledger outcomes, the latest probes, page-weight pressure and `#area/<name>` backlog tags, and prints the next area plus any metric to promote or area to retire at the next segment boundary. Regression tests: `tests/python/test_priorities.py`. See "Adaptive priorities" in `.10x/metrics.md`.
- Ordinary feature/review fixes and documentation updates do not need fabricated polish wins. Keep the audit/check definitions fixed within each measured segment. Never lower thresholds or alter scoring to rescue an experiment.

## Reviews, shipping and handoff

Open pull requests with `.github/pull_request_template.md` filled in: each shipped claim with its proof and evidence path, captures at 375 and 1280 px in both themes for visual changes, the commands and results on the head commit, and what was not checked.

Fetch all review-thread pages and general review comments, including CodeAnt nitpick summaries. Record each valid fix, verified stale finding or justified rejection. Resolve only fixed, verified, pushed threads; post dispositions for non-thread summaries. Read check output when a review is cancelled, and distinguish cancelled/skipped reviews from completed analysis.

Before an authorized stacked merge, record expected head SHAs and validate ancestry. Squash-merge each approved layer with `gh pr merge <number> --squash --match-head-commit <sha>` after its checks and reviews are ready. After its parent lands, rebase the next layer onto main and retarget it as AGENTS.md describes, confirm the current diff/head and mergeability, then continue. Do not delete branches while they are still PR bases. Do not bypass a failed required check. Finish with a main-branch render/check when integration warrants it and verify that generated output matches the committed site.

Close only fully shipped issues. Keep partial tracks open with checked completed subtasks, merged PR links, evidence, remaining work and limitations. Update the agent wiki (`.10x/wiki/now.md`, one line in `history.md`, and any page whose knowledge changed) and publish it with `python3 scripts/evidence/notes.py push -m "<what changed>"`. Use app-native PR watching for asynchronous checks rather than polling. Never put private session URLs, session or co-author trailers, or AI credit lines such as "Generated by Claude Code" in public messages (AGENTS.md).

### Sustained aquarium rendering

After rendering the site, run `.venv/bin/python scripts/hillclimb/museum_performance.py --channel chrome` on macOS or Linux with Chrome installed. Omit the channel to use Playwright's headless shell. Check the renderer in each JSON line before comparing runs. Software rendering and hardware acceleration can give very different results.

The probe enters the aquarium with reduced motion, enables animation, warms up for five seconds, then measures a stationary view for 60 seconds and a paused view for 15 seconds. It counts animation frames that clear the WebGL canvas and reports the 95th percentile interval between them. The display can present fewer frames. Every five seconds it samples page JS heap and summed browser process RSS (shared memory can count multiple times). CPU seconds include processes present at both ends of each phase. The phone profile emulates screen size, pixel density and touch on the host. Battery drain and thermal throttling require separate measurements on hardware.
