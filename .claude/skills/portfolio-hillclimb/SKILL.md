---
name: portfolio-hillclimb
description: Autonomous polish loop for this Quarto portfolio. Edit, render, audit, then keep or revert, one small change at a time, scored by an accessibility, layout and typography audit of every built page. Use when asked to polish, sweep, hill-climb, audit or improve the site's quality, accessibility, mobile layout or typography, or to resume a hill-climb from .autoresearch/.
---

# Portfolio polish hill-climb

A measured loop for making the site better without making it worse: **edit → render → audit → checks →
keep or revert → log → repeat**. Every experiment is one small, reviewable commit. The audit turns what
visitors, keyboard users and screen-reader users meet into one number, `polish_defects` (lower is better).
The number is a guide, not the goal. The goal is a polished, professional, beautiful portfolio that
builds on the existing design. Routine feature fixes, review responses and documentation changes use
normal focused verification; they do not require fabricated experiment scores.

`.10x/` and `.autoresearch/` live on the `evidence` branch; `python3 scripts/evidence/notes.py pull` fetches `.10x/` (AGENTS.md).
For experience work, read `.10x/metrics.md` too and run `.venv/bin/python scripts/hillclimb/kpi.py`
after rendering. Quality levels (L0–L4) and keep rules for a flat `experience_gaps` live there and
**govern** equal-score craft keeps; this skill’s decision rules defer to that file when they conflict.
Start an experience segment with `hc.sh segment "<name>" --metric experience_gaps --gate polish_defects=0`
(tooling shipped under #126).
From 1 December 2026 the scored metric is `excellence_gaps` (`scripts/hillclimb/excellence.cjs`, run by
`autoresearch.sh`): a stricter bar of AAA contrast, 44 px targets, 14 px phone text, a 45–80 character measure,
short sentences, a 150 KB first load, LCP ≤ 2.5 s on a throttled phone, search-snippet lengths and clean Firefox and
WebKit runs. Start such a segment with `hc.sh segment "<name>" --metric excellence_gaps --gate polish_defects=0
--gate experience_gaps=5`; bars, baseline and milestones (reset at segment 27: E1 ≤ 100 … E4 = 0) are in `.10x/metrics.md`. Its "How to raise each metric" section names the source of each gap and
the change that closes it.

For work inside the Museum of Emergence, score `museum_gaps` instead (`hc.sh museum`): the other metrics see its page with the
museum closed, so they stay flat whatever happens in its rooms. Start with `hc.sh segment "<name>" --metric museum_gaps
--gate polish_defects=2 --gate experience_gaps=0 --gate excellence_gaps=8`, with each gate at its value on `main` that day. A count cannot tell a fine room from a plain one,
so a visual change also needs the judged indicators under "The museum" in `.10x/metrics.md`.

`AGENTS.md` applies throughout: `docs/` is generated (render, never hand-edit), run the real-browser
suite, review screenshots for visual changes, and report exact commands, results and what was not checked.

## Files

| File | Role | Change it? |
|---|---|---|
| `autoresearch.sh` | Benchmark: Quarto render, then the audit. Prints `METRIC` lines. | Only by starting a new segment |
| `autoresearch.audit.cjs` | The audit (axe-core, layout, structure, typography, errors, lints) | Only by starting a new segment |
| `scripts/hillclimb/excellence.cjs` | The excellence bar: stricter browser-measured standards scored as `excellence_gaps` | Only by starting a new segment |
| `scripts/hillclimb/museum.cjs` | The museum bar: every space of the opened museum, scored as `museum_gaps` in a museum segment | Only by starting a new segment |
| `autoresearch.checks.sh` | Correctness gate: Lua, Node, Python and Chromium; targeted Firefox/WebKit cases | No |
| `scripts/hillclimb/hc.sh` | Helper for every step below | Fix bugs only |
| `scripts/hillclimb/ledger.py` | Append-only run log, status, segments | Fix bugs only |
| `scripts/hillclimb/shot.cjs` | Screenshots into `.hillclimb-shots/` (outside the site) | Fix bugs only |
| `scripts/hillclimb/verify.cjs` | Real-browser proof: measures, interactions, expectations, before/after builds, engines, devices, a real Chrome or phone; hashed records in `.hillclimb-evidence/verify/` | Fix bugs; add measures |
| `scripts/hillclimb/evidence_check.py` | Re-checks evidence records: commits, check stamps, hashes, verify verdicts | Fix bugs only |
| `autoresearch.jsonl`, `autoresearch.md`, `autoresearch.ideas.md` | Living session state: run log, notes, ideas. **Gitignored** so a revert can never erase them | Every iteration |
| `.autoresearch/` | Snapshot of the living files, for hand-off and fresh clones. Kept on the `evidence` branch; the copy here is gitignored | At hand-off points |
| `findings.tsv`, `findings.best.tsv`, `checks.ok`, `checks.log`, `run.log` | Latest findings, best kept findings, checks stamp and logs (gitignored) | Written by `hc.sh` |
| `.hillclimb-evidence/run-N.md`, `.hillclimb-shots/` | Evidence records and screenshots, outside the site (gitignored) | Written by `hc.sh` |
| `scripts/hillclimb/probes.cjs`, `scripts/hillclimb/priorities.py` | Discovery probes beyond the audit (unscored) and the Bayesian area ranking that reads them | Fix bugs; add a probe at a segment boundary |
| `autoresearch.probes.jsonl` | Probe record per `hc.sh probe` run (gitignored, snapshotted) | Written by `hc.sh probe` |

In scope for experiments: `styles.css`, `assets/js/site.js`, `scripts/filters/*.lua`, `scripts/build/post-render.py`,
`partials/**`, `_quarto.yml`, `*.qmd`, and the rendered `docs/` (always via Quarto). Tests may change only
when they pin the exact text or markup an experiment changes on purpose (say so in the log).

## Audit (what the number means)

Every page in `docs/` at 375, 414, 768 and 1280 px in light and dark themes, plus 320 px for layout only.

| Bucket | Finding | Points |
|---|---|---|
| axe | WCAG 2.0–2.2 A/AA + best-practice violation per node | critical 10, serious 5, moderate 2, minor 1 |
| layout | page wider than the screen | 20 |
| layout | table cell crushed (more text lines than words + 1) or code clipped (320, 375 px) | 2 |
| layout | table wider than the screen (320, 375 px) | 1 |
| layout | tap target under 24 px (375 px; a stretched-link overlay counts as its box) | 1 |
| layout | distinct text under 12 px (375 px) | 1 |
| layout | SVG figure with rendered text under 12 px (one point per figure and viewport/theme) | 1 |
| layout | focusable control under 8 px | 5 |
| structure | heading level skipped; not exactly one h1 (1280 light) | 2 |
| type | visible `•`/`·` separator starting a wrapped line / ending one (375, 1280 light) | 2 / 1 |
| type | h1–h3 whose last line is a single word (375, 1280 light) | 1 |
| errors | console error, failed request, broken image | 10 |
| lint | content regressions fixed earlier (404 page, résumé contact, search titles) | 1–10 |

`hc.sh findings` lists each scored finding by viewport, page, kind and element. Read it before choosing
an experiment, and again after one, to see exactly what moved.

## Tools and how to get them

Run `bash scripts/setup-agent.sh` once per worktree, then `. .autoresearch-tools/env.sh` in each shell before rendering or auditing. Run `scripts/hillclimb/hc.sh doctor`; it checks each tool and prints missing prerequisites. See `scripts/hillclimb/README.md` for focused checks and actual browser coverage.

| Tool | Used for | How to get it |
|---|---|---|
| Quarto 1.10.19 (bundles Pandoc and its Lua) | rendering `docs/`; Lua filter tests | `bash scripts/setup-agent.sh`; source its env.sh |
| Node 20.19+ or 22.7+ with `playwright` | the audit and screenshots | `bash scripts/setup-agent.sh` (matches the pinned Python client) |
| axe-core 4.10.2 | accessibility rules | installed automatically into `.autoresearch-tools/` (never published) |
| Python venv `.venv` | pytest and the browser suite | `bash scripts/setup-agent.sh` |
| Chromium, Firefox and WebKit | Chromium audit/screenshots; primary Chromium suite and targeted secondary-engine checks | Setup installs/verifies both clients; set `PLAYWRIGHT_BROWSERS_PATH` consistently before setup if needed |
| git | one commit per experiment | — |

See `.github/BUILDING.md` for the full build setup.

## Setup (once per clone or worktree)

1. **Branch.** Work on the branch you were given, never on `main`.
2. **Tools.** Run `bash scripts/setup-agent.sh`, source `.autoresearch-tools/env.sh`, then `scripts/hillclimb/hc.sh doctor`; it must end with `All tools present.` An unqualified `hc.sh` below means `scripts/hillclimb/hc.sh`, not a globally installed command.
3. **Session state.**
   - Resuming: `hc.sh restore` fetches `.autoresearch/` from the `evidence` branch and copies it back to the living files. Read `autoresearch.md` and
     `autoresearch.ideas.md` before anything else.
   - Fresh start: `python3 scripts/hillclimb/ledger.py segment "<goal>"`, then write `autoresearch.md` (goal,
     metrics, scope, rules, learnings) and `autoresearch.ideas.md` (backlog).
4. **Baseline.** `hc.sh baseline`, then `hc.sh checks`, then `hc.sh log keep "baseline"`. The first run of a
   segment is its baseline and is the only keep that needs no evidence record.

## The loop, step by step

Repeat until the owner stops you, the status says stop, or a set iteration budget runs out. Do not stop to
ask whether to continue. Every step names its command and what you must see before going on.

| # | Step | Command | Pass condition |
|---|---|---|---|
| 1 | Status | `hc.sh status` | `VERDICT=continue`. `rethink`: change approach and read the backlog. `wall` (more than 8 failures in a row): stop and report. `concluded`: ask the owner. |
| 2 | Choose | `hc.sh findings`; every few keeps and at each segment start `hc.sh probe`, then `hc.sh next` | Scored findings first. With none left, take the area `hc.sh next` names (it weighs past keeps and failures, probe signals and page weight; see "Adaptive priorities" in `.10x/metrics.md`). One idea, little code. Write the hypothesis down and put `"area": "<name>"` in the ASI. |
| 3 | Edit | your editor | Only in-scope source files. Never `docs/` by hand. |
| 4 | Experiment | `hc.sh experiment "<what>" <source paths>` | It prints `run N committed as ...` and the metric line. Note N. |
| 5 | Look | `hc.sh shot <page> <width> <light\|dark> run-N-<page>-<width>-<theme> [--at css --text words]` | For any visible change: 375 and 1280 px, light and dark, at the changed spot. Open every image. |
| 5b | Prove | `hc.sh compare run-N-<claim> --pages … --expect "<measure> <agg> <op> <value>"` (or `hc.sh verify` for a claim with no before state) | `VERIFY OK`: the expectation that states your claim fails on the parent build and passes now. Add `--engines chromium,firefox,webkit` or `--devices` when the claim is about them. See "Proving a change in real browsers" in `scripts/hillclimb/README.md`. |
| 6 | Checks | `hc.sh checks` | `All checks passed.` It stamps the commit in `checks.ok`. |
| 7 | Evidence | `hc.sh evidence "<what you saw in each screenshot>"` | Writes `.hillclimb-evidence/run-N.md`. Read it: the findings delta must match what you meant to change. |
| 8 | Decide | `hc.sh log keep "<what>" '<asi>'`, or `hc.sh log discard\|crash\|checks_failed "<what>" '<asi>'` then `hc.sh discard` | See the decision rules below. |
| 9 | Record | edit `autoresearch.md`, `autoresearch.ideas.md`; `python3 scripts/hillclimb/ledger.py table` | Every few runs. |
| 10 | Publish | `git push -u origin <branch>` | Every few keeps. |

**Decision rules.**
- Keep only if checks pass, the screenshots look right, nothing nearby got worse, the scored metric
  does not rise, **and** either the metric improves **or** `.10x/metrics.md` allows an equal-score
  keep (judged indicator, residual roadmap task, or regression hardening while gates hold). At L1
  complete / L2 active, a flat `experience_gaps` is expected; do not discard a good craft keep only
  because the number is flat, and do not keep a craft change that pushes `experience_gaps` above 5.
- Higher score, failed checks, or a worse look: log it with the reason in the ASI, then `hc.sh discard`.
  Equal score with no judged/roadmap/hardening justification: discard the same way.
- A side effect you can fix inside the same idea (bigger labels made the pager wrap): fix it,
  `git commit --amend`, re-run steps 4–7, then decide once.
- ASI is a JSON object that survives reverts: `hypothesis`, `result`, `next_action_hint`, plus anything specific.

## Evidence contract

A keep is a claim that one change made the site better. `hc.sh log keep` refuses it unless the claim is backed:

1. **Checks passed on this exact commit.** `checks.ok` holds HEAD's hash. Any later edit or amend voids it.
2. **An evidence record exists** at `.hillclimb-evidence/run-N.md`. It holds the commit and parent, the source
   diffstat, the full metric line, the findings removed and added against the best kept state
   (`findings.best.tsv`), the checks summary, the screenshot paths, your review notes and what was not checked.
3. **Screenshots exist for visible changes.** If the commit touches `.css`, `.qmd`, `.lua`, `.js` or `.html`,
   at least one `.hillclimb-shots/run-N-*.png` must exist, and you must have opened it.
4. **Review notes are written.** `hc.sh evidence` without notes leaves "none given", and the keep is refused.
5. **Claims are proven where they can be.** Every `hc.sh verify`/`compare` record named `run-N-*` must pass, and
   `hc.sh verify-evidence N --strict` must find every listed screenshot, record and device capture on disk and unchanged
   since the record was written. Each verify record must also have been taken on the run's commit with no uncommitted
   changes to tracked files, measure that commit's build, and have received documents that hash the same as the
   committed `docs/` (a compared build: as the docs/ of its revision). `hc.sh log keep` runs this and refuses otherwise. A measurable claim (line length, a request no longer made,
   a style under forced colours, a focus target) should have a `compare` record rather than only a screenshot. A capture
   from a real phone or tablet enters through `hc.sh attest`.
6. **No session links.** Descriptions and ASI with session URLs, session or co-author trailers, or "Generated with" or "Generated by" Claude footers are refused.

After a keep, `findings.tsv` becomes `findings.best.tsv`, so the next record shows only that experiment's delta.
Screenshots go to `.hillclimb-shots/` and records to `.hillclimb-evidence/`, both outside the published site. A keep
also copies the run's screenshots and device captures to `.autoresearch/screenshots/` and points its record at those
copies, so reviewers can open them once the snapshot is published. `hc.sh snapshot` copies the records, verify records and
attestations into `.autoresearch/evidence/` for hand-off. Before a keep, check every screenshot for private data.

The gate checks that evidence exists and is unchanged, not that it is true. Never write notes for images you did not open, and
never claim checks, browsers or devices you did not run.

## Rules that keep the number honest

- Never game the audit. No `display:none`, `aria-hidden`, shrinking or removing content to dodge a check.
  A lower number that looks worse or reads worse is a discard.
- The audit and checks are fixed within a segment. If the audit **mis-measures** (counts something a
  visitor cannot see, misses a real defect, or scores an artefact), log the affected run honestly, fix the
  audit in its own commit, `hc.sh segment "<why>"`, re-run the baseline, then reapply the experiment.
  Never change the audit to rescue a single experiment's score.
- Equal-score keeps that `.10x/metrics.md` allows (L2 craft / judged indicators while `experience_gaps`
  is owner-blocked) stay **in** this loop: same evidence contract, ASI that names the judged improvement,
  ledger metric may stay flat. Do not pretend a lower score, edit a run record, or move the work outside
  the loop to dodge the equal-score rule. Unjustified equal or higher scores are still discards.
- Do not weaken or delete a test. Update one only when it pins exactly the text or markup you changed on
  purpose (for example, a test matching `class="kicker"` exactly once a filter adds a class).
- Project facts and numbers must match their source repositories. Do not invent results.
- Commit only files in scope. The living session files are gitignored for a reason.

## Hand-off

When stopping (owner request, wall, budget):
1. `ledger.py pause "<why>"` (or let the final status stand), update `autoresearch.md`.
2. `hc.sh snapshot`, then `python3 scripts/evidence/notes.py push .autoresearch -m "<what this snapshot adds>"`, and push your branch.
   Commit messages, pull requests, issues and comments carry no session links, session or co-author trailers, or AI credit lines such as "Generated by Claude Code" (AGENTS.md).
3. Open or update the pull request and an issue that lists: score history, what each kept change does,
   what was discarded and why, the remaining findings, the backlog, and what was not checked (other
   browsers, real devices, screen readers). Link evidence; do not paste screenshots of private data.

## Review and shipping

Follow `AGENTS.md` for CodeAnt general nitpicks as well as inline threads, expected-head merge checks,
stack ancestry, and partial issue updates. A passing or skipped bot check is not evidence that every
suggestion was investigated. Never close a track merely because one component shipped.

## Lessons from the first run (1282 → 22 points)

- Quarto's code-copy button needs Bootstrap Icons, which `theme: none` never loads; style it as a text
  "Copy" button instead.
- Overflowing tables, code blocks and diagrams need `tabindex="0"`, and code regions a `role="region"`
  with a unique label, or axe flags every one (site.js decides from measured overflow, rechecked after fonts load).
- Quarto's base CSS sets `code { white-space: pre }`. Wrapping inline code anywhere made layouts worse
  twice; stacking text tables into labelled rows on phones worked.
- Quarto's project link resolver rebuilds any table whose cells hold a link and drops attributes a filter
  added. Table stacking therefore lives in `scripts/filters/tables.lua`, registered `at: post-render`.
- Lua patterns are byte-based; compare multi-byte prefixes (≥ ≤ − ≈ ±) as whole strings.
- `content: attr(data-label) / ""` keeps stacked-table labels from being read twice by screen readers.
- Separators in "A · B · C" labels: lead each later part with its separator and clip a line-start one in a
  hidden gutter; a centred line cannot clip, so its parts stack on phones.
- `text-wrap: balance` on h1–h3 removed nearly every one-word last line.
- Hyphenating table headers to narrow grids made cells "crushed"; discarded.
- Quarto rewrites every `lastmod` in `docs/sitemap.xml` on each render; `hc.sh` drops that churn unless pages changed.
