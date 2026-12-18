# Accuracy and consistency sweep, 16 December 2026

Owner request: check the site for accuracy and consistency and get it ready for LinkedIn's Featured section.

## What changed

- **Analytics note.** The footer note about Microsoft Clarity ships `hidden`. `site.js` shows it only when Clarity actually loads: on the published host, with a valid project ID, and with no Global Privacy Control or Do Not Track. While the ID is empty, the site makes no claim it does not act on. The note is now at body size; at 13 px it broke the 14 px phone-text bar on 47 pages.
- **LinkedIn previews.** Every page carries `og:url` (its canonical URL) and `og:type` along with the existing og:title, og:description and 1200×630 og:image.
- **Versions.** Wave Laboratory is at 0.3.0 and Telematics Risk Model at 1.0.0 (live git tags on 16 December). The offline version test now replays those tags.
- **Project facts**, each checked against a clone of its repository:
  - Crypto Signal Research: the edge covers well under half the trading cost, not "a tenth".
  - Claims Desk MCP: none of the three tool-design tests showed a confirmed gain. The Qwen +6.5 result is given with its interval.
  - Neuron Atlas: names the later `main` commits up to 16 December.
  - Test counts on RVL-CDIP and Mailroom-ML name their commit. RVL-CDIP gives `main`'s count too.
  - LLM Personas: MIT licence and the merged hardening branch. The UI calls OpenRouter directly; the proxy is optional.
  - Mailroom Corpus EDA: counts are labelled by commit, the v9.3/v9.4 notes are added, and it links the live report.
  - Degen LLMs: the return-to-player test and the random-number sources are described as the code has them.
  - Wave Laboratory: the live demo is still the 14 November build, and the report names the Check workflow.
  - Mailroom Reloaded: the MIT licence and the date of the verification run.
- **Résumé.** The digital-twin bullets are split under the 38-word bar, and they name all seven models. The RVL bullet now describes the classifier accurately. The PDF is regenerated.
- **Consistency.** "Digital-Mailroom" is hyphenated throughout, and Writing dates are day-month-year. The README "Start here" list matches the home page's featured projects.

## Checks on the final tree

| Command | Result |
|---|---|
| `bash autoresearch.checks.sh` | All checks passed: Lua, Node, live `check_versions`, 497 pytest passed / 2,238 subtests (browser suite included) |
| `bash autoresearch.sh` | `polish_defects=0`, `experience_gaps=5`, `excellence_gaps=5` (was 6) |
| `python3 scripts/hillclimb/kpi.py` | `experience_gaps=5`, `pages_over_budget=0` |

The five excellence items left were all there before this sweep:
- four page titles over 60 characters (the owner's wording)
- one measuring artefact on MapReduce (a nested list read as one block)

## Screenshots

Taken in Chromium at 375 and 1280 px, light and dark, with reduced motion:

- `footer-clarity-off-*`: the published host with the empty ID. No note is shown.
- `footer-clarity-on-*`: the published host with a test ID (`abc123xyz`). The clarity.ms script was stubbed, so no request left the machine, and the note is visible.
- `projects-check-note-*`: the projects index check note dated 16 December.
- `telematics-card-*`: the Telematics card with its version tag.
- `wave-laboratory-top-*`: the Wave Laboratory header with Version 0.3.0.

## Not checked

- No real Clarity project has been tested; no ID exists yet.
- Firefox and WebKit were covered only by the gate's targeted cases.
- No real phones or screen readers were used.
- LinkedIn's own preview was not checked. LinkedIn returns 999 to automated clients, and Post Inspector needs the owner's sign-in.
