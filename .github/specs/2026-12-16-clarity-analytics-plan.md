# Visitor analytics with Microsoft Clarity — implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Load Microsoft Clarity on the published site only, send named click events, and tell visitors in the footer.

**Architecture:** A `clarity-project` meta tag in the shared head holds the project ID (empty = off). A new IIFE at the top of `assets/js/site.js` reads it, checks host and privacy signals, injects Clarity's tag with its queueing stub, and sends events from one delegated click listener. The footer line is added in `scripts/filters/site.lua`.

**Tech Stack:** Quarto 1.10.19, Pandoc Lua filter, plain ES5-style JavaScript (matching `site.js`), pytest + Playwright.

**Spec:** `.github/specs/2026-12-16-clarity-analytics-design.md`

## Global Constraints

- Host allowed to load analytics: exactly `exios66.github.io`.
- ID pattern: `^[a-z0-9]{6,20}$`; anything else, including empty, loads nothing.
- Tag URL: `https://www.clarity.ms/tag/<id>`.
- Event names: `resume_pdf_download`, `outbound_github`, `outbound_linkedin`, `outbound_email`.
- Footer copy, verbatim: "This site uses Microsoft Clarity, which records clicks, scrolling and sessions to show how pages are used and may set cookies (Microsoft Privacy Statement). It is off if your browser sends Global Privacy Control or Do Not Track." Link "Microsoft Privacy Statement" to `https://privacy.microsoft.com/privacystatement`. Keep the note hidden until the tag's `load` event; an empty ID, privacy signal or blocked tag leaves it hidden.
- `docs/` is generated: change sources, then `quarto render`.
- `assets/js/site.js` stays within its 9000-byte gzip budget.
- Commit messages carry no session links or co-author trailers (AGENTS.md).

## Review Focus

1. A page opened from `localhost`, `127.0.0.1` or a file: nothing from clarity.ms is requested.
2. Global Privacy Control (`navigator.globalPrivacyControl === true`) or Do Not Track (`"1"`, also `window.doNotTrack`): nothing is requested and no events are queued.
3. An ID with uppercase, spaces or script text (`abc" onload=`): rejected, nothing requested.
4. A click on a link nested inside the anchor (icon `<svg>` in a footer link) still sends the event.
5. JavaScript disabled: the page and footer note still render; no errors.

---

### Task 1: Clarity loader and click events

**Files:**
- Modify: `partials/layout/head.html` (add `<meta name="clarity-project" content="">`)
- Modify: `assets/js/site.js` (new IIFE before the card-spotlight block)
- Test: `tests/browser/test_browser.py`

**Interfaces:**
- Produces: `window.clarity(…)` queue stub once loaded; nothing global otherwise.

- [ ] **Step 1: Write the failing browser tests.** A helper `production_page(site, clarity_id, init_script=None)` opens a context that routes `https://exios66.github.io/resume/**` to the files under `docs/`, rewrites the meta content to `clarity_id`, and records requests to `**/clarity.ms/**` (fulfilled with an empty script).
  - `test_clarity_loads_only_on_the_published_host`: on `https://exios66.github.io/resume/index.html` with ID `testid1234` exactly one request to `https://www.clarity.ms/tag/testid1234`; on the local `site` base, zero requests.
  - `test_clarity_stays_off_without_a_valid_id_or_with_privacy_signals` (parametrised): ID `""`, `ABC123DEF`, `abc" onload=x`; GPC on; DNT `"1"` → zero requests and `window.clarity` undefined.
  - `test_clarity_click_events`: on `resume.html`, clicking the Download PDF link, the footer GitHub, LinkedIn and Email links (navigation prevented in the test) leaves `window.clarity.q` holding `["event", name]` for each of the four names.
- [ ] **Step 2: Run** `RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/browser/test_browser.py -k clarity` — expect the loads and events tests to FAIL (no meta, no loader).
- [ ] **Step 3: Implement.** Meta tag in head; IIFE in `site.js` per Global Constraints; `doNotTrack` read from `navigator.doNotTrack || window.doNotTrack`; event chosen from `closest("a[href]")` — `download` attribute or `.pdf` → PDF, host `github.com`, host ends `linkedin.com`, `mailto:`.
- [ ] **Step 4: Render** `"$QUARTO" render` and rerun Step 2 — expect PASS.
- [ ] **Step 5: Commit** sources and `docs/`.

### Task 2: Footer privacy note and docs

**Files:**
- Modify: `scripts/filters/site.lua` (footer gains `<p class="privacy-note">…</p>` after the copyright line)
- Modify: `styles.css` only if the note needs spacing
- Modify: `.github/BUILDING.md` (Analytics section: where the ID goes, the guards, the LinkedIn Featured link)
- Test: `tests/lua/test_site.lua`, `tests/python/test_site_integrity.py`

- [ ] **Step 1: Failing tests.** Lua: `contains(footer.text, '<p class="privacy-note">This site uses Microsoft Clarity')`. Python `test_every_page_has_analytics_meta_and_privacy_note`: every built page has exactly one `meta[name=clarity-project]` whose content is empty or matches the ID pattern, all pages share one value, and the footer has the exact copy.
- [ ] **Step 2: Run** both — FAIL.
- [ ] **Step 3: Implement** the footer line and the BUILDING.md section.
- [ ] **Step 4: Render, rerun** both plus the page-budget tests — PASS.
- [ ] **Step 5: Screenshots** of the footer at 375 and 1280 px, light and dark, to the scratchpad.
- [ ] **Step 6: Full gate**: `"$QUARTO" pandoc lua tests/lua/test_site.lua`, `lua tests/lua/test_charts.lua`, `node --test tests/node/*.cjs`, `RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests`. Commit.
