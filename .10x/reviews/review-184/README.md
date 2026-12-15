# Review of #184: findings and dispositions

Fix commit `7a57a0a`. Every finding was checked against the source repositories at the commits the pages cite
(RVL-CDIP-Classifier `e6343ec`, claims-desk-mcp `2808c51`, crypto-signal-research `8fabc81`, unshallowed to reach
`a70eb34`). Regression tests: `tests/python/test_site_integrity.py::SourceClaimTests` (5 tests, all fail on the
previous build `3337a73`, all pass on `7a57a0a`).

| Finding (bot, place) | Verdict | Evidence | Change |
| --- | --- | --- | --- |
| RVL check slices called "unseen" / "played no part in tuning" (CodeAnt inline on the slice table and nitpick 2; CodeRabbit on the description, projects card, search index) | Valid | The case study's own table says the Hugging Face copy is listed as containing the tuning pages; overlap was never checked | Description, stat label, slice rows, overlap paragraph, results lead and heading ("On slices it was not tuned on"), caveat, projects card and README now say the misses were not used and overlap is unchecked. 82.6% unchanged |
| RVL scoring rule differs between case study and report (CodeRabbit) | Valid | `scripts/braintrust/braintrust_report.py`: `accuracy = correct / total` over scored rows; failed/empty rows listed separately (v11.8: 157/158 on 160, 424/476 on 480, 0 failed on 800 and 1,120). Only the v16 multislice report counted failures as misses | Report sentence now states the run reports' rule, the counts, and the v16 exception |
| Claims Desk "confirmed writes" / "every write confirmed" (CodeRabbit) | Valid | `src/claims_mcp/tools/add_claim_note.py` writes without elicitation; only `update_claim_status` asks for confirmation | Description, the Safety question and README say "status changes" |
| Crypto rebuild needs tag `prereg-v1`, absent on GitHub (CodeRabbit) | Valid | `Makefile` `holdout` target and `src/csr/config.py` `assert_holdout_unlocked`; `git ls-remote` shows no tags; the `[window]` at `a70eb34` equals the current one, so a local tag there passes the guard | The page gives `git tag prereg-v1 a70eb34` and keeps the guard |
| The Mandalay Bay "one chip wallet shared by a Python CLI…" (CodeRabbit) | Valid | The page body: "The two sides share a save format, not a live store" | Description and projects card say the three front ends share one save format |
| `shots.cjs` writes to an absolute path (CodeAnt nitpick 1, CodeRabbit) | Valid | Line 3 hard-coded `/home/user/resume/...` | Output resolved from `__dirname`; the renamed anchor updated |
| PR description does not follow the template (CodeRabbit pre-merge check) | Valid | — | Description rewritten to the template |

Weight after the fix: RVL report 21,977 / 22,000 gz (a first wording reached 22,066 and was tightened, not the
budget raised); case study 19,733 / 20,000; projects index 25,050 / 26,000. Excellence bar on the six changed pages:
0 gaps (a first wording added two sentences over 35 words; split).

Gate on `7a57a0a`: `scripts/hillclimb/hc.sh checks` → 477 passed, 2,141 subtests, All checks passed.
Captures (`shots/`): RVL slice rows, Claims Desk "The problem", crypto rebuild paragraph; 375 and 1280, light and dark.
