---
title: Projects
summary: The 20 case studies, their source repositories, and how their numbers are checked.
tags: [content, projects]
updated: 2026-12-21
---

# Projects

Each case study is `projects/<slug>.qmd`; several have a technical report and an appendix in
`projects/<slug>/`. Every figure comes from the source repository at a pinned commit, named on the
page. Re-pin and re-check when the repository moves; say what was not re-run.

| Slug | Page title | Repository (Exios66/…) |
| --- | --- | --- |
| `aeroglobe` | AeroGlobe | aeroglobe |
| `ai-build-out-ledger` | AI Build-out Ledger | bubble-tracker |
| `claims-desk-mcp` | Claims Desk MCP | claims-desk-mcp |
| `crypto-signal-research` | Crypto Signal Research | crypto-signal-research |
| `degen-llms` | The Mandalay Bay | degen-llms |
| `digital-mailroom` | Digital-Mailroom (capstone) | local-mailroom-sandbox |
| `langtons-ant` | Langton's Ant | langtons-ant |
| `llm-island` | LLM Island | llm-island |
| `llm-personas` | MORNINGSTAR | LLM_Personas |
| `loss-ledger` | Loss Ledger | insurance-sql |
| `mailroom-corpus-eda` | Mailroom-Corpus-EDA | Mailroom-Corpus-EDA |
| `mailroom-ml` | Mailroom-ML | (several; see the page) |
| `mailroom-reloaded` | Mailroom Reloaded | mailroom-reloaded |
| `mapreduce-reloaded` | MapReduce-Reloaded | MapReduce-Reloaded |
| `natd` | The Neural Architecture of Truth and Deception | truth-deception-architecture |
| `neuron-atlas` | Neuron Atlas | LLM_Viz |
| `psychometric-digital-twin` | Psychometric Digital Twin | psych755-jjb |
| `rvl-cdip-classifier` | RVL-CDIP-Classifier | RVL-CDIP-Classifier |
| `telematics-risk` | Telematics Risk Model | telematics-risk |
| `wave-laboratory` | Wave Laboratory | wave-laboratory |

The five hyphenated repository names now show as professional titles (owner-approved, #205); keep
`repo_style_titles` at 0 and never invent titles ([Owner](owner.md)). Card ids differ from slugs for `natd`,
`llm-personas`, `degen-llms` and `telematics-risk`.

## Checking numbers

- Loss Ledger: `python3 -I scripts/content/loss_ledger_numbers.py <insurance-sql results/results.json> projects/loss-ledger.qmd`
  (78 checks at `0437bf9`, M3a, M3b, M4, M5 and M6a; the five M6a checks hold the console's facts, which are not in the results file). The script asserts the directions the prose states, so a
  result that flips fails it rather than leaving a stale sentence.
- AI Build-out Ledger: `python3 -I scripts/content/ai_build_out_ledger_numbers.py tests/fixtures/ai-build-out-ledger-ec9b556.json projects/ai-build-out-ledger.qmd`
  (47 checks at `ec9b556`). The live site gains a session each weekday, so the page stays pinned to one close. To re-pin,
  run the script with `--extract <bubble-tracker checkout>`, save the fixture under the new commit, and recapture the lead image.
- Telematics: `python3 -I scripts/content/telematics_numbers.py <data dir> projects/telematics-risk.qmd`
  (three files from telematics-risk; see the script's docstring for the commit).
- Release tags: `scripts/build/check_versions.py` runs in the gate and fails on a stale tag; update
  the `[Version X.Y.Z]{.tag .status}` on the case study and the card.

## Adding a project

Case study page, card on `projects/index.qmd` in its group, cover via `scripts/build/make-covers.py`
([Visuals](areas/visuals.md)), social card via `make-og.py --project`, pager entry, README row,
and `PROTECTED_NAMES` for its name ([Build](areas/build.md)). Write it for a recruiter first:
what it is, what each headline number measures, terms explained.
